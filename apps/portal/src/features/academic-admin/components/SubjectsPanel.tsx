import {
  Badge,
  Button,
  DataTable,
  EditorialRow,
  ErrorState,
  SearchField,
  Skeleton,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { SubjectFormDialog } from "./SubjectFormDialog";
import { SubjectRowActions } from "./SubjectRowActions";
import { SubjectConfirmationDialog } from "./SubjectConfirmationDialog";
import { useSubjectsPanel } from "../hooks/useSubjectsPanel";
import type { AcademicSubject } from "@noldg/api/contracts/admin";

function openSubjectDialog(
  setEditing: (subject: AcademicSubject | undefined) => void,
  setOpen: (open: boolean) => void,
  subject?: AcademicSubject,
) {
  setEditing(subject);
  setOpen(true);
}

function closeSubjectDialog(open: boolean, close: () => void) {
  if (!open) close();
}

function buildSubjectRowActions(canMutate: boolean, state: ReturnType<typeof useSubjectsPanel>) {
  if (!canMutate) return {};
  return {
    rowActions: (row: AcademicSubject) => (
      <SubjectRowActions
        disableLabel={state.t("academic.actions.disable")}
        editLabel={state.t("academic.actions.edit")}
        enableLabel={state.t("academic.actions.enable")}
        onEdit={() => openSubjectDialog(state.setEditing, state.setDialogOpen, row)}
        onToggle={() => state.setConfirming(row)}
        subject={row}
      />
    ),
  };
}

function canMutateAcademic(role?: string): boolean {
  return capabilities.adminAcademicAdminWrites || role === "super_admin";
}

function SubjectDialogs({ state }: { state: ReturnType<typeof useSubjectsPanel> }) {
  const { t } = state;
  const pending =
    state.mutations.createSubjectMutation.isPending ||
    state.mutations.updateSubjectMutation.isPending;
  return (
    <>
      <SubjectFormDialog
        key={state.editing?.id ?? "new-subject"}
        onOpenChange={state.setDialogOpen}
        onSave={state.save}
        open={state.dialogOpen}
        pending={pending}
        {...(state.editing ? { subject: state.editing } : {})}
      />
      <SubjectConfirmationDialog
        cancelLabel={t("academic.actions.cancel")}
        closeLabel={t("common.close")}
        confirmLabel={t("academic.actions.save")}
        disableLabel={t("academic.actions.disable")}
        enableLabel={t("academic.actions.enable")}
        onConfirm={state.confirmChange}
        onOpenChange={(open) => closeSubjectDialog(open, () => state.setConfirming(undefined))}
        subject={state.confirming}
      />
    </>
  );
}

function MobileSubjectsList({
  rows,
  canMutate,
  loading,
  error,
  state,
}: {
  rows: readonly AcademicSubject[];
  canMutate: boolean;
  loading: boolean;
  error: React.ReactNode;
  state: ReturnType<typeof useSubjectsPanel>;
}) {
  const { t } = state;
  if (loading) return <Skeleton className="h-32" />;
  if (error) return <>{error}</>;
  if (rows.length === 0) {
    return (
      <div className="py-6">
        <Text size="sm" tone="muted">
          {t("academic.states.empty")}
        </Text>
      </div>
    );
  }
  return (
    <div>
      {rows.map((subject) => (
        <EditorialRow
          key={subject.id}
          title={subject.name}
          trailing={
            <div className="flex items-center gap-2">
              <Badge size="sm" tone={subject.active ? "success" : "neutral"}>
                {subject.active ? t("common.enabled") : t("common.disabled")}
              </Badge>
              {canMutate ? (
                <Button
                  onClick={() => openSubjectDialog(state.setEditing, state.setDialogOpen, subject)}
                  size="sm"
                  variant="secondary"
                >
                  {t("academic.actions.edit")}
                </Button>
              ) : null}
            </div>
          }
        />
      ))}
    </div>
  );
}

/** Renders separated Desktop SurfacePanel and Mobile hairline subjects list with dialogs. */
export function SubjectsPanel() {
  const { user } = useAuthSnapshot();
  const isMobile = useLayoutMode() === "mobile";
  const canMutate = canMutateAcademic(user?.role);
  const state = useSubjectsPanel();
  const { t, list, subjects } = state;
  const error = state.error ? <ErrorState {...state.error} /> : undefined;
  const openCreate = () => openSubjectDialog(state.setEditing, state.setDialogOpen);
  const rows = subjects.data?.items ?? [];

  return (
    <div className="space-y-4">
      {isMobile ? (
        <>
          <div className="flex items-end gap-2.5">
            <div className="flex-1">
              <SearchField
                defaultValue={list.state.search}
                key={list.searchKey}
                label={t("academic.filters.search")}
                onChange={(event) => list.setSearch(event.currentTarget.value)}
                placeholder={t("academic.filters.search")}
                variant="underline"
              />
            </div>
            {canMutate ? (
              <Button onClick={openCreate} size="sm">
                {t("academic.actions.createSubject")}
              </Button>
            ) : null}
          </div>
          <MobileSubjectsList
            canMutate={canMutate}
            error={error}
            loading={subjects.isLoading}
            rows={rows}
            state={state}
          />
        </>
      ) : (
        <>
          <SurfacePanel>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-64 flex-1">
                <SearchField
                  defaultValue={list.state.search}
                  key={list.searchKey}
                  label={t("academic.filters.search")}
                  onChange={(event) => list.setSearch(event.currentTarget.value)}
                  placeholder={t("academic.filters.search")}
                />
              </div>
              {canMutate ? (
                <Button onClick={openCreate}>{t("academic.actions.createSubject")}</Button>
              ) : null}
            </div>
          </SurfacePanel>
          <SurfacePanel className="overflow-hidden" padded={false}>
            <DataTable
              actionColumnLabel={t("academic.actions.edit")}
              columns={state.columns}
              emptyContent={
                <p className="p-6 text-foreground-muted">{t("academic.states.empty")}</p>
              }
              {...(error ? { errorContent: error } : {})}
              getRowKey={(row) => row.id}
              label={t("academic.tabs.subjects")}
              loading={subjects.isLoading}
              loadingContent={<Skeleton className="h-32" />}
              rows={rows}
              {...buildSubjectRowActions(canMutate, state)}
            />
          </SurfacePanel>
        </>
      )}
      <SubjectDialogs state={state} />
    </div>
  );
}
