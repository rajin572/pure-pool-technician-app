import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useUploadFilesMutation, uploadImages } from "@/api/uploadApi";
import { useSaveReportDraftMutation, useSubmitReportMutation, useUpdateVisitStatusMutation } from "@/api/visitsApi";
import { useUpdateEquipmentMutation } from "@/api/poolsApi";
import type { EquipmentChange, EquipmentStatus, FieldCatalog, ReportFlag, VisitReportBody, VisitReportDoc, WaterRange } from "@/api/types";
import { go } from "@/features/profile/nav";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { errorMsg } from "@/lib/toast";
import type { VisitContext } from "./useVisitContext";
import { readingKey } from "./visitFormat";

/**
 * Port of feature/service_visit/controller/service_visit_controller.dart, on real data:
 * the visit (GET /visits/:id), the field catalog (GET /catalog/field) and the saved draft.
 * Every step is saved with PUT /visits/:id/report/draft; the store is rebuilt from `report` when the flow is reopened.
 */

export interface ChecklistItem {
  label: string;
  checked: boolean;
}

export interface ChemicalEntry {
  name: string;
  selected: boolean;
  quantity: number;
  /** backend unit code (kg, g, L, ml, tablets, units) */
  unit: string;
  catalogItemId?: string;
  /** why the quantity is above the allowance (backend `chemicals[].reason`, required by the submit when over it, D-11) */
  reason?: string;
  /** the allowance the backend worked out on an earlier submit (`allowanceQuantity`); unknown on a first report */
  allowance?: number;
}

export interface PartEntry {
  name: string;
  info: string;
  quantity: number;
  catalogItemId?: string;
}

export interface EquipmentEntry {
  /** equipment `_id` */
  id: string;
  name: string;
  serial: string;
  /** "Working OK" ticked; unticked = needs attention (status + notes below) */
  checked: boolean;
  /** what an unticked unit gets: its backend status */
  status: AttentionStatus;
  notes: string;
}

/** Statuses a technician can give a unit that needs attention (backend `status` enum on PATCH /equipment/:id). */
export type AttentionStatus = Extract<EquipmentStatus, "REPAIR_NEEDED" | "REPLACED">;
export const ATTENTION_STATUSES: { value: AttentionStatus; label: string }[] = [
  { value: "REPAIR_NEEDED", label: "Repair needed" },
  { value: "REPLACED", label: "Replaced" },
];

export const TOTAL_STEPS = 7; // 0..6

export type ReadingKey = "ph" | "chlorine" | "alkalinity" | "temperature";
export const READING_KEYS: ReadingKey[] = ["ph", "chlorine", "alkalinity", "temperature"];
type Readings = Record<ReadingKey, number>;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;
const DIGITS: Record<ReadingKey, number> = { ph: 1, chlorine: 1, alkalinity: 0, temperature: 0 };
const STEP: Record<ReadingKey, number> = { ph: 0.1, chlorine: 0.1, alkalinity: 1, temperature: 1 };
const LIMITS: Record<ReadingKey, [number, number]> = { ph: [0, 14], chlorine: [0, 10], alkalinity: [0, 999], temperature: [-10, 60] };

/** Quantity step of a chemical: 0.1 for kg / L, 10 for g / ml, 1 for tablets / units. */
export const chemicalStep = (unit: string) => (unit === "g" || unit === "ml" ? 10 : unit === "kg" || unit === "L" ? 0.1 : 1);

/** where a reading sits against the backend good band */
export function readingState(range: WaterRange | undefined, value: number): "low" | "ok" | "high" {
  if (!range) return "ok";
  return value < range.goodFrom ? "low" : value > range.goodTo ? "high" : "ok";
}

interface Initial {
  step: number;
  beforePhotos: string[];
  afterPhotos: string[];
  readings: Readings;
  tasks: ChecklistItem[];
  chemicals: ChemicalEntry[];
  parts: PartEntry[];
  equipmentChanges: EquipmentChange[];
  customerNote: string;
  officeNote: string;
  recommendation: string;
}

