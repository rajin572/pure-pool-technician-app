/**
 * Backend contract types (backend_purepool, base path /api/v1).
 *   success: { success: true, data, meta? }
 *   failure: { success: false, error: { code, message } }   (read with src/lib/errors.ts)
 * Ids: service views use `id`, raw documents `_id` (qa.md Q-30) - use idOf() when a row may have either.
 */
import type { Role } from "@/config/roles";

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  /** per-tab totals on list endpoints */
  counts?: Record<string, number>;
  unread?: number;
  [key: string]: unknown;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string };
}

export type Locale = "en" | "es" | "fr" | "de" | "nl";
export type AccountStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "SUSPENDED";

export interface NotificationPreferences {
  email?: boolean;
  push?: boolean;
  visitReminders?: boolean;
  reports?: boolean;
  billing?: boolean;
}

/** `GET /auth/me` and `data.user` of login / register */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  preferredLocale?: Locale;
  avatarUrl?: string | null;
  notificationPreferences?: NotificationPreferences;
  deletionRequestedAt?: string | null;
  lastLoginAt?: string | null;
}

/** login / register / refresh */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
}

export interface AuthSession extends AuthTokens {
  user: AuthUser;
}

/** `POST /uploads` → `data[]` */
export interface UploadedFile {
  url: string;
  mimeType: string;
  size: number;
}

export interface NotificationItem {
  _id: string;
  kind?: string;
  title: string;
  body?: string;
  readAt?: string | null;
  resourceType?: string;
  resourceId?: string;
  createdAt: string;
}

export interface NotificationQuery {
  page?: number;
  limit?: number;
  unread?: boolean;
}

export type VisitStatus =
  | "SCHEDULED"
  | "ASSIGNED"
  | "EN_ROUTE"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "COMPLETED"
  | "CANCELLED"
  | "MISSED";

export type VisitType = "INSTALLATION" | "MAINTENANCE" | "REPAIR" | "EXTRA" | "EMERGENCY" | "INSPECTION";

/** A visit as `GET /technician/home` returns it (raw document with populated pool and customer). */
export interface HomeVisit {
  _id: string;
  status: VisitStatus;
  type: VisitType;
  category?: string;
  title?: string;
  urgency?: "NORMAL" | "URGENT" | "EMERGENCY";
  scheduledAt: string;
  plannedDurationMinutes?: number;
  poolId?: {
    _id: string;
    name?: string;
    photos?: string[];
    poolType?: string;
    propertyId?: {
      address?: string;
      city?: string;
      postalCode?: string;
      location?: { lat?: number; lng?: number };
    } | null;
  } | null;
  customerId?: { _id: string; name?: string; phone?: string; avatarUrl?: string | null } | null;
}

/** `GET /technician/home` (`date` is the company-timezone day, YYYY-MM-DD) */
export interface TechnicianHome {
  date: string;
  greetingName?: string;
  inProgress: HomeVisit | null;
  upNext: HomeVisit[];
  /** SUBMITTED and COMPLETED visits */
  completed: HomeVisit[];
  counts: { total: number; done: number; unreadNotifications: number; reportsSentBack: number };
  pools: number;
}

/** `GET /catalog/field` (backend catalog.service.js `fieldCatalog`) */
export interface CatalogItem {
  _id: string;
  kind: string;
  name: string;
  category?: string;
  sku?: string;
  unit?: string;
  unitPrice?: number;
  defaultQuantity?: number;
  sortOrder?: number;
  active?: boolean;
  metadata?: Record<string, unknown>;
}

export interface WaterRange {
  name: string;
  unit: string;
  min: number;
  goodFrom: number;
  goodTo: number;
  max: number;
  catalogItemId?: string;
}

export interface FieldCatalog {
  checklist: CatalogItem[];
  chemicals: CatalogItem[];
  parts: CatalogItem[];
  equipmentTypes: CatalogItem[];
  equipmentBrands: CatalogItem[];
  services: CatalogItem[];
  waterRanges: Record<"ph" | "chlorine" | "alkalinity" | "temperature", WaterRange> & Record<string, WaterRange>;
  chemicalUnits: string[];
  labourRate: number;
}

