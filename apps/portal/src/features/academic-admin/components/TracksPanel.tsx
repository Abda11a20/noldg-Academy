import type { AcademicTrack } from "@noldg/api/contracts/admin";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  Badge,
  Button,
  EditorialRow,
  ErrorState,
  SearchField,
  Skeleton,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { TrackPagination } from "./TrackPagination";
import { TracksTable } from "./TracksTable";
import { TracksToolbar } from "./TracksToolbar";
import { useTracksPanel } from "../hooks/useTracksPanel";
import { TrackPanelDialogs } from "./TrackPanelDialogs";

function openTrackDialog(
  setEditing: (value: AcademicTrack | undefined) => void,
  setOpen: (value: boolean) => void,
  track?: AcademicTrack,
) {
  setEditing(track);
  setOpen(true);
}

function MobileTracksList({
  rows,
  canMutate,
  loading,
  error,
  emptyLabel,
  editLabel,
  activeLabel,
  disabledLabel,
  onEdit,
}: {
  rows: readonly AcademicTrack[];
  canMutate: boolean;
  loading: boolean;
  error: ReturnType<typeof useTracksPanel>["error"];
  emptyLabel: string;
  editLabel: string;
  activeLabel: string;
  disabledLabel: string;
  onEdit: (row: AcademicTrack) => void;
}) {
  if (loading) return <Skeleton className="h-32" />;
  if (error) return <ErrorState {...error} />;
  if (rows.length === 0) {
    return (
      <div className="py-6">
        <Text size="sm" tone="muted">
          {emptyLabel}
        </Text>
      </div>
    );
  }
  return (
    <div>
      {rows.map((track) => (
        <EditorialRow
          key={track.id}
          subtitle={`${track.system} · ${track.stage}`}
          title={track.name}
          trailing={
            <div className="flex items-center gap-2">
              <Badge size="sm" tone={track.active ? "success" : "neutral"}>
                {track.active ? activeLabel : disabledLabel}
              </Badge>
              {canMutate ? (
                <Button onClick={() => onEdit(track)} size="sm" variant="secondary">
                  {editLabel}
                </Button>
              ) : null}
            </div>
          }
        />
      ))}
    </div>
  );
}

function MobileTracksToolbar({
  search,
  searchKey,
  canMutate,
  searchLabel,
  createLabel,
  onSearch,
  onCreate,
}: {
  search: string;
  searchKey: string;
  canMutate: boolean;
  searchLabel: string;
  createLabel: string;
  onSearch: (value: string) => void;
  onCreate: () => void;
}) {
  return (
    <div className="flex items-end gap-2.5">
      <div className="flex-1">
        <SearchField
          defaultValue={search}
          key={searchKey}
          label={searchLabel}
          onChange={(event) => onSearch(event.currentTarget.value)}
          variant="underline"
        />
      </div>
      {canMutate ? (
        <Button onClick={onCreate} size="sm">
          {createLabel}
        </Button>
      ) : null}
    </div>
  );
}

/** Renders the separated Desktop SurfacePanel and Mobile hairline tracks management panel. */
export function TracksPanel() {
  const { user } = useAuthSnapshot();
  const isMobile = useLayoutMode() === "mobile";
  const canMutate = capabilities.adminAcademicAdminWrites || user?.role === "super_admin";
  const state = useTracksPanel();
  const { t, list, tracks } = state;
  const rows = tracks.data?.items ?? [];
  const openCreate = () => openTrackDialog(state.setEditing, state.setDialogOpen);

  const pagination = (
    <TrackPagination
      {...(tracks.data ? { page: tracks.data } : {})}
      labels={{
        page: t("list.pageLabel"),
        pageSize: t("list.pageSize"),
        placeholder: t("list.pageSizePlaceholder"),
        previous: t("list.previous"),
        next: t("list.next"),
      }}
      onPage={list.setPage}
      onPageSize={list.setPageSize}
      pageStatus={(page, count) => t("list.pageStatus", { page, count })}
    />
  );

  const dialogs = (
    <TrackPanelDialogs
      confirming={state.confirming}
      dialogOpen={state.dialogOpen}
      editing={state.editing}
      onConfirmChange={state.confirmChange}
      onSave={state.save}
      pending={
        state.mutations.createTrackMutation.isPending ||
        state.mutations.updateTrackMutation.isPending
      }
      setConfirming={state.setConfirming}
      setDialogOpen={state.setDialogOpen}
    />
  );

  if (isMobile) {
    return (
      <div className="space-y-4">
        <MobileTracksToolbar
          canMutate={canMutate}
          createLabel={t("academic.actions.createTrack")}
          onCreate={openCreate}
          onSearch={list.setSearch}
          search={list.state.search}
          searchKey={list.searchKey}
          searchLabel={t("academic.filters.search")}
        />
        <MobileTracksList
          activeLabel={t("common.enabled")}
          canMutate={canMutate}
          disabledLabel={t("common.disabled")}
          editLabel={t("academic.actions.edit")}
          emptyLabel={t("academic.states.empty")}
          error={state.error}
          loading={tracks.isLoading}
          onEdit={(row) => openTrackDialog(state.setEditing, state.setDialogOpen, row)}
          rows={rows}
        />
        {pagination}
        {dialogs}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SurfacePanel>
        <TracksToolbar
          activeOptions={state.activeOptions}
          filters={list.state.filters}
          labels={{
            search: t("academic.filters.search"),
            system: t("academic.filters.system"),
            stage: t("academic.filters.stage"),
            active: t("academic.filters.active"),
            create: t("academic.actions.createTrack"),
            all: t("academic.filters.all"),
          }}
          onFilter={(key, value) => list.setFilters({ ...list.state.filters, [key]: value })}
          onSearch={list.setSearch}
          search={list.state.search}
          searchKey={list.searchKey}
          stageOptions={state.stageOptions}
          systemOptions={state.systemOptions}
          {...(canMutate ? { onCreate: openCreate } : {})}
        />
      </SurfacePanel>
      <SurfacePanel className="overflow-hidden" padded={false}>
        <TracksTable
          canMutate={canMutate}
          columns={state.columns}
          disableLabel={t("academic.actions.disable")}
          editLabel={t("academic.actions.edit")}
          emptyLabel={t("academic.states.empty")}
          enableLabel={t("academic.actions.enable")}
          {...(state.error ? { error: state.error } : {})}
          label={t("academic.tabs.tracks")}
          loading={tracks.isLoading}
          onEdit={(row) => openTrackDialog(state.setEditing, state.setDialogOpen, row)}
          onToggle={state.setConfirming}
          rows={rows}
        />
      </SurfacePanel>
      {pagination}
      {dialogs}
    </div>
  );
}