/** Furthest step the saved draft shows was finished (a draft carries no step number; arrays are always present, so use what is filled). */
function stepFromDraft(status: string | null, report: VisitReportDoc | null): number {
  if (status !== "IN_PROGRESS") return 0;
  if (!report) return 1;
  if (report.customerNotes !== undefined || report.internalNotes !== undefined) return 6;
  if (report.afterPhotos?.length) return 5;
  if (report.checklist?.length) return 4;
  if (report.waterReadings?.length) return 3;
  if (report.beforePhotos?.length) return 2;
  return 1;
}

function buildInitial(visit: VisitContext, catalog: FieldCatalog): Initial {
  const draft = visit.report && (visit.report.status === "DRAFT" || visit.report.status === "SENT_BACK") ? visit.report : null;

  // readings: the draft, else the last visit's newest value ("keep the previous values"), else the middle of the good band
  const readings = {} as Readings;
  for (const key of READING_KEYS) {
    const range = catalog.waterRanges[key];
    const saved = draft?.waterReadings?.find((w) => readingKey(w.name) === key)?.value;
    const last = visit.lastValues?.[key]?.slice(-1)[0];
    const mid = range ? (range.goodFrom + range.goodTo) / 2 : 0;
    readings[key] = round(saved ?? last ?? mid, DIGITS[key]);
  }

  const draftTasks = draft?.checklist ?? [];
  const tasks: ChecklistItem[] = catalog.checklist.map((t) => ({
    label: t.name,
    checked: draftTasks.some((d) => d.task === t.name && d.done),
  }));
  for (const d of draftTasks) if (!tasks.some((t) => t.label === d.task)) tasks.push({ label: d.task, checked: d.done });

  const draftChemicals = draft?.chemicals ?? [];
  const chemicals: ChemicalEntry[] = catalog.chemicals.map((c) => {
    const saved = draftChemicals.find((d) => (d.catalogItemId && d.catalogItemId === c._id) || d.name.toLowerCase() === c.name.toLowerCase());
    return {
      name: c.name,
      catalogItemId: c._id,
      selected: !!saved,
      unit: saved?.unit ?? c.unit ?? "kg",
      quantity: saved?.quantity ?? c.defaultQuantity ?? 1,
      reason: saved?.reason,
      allowance: saved?.allowanceQuantity,
    };
  });
  for (const d of draftChemicals) {
    if (!chemicals.some((c) => (d.catalogItemId && c.catalogItemId === d.catalogItemId) || c.name.toLowerCase() === d.name.toLowerCase()))
      chemicals.push({ name: d.name, catalogItemId: d.catalogItemId, selected: true, unit: d.unit, quantity: d.quantity, reason: d.reason, allowance: d.allowanceQuantity });
  }

  const parts: PartEntry[] = (draft?.parts ?? []).map((p) => ({
    name: p.name,
    quantity: p.quantity,
    catalogItemId: p.catalogItemId,
    info: catalog.parts.find((c) => (p.catalogItemId && c._id === p.catalogItemId) || c.name === p.name)?.category ?? "",
  }));

  return {
    step: stepFromDraft(visit.status, draft),
    beforePhotos: (draft?.beforePhotos ?? []).map((p) => p.url),
    afterPhotos: (draft?.afterPhotos ?? []).map((p) => p.url),
    readings,
    tasks,
    chemicals,
    parts,
    equipmentChanges: draft?.equipmentChanges ?? [],
    customerNote: draft?.customerNotes ?? "",
    officeNote: draft?.internalNotes ?? "",
    recommendation: draft?.recommendation ?? "",
  };
}

