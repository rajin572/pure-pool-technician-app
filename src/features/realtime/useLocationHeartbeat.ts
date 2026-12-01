import * as Location from "expo-location";
import { useEffect, useRef } from "react";
import { technicianApi, useGetTechnicianHomeQuery } from "@/api/technicianApi";
import { useAppActive } from "@/features/chat/utils";
import { useAppDispatch } from "@/store/hooks";

const HEARTBEAT_MS = 60_000;

/**
 * Q-39: sends the technician's position (`POST /technician/location`) to the office's "Today's team" map.
 * Foreground only: no background tracking. Mounted once in the signed-in layout (it unmounts on sign-out).
 *
 * Runs while the app is active AND the technician has a visit today that is ASSIGNED / EN_ROUTE / IN_PROGRESS (read
 * from the `GET /technician/home` data the Home screen already loads: `inProgress` is EN_ROUTE / IN_PROGRESS,
 * `upNext` holds the ASSIGNED ones). Sends at once, then about every minute. The foreground permission is asked the
 * first time it is needed; a refusal is remembered for the session and the hook goes quiet. A failed beat is ignored.
 */
export default function useLocationHeartbeat() {
  const dispatch = useAppDispatch();
  const active = useAppActive();
  const { data } = useGetTechnicianHomeQuery();
  const home = data?.data;
  const hasVisit = !!home && (home.inProgress != null || home.upNext.some((v) => v.status === "ASSIGNED"));
  const denied = useRef(false);
  const granted = useRef(false);

  useEffect(() => {
    if (!active || !hasVisit) return;
    let cancelled = false;
    let busy = false;

    const beat = async () => {
      if (busy || denied.current) return;
      busy = true;
      try {
        if (!granted.current) {
          const perm = await Location.requestForegroundPermissionsAsync();
          if (perm.status !== Location.PermissionStatus.GRANTED) {
            denied.current = true;
            return;
          }
          granted.current = true;
        }
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (cancelled) return;
        await dispatch(technicianApi.endpoints.sendLocation.initiate({ lat: pos.coords.latitude, lng: pos.coords.longitude })).unwrap();
      } catch {
        // location off, no fix yet, offline: the next beat tries again; the technician is never told
      } finally {
        busy = false;
      }
    };

    void beat();
    const timer = setInterval(() => void beat(), HEARTBEAT_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [active, hasVisit, dispatch]);
}
