import type { VisitEquipment } from "@/api/types";
import { useGetVisitQuery } from "@/api/visitsApi";

/** stable empty list: an effect depending on `equipment` must not re-run on every render */
const NO_EQUIPMENT: VisitEquipment[] = [];

/**
 * The visit behind the screens opened with the route param `jobId` (the real visit `_id`, passed by Home / Schedule / My Works):
 * ids, status, pool, property address, customer, the pool's equipment, last visit and the saved report/draft, all from `GET /visits/:id`.
 * Equipment writes and status changes refetch it (tag "Visit"), so `equipment` always lists the pool's current units.
 */
export function useVisitContext(jobId?: string) {
  const { data, isLoading, isFetching, error, refetch } = useGetVisitQuery(jobId ?? "", { skip: !jobId });
  const details = data?.data ?? null;
  const visit = details?.visit ?? null;
  const pool = visit?.poolId ?? null;
  return {
    visitId: visit?._id ?? null,
    poolId: pool?._id ?? null,
    status: visit?.status ?? null,
    visit,
    pool,
    customer: visit?.customerId ?? null,
    property: pool?.propertyId ?? null,
    equipment: details?.equipment ?? NO_EQUIPMENT,
    officeNote: details?.officeNote ?? null,
    lastVisit: details?.lastVisit ?? null,
    lastValues: details?.lastValues ?? null,
    report: details?.report ?? null,
    loaded: details !== null,
    isLoading,
    isFetching,
    error,
    refetch,
  };
}

export type VisitContext = ReturnType<typeof useVisitContext>;