/** Pool as the pool lists return it (`GET /pools`, lean documents with propertyId and customerId populated). */
export interface PoolListItem {
  _id: string;
  name?: string;
  status?: string;
  propertyId?: { _id?: string; name?: string; address?: string; city?: string; postalCode?: string } | null;
  customerId?: { _id?: string; name?: string; phone?: string; email?: string } | null;
}

export interface PoolSearchQuery {
  search?: string;
  page?: number;
  limit?: number;
}

export type EquipmentStatus = "ACTIVE" | "REPAIR_NEEDED" | "REPLACED" | "REMOVED";
export type EquipmentCondition = "GOOD" | "AGEING" | "POOR";

/** `POST /equipment` body (strict: unknown keys are rejected). `poolId` and `type` are required. */
export interface AddEquipmentBody {
  poolId: string;
  type: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  warrantyYears?: number;
}

/** `PATCH /equipment/:id` body (every key optional). */
export interface UpdateEquipmentBody {
  status?: EquipmentStatus;
  condition?: EquipmentCondition;
  notes?: string;
  type?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  warrantyYears?: number;
}

/** `POST /equipment/:id/replace` body: the new unit (type and brand default to the old one's). */
export interface ReplaceEquipmentBody {
  type?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  warrantyYears?: number;
  notes?: string;
}

export interface Equipment {
  _id: string;
  poolId: string;
  type: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  installedAt?: string;
  warrantyEndsAt?: string;
  status: EquipmentStatus;
  condition?: EquipmentCondition;
  notes?: string;
}

/** Pool values a technician may correct: the backend enums, sent only when changed. */
export interface PoolCorrectionChanges {
  poolType?: string;
  waterType?: string;
  surfaceType?: string;
  volumeM3?: number;
}

export interface PoolCorrectionBody {
  visitId: string;
  changes: PoolCorrectionChanges;
}

/** `POST /pools/:poolId/corrections` -> `data` (`applied` is true when nothing needs office review). */
export interface PoolCorrectionResult {
  applied: boolean;
  reviewRequired: string[];
  records: { _id: string; status: string }[];
}

/** Pool inside `GET /visits/:id` (`visit.poolId`, populated by visits.service `poolPopulate`). */
export interface VisitPool {
  _id: string;
  name?: string;
  photos?: string[];
  poolType?: string;
  shape?: string;
  volumeM3?: number;
  length?: number;
  width?: number;
  depth?: number;
  waterType?: string;
  surfaceType?: string;
  accessInstructions?: string;
  propertyId?: {
    _id?: string;
    name?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    location?: { lat?: number; lng?: number };
  } | null;
}

export interface VisitEquipment extends Equipment {
  warrantyStatus: "VALID" | "EXPIRED" | "UNKNOWN";
}

/** `GET /visits/:id` -> `data`, only the part tasks 06 needs (task 09 extends it). */
export interface VisitDetails {
  visit: {
    _id: string;
    status: VisitStatus;
    type: VisitType;
    title?: string;
    scheduledAt: string;
    startedAt?: string | null;
    fieldCompletedAt?: string | null;
    poolId: VisitPool | null;
    customerId?: { _id: string; name?: string; phone?: string; email?: string; avatarUrl?: string | null } | null;
  };
  /** ACTIVE and REPAIR_NEEDED equipment of the pool */
  equipment: VisitEquipment[];
  officeNote?: string | null;
}

export type QuoteCategory = "EQUIPMENT_FAILURE" | "WORN_PART" | "LEAK" | "STRUCTURAL_DAMAGE" | "UPGRADE_RECOMMENDED" | "OTHER";
export type QuoteUrgency = "CAN_WAIT" | "DO_SOON" | "DOING_NOW";

/** `POST /quotes` body (strict: unknown keys are rejected). Only `poolId` is required; the policy needs at least 2 `photos` from a technician. */
export interface QuoteRequestBody {
  poolId: string;
  category?: QuoteCategory;
  affectedEquipment?: string;
  replacementPart?: string;
  partQuantity?: number;
  labourHours?: number;
  urgency?: QuoteUrgency;
  photos?: string[];
  customerNote?: string;
  officeNote?: string;
  /** the technician's own visit on that pool */
  visitId?: string;
}

/** `POST /quotes` response data (the created quote, status TO_PRICE) */
export interface QuoteCreated {
  _id: string;
  number?: string;
  status?: string;
}

/** Rows come with `id` (service views) or `_id` (raw documents). */
export const idOf = (row: { id?: string; _id?: string }) => (row.id ?? row._id) as string;

