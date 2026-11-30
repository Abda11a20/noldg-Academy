import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { ROUTE_PATHS } from "../../shared/navigation/routes";
import { useAuthSnapshot } from "../../shared/auth/auth-store";

export interface RequireStudentTrackProps {
  enabled: boolean;
  children: ReactNode;
}

/** Sends a student with no saved study track to the account page, where the track is chosen. */
export function RequireStudentTrack({ enabled, children }: RequireStudentTrackProps) {
  const { user } = useAuthSnapshot();
  const location = useLocation();
  const missingTrack = enabled && user?.role === "student" && !user.trackId;
  if (missingTrack && location.pathname !== ROUTE_PATHS.account) {
    return <Navigate replace to={`${ROUTE_PATHS.account}?trackRequired=1`} />;
  }
  return children;
}