export function useServiceVisitController(visit: VisitContext, catalog: FieldCatalog) {
  const initial = useRef<Initial | null>(null);
  if (!initial.current) initial.current = buildInitial(visit, catalog);
  const init = initial.current;

  const [currentStep, setCurrentStep] = useState(init.step);

  // ── Timer: counts from the visit's `startedAt` (set by the backend when the visit goes IN_PROGRESS) ──
  const mountedAt = useRef(Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const startedMs = visit.visit?.startedAt ? Date.parse(visit.visit.startedAt) : NaN;
  const elapsedSeconds = Math.max(0, Math.floor((now - (Number.isNaN(startedMs) ? mountedAt.current : startedMs)) / 1000));
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const elapsedLabel = `${pad2(Math.floor(elapsedSeconds / 60))}:${pad2(elapsedSeconds % 60)}`;

  // ── Step 1: Before Photos / Step 4: After Photos (local uri until uploaded, then the server url) ──
  const [beforePhotos, setBeforePhotos] = useState<string[]>(init.beforePhotos);
  const [afterPhotos, setAfterPhotos] = useState<string[]>(init.afterPhotos);
  const addBeforePhoto = (path: string) => setBeforePhotos((p) => [...p, path]);
  const addAfterPhoto = (path: string) => setAfterPhotos((p) => [...p, path]);
  /** Dart `List.remove(value)` removes the first occurrence */
  const removeBeforePhoto = (path: string) =>
    setBeforePhotos((p) => {
      const i = p.indexOf(path);
      return i < 0 ? p : p.filter((_, k) => k !== i);
    });
  const removeAfterPhoto = (path: string) =>
    setAfterPhotos((p) => {
      const i = p.indexOf(path);
      return i < 0 ? p : p.filter((_, k) => k !== i);
    });

  // ── Step 2: Water Readings (ranges and units from the catalog) ──
  const [readings, setReadings] = useState<Readings>(init.readings);
  const ranges = catalog.waterRanges;
  const bump = (key: ReadingKey, dir: 1 | -1) =>
    setReadings((r) => ({ ...r, [key]: round(clamp(r[key] + dir * STEP[key], LIMITS[key][0], LIMITS[key][1]), DIGITS[key]) }));
  /** "Last: 7.3 · 7.4 · 7.2" (newest first) from the pool's previous reports; undefined when there is none */
  const lastLabel = (key: ReadingKey) => {
    const values = visit.lastValues?.[key];
    return values?.length ? `Last: ${[...values].reverse().join(" · ")}` : undefined;
  };

  // ── Step 3: Work Done ──
  const [tasks, setTasks] = useState<ChecklistItem[]>(init.tasks);
  const toggleTask = (index: number) => setTasks((t) => t.map((x, i) => (i === index ? { ...x, checked: !x.checked } : x)));

  const [chemicals, setChemicals] = useState<ChemicalEntry[]>(init.chemicals);
  const toggleChemical = (index: number) =>
    setChemicals((c) => c.map((x, i) => (i === index ? { ...x, selected: !x.selected } : x)));
  const setChemicalQuantity = (index: number, quantity: number) =>
    setChemicals((c) => c.map((x, i) => (i === index ? { ...x, quantity } : x)));
  const setChemicalReason = (index: number, reason: string) =>
    setChemicals((c) => c.map((x, i) => (i === index ? { ...x, reason } : x)));
  /** set when the submit was refused for a missing reason: the reason fields then show on the chosen chemicals (D-11) */
  const [reasonRequired, setReasonRequired] = useState(false);
  const addCustomChemical = (name: string, amount: number, unit: string) =>
    setChemicals((c) => [...c, { name, selected: true, quantity: amount, unit }]);

  const [parts, setParts] = useState<PartEntry[]>(init.parts);
  const addPart = (name: string, info: string, quantity = 1, catalogItemId?: string) =>
    setParts((p) => [...p, { name, info, quantity, catalogItemId }]);
  const removePart = (index: number) => setParts((p) => p.filter((_, i) => i !== index));

  // The pool's units come from the visit (GET /visits/:id). A unit is "Working OK" while its backend status is ACTIVE; what the technician
  // changed is kept locally (`edits`, by id) until "Continue" sends it with PATCH /equipment/:id, so a refetch after add / replace keeps it.
  type EquipmentEdit = { ok?: boolean; status?: AttentionStatus; notes?: string };
  const [edits, setEdits] = useState<Record<string, EquipmentEdit>>({});
  /** last status + notes sent per unit, so going back and pressing Continue again does not resend them */
  const sentEquipment = useRef<Record<string, string>>({});
  const equipmentSection: EquipmentEntry[] = visit.equipment.map((e) => {
    const edit = edits[e._id];
    return {
      id: e._id,
      name: [e.brand, e.type, e.model].filter(Boolean).join(" "),
      serial: e.serialNumber ?? "",
      checked: edit?.ok ?? e.status === "ACTIVE",
      status: edit?.status ?? (e.status === "REPLACED" ? "REPLACED" : "REPAIR_NEEDED"),
      notes: edit?.notes ?? "",
    };
  });
  const editEquipment = (index: number, patch: EquipmentEdit) => {
    const id = equipmentSection[index]?.id;
    if (id) setEdits((m) => ({ ...m, [id]: { ...m[id], ...patch } }));
  };
  const toggleEquipment = (index: number) => editEquipment(index, { ok: !equipmentSection[index]?.checked });
  const setEquipmentStatus = (index: number, status: AttentionStatus) => editEquipment(index, { status });
  const setEquipmentNotes = (index: number, notes: string) => editEquipment(index, { notes });

  /** the live /equipment calls (add / replace / status) are also listed in the report as `equipmentChanges[]` */
  const [equipmentChanges, setEquipmentChanges] = useState<EquipmentChange[]>(init.equipmentChanges);
  const recordEquipmentChange = (change: EquipmentChange) =>
    setEquipmentChanges((c) => [...c, { ...change, at: new Date().toISOString() }]);

  const [updateEquipment] = useUpdateEquipmentMutation();
  /**
   * PATCH /equipment/:id for every unit whose status differs from the server's (ticked = ACTIVE, unticked = the chosen status),
   * or that got notes. The visit must be IN_PROGRESS. Returns the changes recorded, for the report body.
   */
  const saveEquipmentStatuses = async (): Promise<EquipmentChange[]> => {
    const recorded: EquipmentChange[] = [];
    for (const e of equipmentSection) {
      const server = visit.equipment.find((x) => x._id === e.id);
      if (!server) continue;
      const status: EquipmentStatus = e.checked ? "ACTIVE" : e.status;
      const notes = e.checked ? "" : e.notes.trim();
      const signature = `${status}|${notes}`;
      if (status === server.status && !notes) continue;
      if (sentEquipment.current[e.id] === signature) continue;
      await updateEquipment({ id: e.id, body: { status, ...(notes ? { notes } : {}) } }).unwrap();
      sentEquipment.current[e.id] = signature;
      const change: EquipmentChange = { action: "STATUS_CHANGED", equipmentId: e.id, type: server.type, status, ...(notes ? { notes } : {}), at: new Date().toISOString() };
      recorded.push(change);
      setEquipmentChanges((c) => [...c, change]);
    }
    return recorded;
  };

  /** parts + units replaced during the visit (replace flow, or status set to Replaced), including the choices not yet saved */
  const replacedPartsCount =
    parts.length +
    equipmentChanges.filter((c) => c.action === "REPLACED" || c.status === "REPLACED").length +
    equipmentSection.filter((e) => !e.checked && e.status === "REPLACED").length;

  /** opens Request a quote with this visit's pool and visit prefilled */
  const onRequestQuote = () => {
    if (!visit.visitId || !visit.poolId) return;
    go("/(main)/request-quote", { poolId: visit.poolId, poolName: visit.pool?.name ?? "", visitId: visit.visitId });
  };

  // ── Step 5: Notes ──
  const [customerNote, setCustomerNote] = useState(init.customerNote);
  const [officeNote, setOfficeNote] = useState(init.officeNote);
  const [recommendation, setRecommendation] = useState(init.recommendation);

  // ── Saving / Step 6: Review & Complete ──
  const [uploadFiles] = useUploadFilesMutation();
  const [updateStatus] = useUpdateVisitStatusMutation();
  const [saveDraft] = useSaveReportDraftMutation();
  const [submitReport] = useSubmitReportMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const busyRef = useRef(false);
  const excessReasonRefused = useRef(false);
  const [submittedVisible, setSubmittedVisible] = useState(false);
  const [flags, setFlags] = useState<ReportFlag[]>([]);

  const nextStep = () => setCurrentStep((s) => (s < TOTAL_STEPS - 1 ? s + 1 : s));
  const previousStep = (onExit: () => void) => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
    else onExit();
  };

  /** Upload what is still a local file and keep the server urls in the store (so a retry never uploads twice). */
  const uploadPhotos = async (uris: string[], set: (urls: string[]) => void) => {
    if (uris.every((u) => /^(https?:\/\/|\/uploads\/)/.test(u))) return uris;
    const urls = await uploadImages((form) => uploadFiles(form), uris, "photo");
    set(urls);
    return urls;
  };

  /** the report fields of the steps finished so far (`upTo` = the step whose Continue was pressed) */
  const buildBody = (upTo: number, before: string[], after: string[], extraChanges: EquipmentChange[] = []): VisitReportBody => {
    const body: VisitReportBody = {};
    if (upTo >= 1) body.beforePhotos = before.map((url) => ({ url }));
    if (upTo >= 2)
      body.waterReadings = READING_KEYS.map((key) => {
        const range = ranges[key];
        return { name: range?.name ?? key, value: readings[key], ...(range?.unit ? { unit: range.unit } : {}) };
      });
    if (upTo >= 3) {
      body.checklist = tasks.map((t) => ({ task: t.label, done: t.checked }));
      body.chemicals = chemicals
        .filter((c) => c.selected)
        .map((c) => ({
          ...(c.catalogItemId ? { catalogItemId: c.catalogItemId } : {}),
          name: c.name,
          quantity: c.quantity,
          unit: c.unit,
          ...(c.reason?.trim() ? { reason: c.reason.trim() } : {}),
        }));
      body.parts = parts.map((p) => ({ ...(p.catalogItemId ? { catalogItemId: p.catalogItemId } : {}), name: p.name, quantity: p.quantity, unit: "pcs" }));
      body.equipmentChanges = [...equipmentChanges, ...extraChanges];
    }
    if (upTo >= 4) body.afterPhotos = after.map((url) => ({ url }));
    if (upTo >= 5) {
      body.customerNotes = customerNote;
      body.internalNotes = officeNote;
      if (recommendation.trim()) body.recommendation = recommendation.trim().slice(0, 2000);
    }
    return body;
  };

  /** Runs an async action once at a time; shows the backend message when it fails. Returns true on success. */
  const guarded = async (title: string, run: () => Promise<void>, setBusy: (b: boolean) => void = setIsSaving) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      await run();
      return true;
    } catch (e) {
      errorMsg(title, getErrorMessage(e));
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  /** Step 0 "I'm on my way": the visit goes EN_ROUTE and the customer is told. Only an ASSIGNED visit can do it. */
  const [onTheWay, setOnTheWay] = useState(visit.status !== "ASSIGNED");
  const markOnTheWay = () =>
    guarded("Could not update the status", async () => {
      await updateStatus({ id: visit.visitId as string, body: { status: "EN_ROUTE" } }).unwrap();
      setOnTheWay(true);
    });

  /** Step 0 "Confirm Arrival": the visit goes IN_PROGRESS (drafts and equipment writes need it). */
  const confirmArrival = () =>
    guarded("Could not confirm the arrival", async () => {
      if (visit.status !== "IN_PROGRESS") await updateStatus({ id: visit.visitId as string, body: { status: "IN_PROGRESS" } }).unwrap();
    });

  /** Steps 1-5 "Continue": upload the photos, save the draft, then move on. */
  const saveStep = (step: number) =>
    guarded("Could not save the visit", async () => {
      const before = step >= 1 ? await uploadPhotos(beforePhotos, setBeforePhotos) : beforePhotos;
      const after = step >= 4 ? await uploadPhotos(afterPhotos, setAfterPhotos) : afterPhotos;
      // step 3 (Work Done): the units' status goes to PATCH /equipment/:id first, so the draft already lists those changes
      const newChanges = step === 3 ? await saveEquipmentStatuses() : [];
      const res = await saveDraft({ id: visit.visitId as string, body: buildBody(step, before, after, newChanges) }).unwrap();
      // the draft answers with each chemical's allowance: show the reason field now, before the final submit
      const allowances = new Map((res.data.chemicals ?? []).map((c) => [c.name, c.allowanceQuantity]));
      if (step === 3) {
        const next = chemicals.map((c) => ({ ...c, allowance: allowances.get(c.name) ?? c.allowance }));
        setChemicals(next);
        if (next.some((c) => c.selected && c.allowance != null && c.quantity > c.allowance && !c.reason?.trim())) {
          setReasonRequired(true);
          throw new Error("A chemical is above its allowance. Add a reason for the office, then continue.");
        }
      }
    });

  /** Step 6 "Complete Service": the visit becomes SUBMITTED and the office gets the report. */
  const completeService = () =>
    guarded(
      "Could not submit the report",
      async () => {
        const before = await uploadPhotos(beforePhotos, setBeforePhotos);
        const after = await uploadPhotos(afterPhotos, setAfterPhotos);
        let res;
        try {
          res = await submitReport({ id: visit.visitId as string, body: buildBody(5, before, after) }).unwrap();
        } catch (e) {
          if (getErrorStatus(e) === 422 && /reason required/i.test(getErrorMessage(e))) excessReasonRefused.current = true;
          throw e;
        }
        setFlags(res.data.flags ?? []);
        setSubmittedVisible(true);
      },
      setIsSubmitting,
    ).then((ok) => {
      // the backend refuses a report whose chemicals are above the allowance without a reason: take the technician back to them
      if (!ok && excessReasonRefused.current) {
        excessReasonRefused.current = false;
        setReasonRequired(true);
        setCurrentStep(3);
      }
      return ok;
    });

  /** the bottom button of every step */
  const onContinue = async () => {
    if (currentStep >= TOTAL_STEPS - 1) {
      await completeService();
      return;
    }
    // step 0 of an ASSIGNED visit: first "I'm on my way" (stay on the step), then "Confirm Arrival"
    if (currentStep === 0 && !onTheWay) {
      await markOnTheWay();
      return;
    }
    const ok = currentStep === 0 ? await confirmArrival() : await saveStep(currentStep);
    if (ok) nextStep();
  };

  /** step 0 shortcut: the technician is already at the pool, skip "on my way" */
  const arrivedAlready = async () => {
    if (await confirmArrival()) nextStep();
  };

  return {
    currentStep, setCurrentStep, nextStep, previousStep, onContinue, onTheWay, arrivedAlready,
    elapsedSeconds, elapsedLabel,
    visit,
    beforePhotos, afterPhotos, addBeforePhoto, addAfterPhoto, removeBeforePhoto, removeAfterPhoto,
    readings, ranges, bump, lastLabel,
    tasks, toggleTask,
    chemicals, toggleChemical, setChemicalQuantity, setChemicalReason, reasonRequired, addCustomChemical,
    parts, addPart, removePart,
    equipmentSection, toggleEquipment, setEquipmentStatus, setEquipmentNotes, recordEquipmentChange,
    replacedPartsCount, onRequestQuote,
    customerNote, setCustomerNote, officeNote, setOfficeNote, recommendation, setRecommendation,
    isSaving, isSubmitting, completeService, submittedVisible, flags,
  };
}

export type ServiceVisitController = ReturnType<typeof useServiceVisitController>;

/** Flutter `Get.find<ServiceVisitController>()` */
export const ServiceVisitContext = createContext<ServiceVisitController | null>(null);

export function useServiceVisit(): ServiceVisitController {
  const ctx = useContext(ServiceVisitContext);
  if (!ctx) throw new Error("useServiceVisit must be used inside <ServiceVisitContext.Provider>");
  return ctx;
}