/* ───────── Task 09: field operations (schedule, visit flow, report) ───────── */

/** `GET /schedule/calendar?from&to` -> `data.days[]` (company-local day, cancelled visits excluded) */
export interface CalendarDay {
  date: string;
  total: number;
  done: number;
  unassigned: number;
}

export interface ScheduleCalendar {
  from: string;
  to: string;
  days: CalendarDay[];
}

/** `GET /routes/:technicianId?date=` -> `data[]` (raw visit documents, pool + property and customer populated) */
export interface RouteStop {
  sequence: number;
  visit: HomeVisit;
}

/** `GET /visits` query (technician: only own visits). `status` is a comma list. */
export interface VisitListQuery {
  status?: string;
  page?: number;
  limit?: number;
  sort?: "asc" | "desc";
}

export type ReportStatus = "DRAFT" | "TO_CHECK" | "SENT_BACK" | "APPROVED";

export interface ReportPhoto {
  url: string;
  uploadedAt?: string;
}

export interface ReportWaterReading {
  name: string;
  value: number;
  unit?: string;
}

export interface ReportChecklistItem {
  task: string;
  done: boolean;
}

export interface ReportChemical {
  catalogItemId?: string;
  name: string;
  quantity: number;
  unit: string;
  /** required by the backend when the quantity is over the allowance */
  reason?: string;
  allowanceQuantity?: number;
  excessReviewStatus?: string;
}

export interface ReportPart {
  catalogItemId?: string;
  name: string;
  quantity: number;
  unit: string;
}

export interface ReportFlag {
  code: string;
  severity: string;
  message: string;
}

/** Free-form record the app keeps for each live equipment call made during the visit (`equipmentChanges[]`). */
export interface EquipmentChange {
  action: "ADDED" | "REPLACED" | "STATUS_CHANGED";
  equipmentId?: string;
  replacedEquipmentId?: string;
  type?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  warrantyYears?: number;
  at?: string;
  [key: string]: unknown;
}

/** The visit's report document (`/visits/:id` -> `report`, `POST /visits/:id/report` -> `data`). */
export interface VisitReportDoc {
  _id: string;
  status: ReportStatus;
  waterReadings?: ReportWaterReading[];
  beforePhotos?: ReportPhoto[];
  afterPhotos?: ReportPhoto[];
  checklist?: ReportChecklistItem[];
  chemicals?: ReportChemical[];
  parts?: ReportPart[];
  equipmentChanges?: EquipmentChange[];
  customerNotes?: string;
  internalNotes?: string;
  recommendation?: string;
  flags?: ReportFlag[];
  durationMinutes?: number;
  returnReason?: string;
}

/** Body of `PUT /visits/:id/report/draft` and `POST /visits/:id/report` (strict; the draft allows every key to be missing, the report needs 1+ photo each). */
export interface VisitReportBody {
  waterReadings?: ReportWaterReading[];
  beforePhotos?: ReportPhoto[];
  afterPhotos?: ReportPhoto[];
  checklist?: ReportChecklistItem[];
  chemicals?: ReportChemical[];
  parts?: ReportPart[];
  equipmentChanges?: EquipmentChange[];
  customerNotes?: string;
  internalNotes?: string;
  /** optional, max 2000 chars; shown to the customer on the approved report */
  recommendation?: string;
}

/** The technician may only move a visit to these. SUBMITTED comes from the report call. */
export interface VisitStatusBody {
  status: "EN_ROUTE" | "IN_PROGRESS";
}

export interface EvaluatedReading {
  key: string;
  name: string;
  value: number;
  unit?: string;
  status?: string;
  direction?: string;
}

/** `GET /visits/:id` -> `data`, everything the technician screens read (extends the task 06 part). */
export interface FieldVisitDetails extends Omit<VisitDetails, "visit"> {
  visit: VisitDetails["visit"] & {
    plannedDurationMinutes?: number;
    enRouteAt?: string | null;
    installationCompletedAt?: string | null;
  };
  timeOnSiteMinutes?: number | null;
  lastVisit?: { date: string; technician?: string; readings: EvaluatedReading[] } | null;
  /** last three values per reading key, oldest first */
  lastValues?: Record<string, number[]>;
  report?: VisitReportDoc | null;
}
