import { SurfacePanel } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useTrackSubjectsPanel } from "../hooks/useTrackSubjectsPanel";
import { TrackSubjectsBody } from "./TrackSubjectsBody";

/** Renders the current subjects for a selected track and mapping controls. */
export function TrackSubjectsPanel() {
  const { user } = useAuthSnapshot();
  const isMobile = useLayoutMode() === "mobile";
  const canMutate = capabilities.adminAcademicAdminWrites || user?.role === "super_admin";
  const state = useTrackSubjectsPanel();
  const body = (
    <TrackSubjectsBody
      addPending={state.mutations.linkMutation.isPending}
      addSubject={state.addSubject}
      canMutate={canMutate}
      error={
        state.queries.tracks.error ??
        state.queries.subjects.error ??
        state.queries.trackSubjects.error
      }
      isLoading={state.queries.tracks.isLoading || state.queries.subjects.isLoading}
      isMappingLoading={state.queries.trackSubjects.isLoading}
      labels={{
        track: state.t("academic.fields.track"),
        subject: state.t("academic.fields.subject"),
        addSubject: state.t("academic.actions.addSubject"),
        removeSubject: state.t("academic.actions.removeSubject"),
        forbiddenTitle: state.t("academic.states.forbiddenTitle"),
        forbiddenBody: state.t("academic.states.forbiddenBody"),
        unavailableTitle: state.t("academic.states.unavailableTitle"),
        unavailableBody: state.t("academic.states.unavailableBody"),
      }}
      mappings={state.queries.trackSubjects.data ?? []}
      onRemove={state.removeSubject}
      onSelectSubject={state.setSubjectId}
      onSelectTrack={state.setTrackId}
      subjectId={state.subjectId}
      subjectOptions={state.subjectOptions}
      trackId={state.trackId}
      trackOptions={state.trackOptions}
    />
  );
  return isMobile ? body : <SurfacePanel>{body}</SurfacePanel>;
}
