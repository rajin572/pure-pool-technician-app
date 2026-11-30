import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useUploadFilesMutation, uploadImages } from "@/api/uploadApi";
import { useSaveReportDraftMutation, useSubmitReportMutation, useUpdateVisitStatusMutation } from "@/api/visitsApi";
import type { EquipmentChange, FieldCatalog, ReportFlag, VisitReportBody, VisitReportDoc, WaterRange } from "@/api/types";
import { go } from "@/features/profile/nav";
import { getErrorMessage } from "@/lib/errors";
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
  /** the backend asks for it when the quantity is over the allowance (no input for it in the design, D-11) */
  reason?: string;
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
  checked: boolean;
}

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
    };
  });
  for (const d of draftChemicals) {
    if (!chemicals.some((c) => (d.catalogItemId && c.catalogItemId === d.catalogItemId) || c.name.toLowerCase() === d.name.toLowerCase()))
      chemicals.push({ name: d.name, catalogItemId: d.catalogItemId, selected: true, unit: d.unit, quantity: d.quantity, reason: d.reason });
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
  const addCustomChemical = (name: string, amount: number, unit: string) =>
    setChemicals((c) => [...c, { name, selected: true, quantity: amount, unit }]);

  const [parts, setParts] = useState<PartEntry[]>(init.parts);
  const addPart = (name: string, info: string, quantity = 1, catalogItemId?: string) =>
    setParts((p) => [...p, { name, info, quantity, catalogItemId }]);
  const removePart = (index: number) => setParts((p) => p.filter((_, i) => i !== index));

  // The pool's units come from the visit (GET /visits/:id); only the ticking is local (ids of the unticked ones), so a refetch after add / replace keeps it.
  const [unticked, setUnticked] = useState<string[]>([]);
  const equipmentSection: EquipmentEntry[] = visit.equipment.map((e) => ({
    id: e._id,
    name: [e.brand, e.type, e.model].filter(Boolean).join(" "),
    serial: e.serialNumber ?? "",
    checked: !unticked.includes(e._id),
  }));
  const toggleEquipment = (index: number) => {
    const id = equipmentSection[index]?.id;
    if (id) setUnticked((u) => (u.includes(id) ? u.filter((x) => x !== id) : [...u, id]));
  };

  /** the live /equipment calls (add / replace) are also listed in the report as `equipmentChanges[]` */
  const [equipmentChanges, setEquipmentChanges] = useState<EquipmentChange[]>(init.equipmentChanges);
  const recordEquipmentChange = (change: EquipmentChange) =>
    setEquipmentChanges((c) => [...c, { ...change, at: new Date().toISOString() }]);

  const replacedPartsCount = parts.length + equipmentSection.filter((e) => !e.checked).length;

  /** opens Request a quote with this visit's pool and visit prefilled */
  const onRequestQuote = () => {
    if (!visit.visitId || !visit.poolId) return;
    go("/(main)/request-quote", { poolId: visit.poolId, poolName: visit.pool?.name ?? "", visitId: visit.visitId });
  };

  // ── Step 5: Notes ──
  const [customerNote, setCustomerNote] = useState(init.customerNote);
  const [officeNote, setOfficeNote] = useState(init.officeNote);

  // ── Saving / Step 6: Review & Complete ──
  const [uploadFiles] = useUploadFilesMutation();
  const [updateStatus] = useUpdateVisitStatusMutation();
  const [saveDraft] = useSaveReportDraftMutation();
  const [submitReport] = useSubmitReportMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const busyRef = useRef(false);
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
  const buildBody = (upTo: number, before: string[], after: string[]): VisitReportBody => {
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
          ...(c.reason ? { reason: c.reason } : {}),
        }));
      body.parts = parts.map((p) => ({ ...(p.catalogItemId ? { catalogItemId: p.catalogItemId } : {}), name: p.name, quantity: p.quantity, unit: "pcs" }));
      body.equipmentChanges = equipmentChanges;
    }
    if (upTo >= 4) body.afterPhotos = after.map((url) => ({ url }));
    if (upTo >= 5) {
      body.customerNotes = customerNote;
      body.internalNotes = officeNote;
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
      await saveDraft({ id: visit.visitId as string, body: buildBody(step, before, after) }).unwrap();
    });

  /** Step 6 "Complete Service": the visit becomes SUBMITTED and the office gets the report. */
  const completeService = () =>
    guarded(
      "Could not submit the report",
      async () => {
        const before = await uploadPhotos(beforePhotos, setBeforePhotos);
        const after = await uploadPhotos(afterPhotos, setAfterPhotos);
        const res = await submitReport({ id: visit.visitId as string, body: buildBody(5, before, after) }).unwrap();
        setFlags(res.data.flags ?? []);
        setSubmittedVisible(true);
      },
      setIsSubmitting,
    );

  /** the bottom button of every step */
  const onContinue = async () => {
    if (currentStep >= TOTAL_STEPS - 1) {
      await completeService();
      return;
    }
    const ok = currentStep === 0 ? await confirmArrival() : await saveStep(currentStep);
    if (ok) nextStep();
  };

  return {
    currentStep, setCurrentStep, nextStep, previousStep, onContinue,
    elapsedSeconds, elapsedLabel,
    visit,
    beforePhotos, afterPhotos, addBeforePhoto, addAfterPhoto, removeBeforePhoto, removeAfterPhoto,
    readings, ranges, bump, lastLabel,
    tasks, toggleTask,
    chemicals, toggleChemical, setChemicalQuantity, addCustomChemical,
    parts, addPart, removePart,
    equipmentSection, toggleEquipment, recordEquipmentChange,
    replacedPartsCount, onRequestQuote,
    customerNote, setCustomerNote, officeNote, setOfficeNote,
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
