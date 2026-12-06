import { useTranslation } from "react-i18next";
import { Button, DateRangeFields, Select, Stack, SurfacePanel, TextField } from "@noldg/ui";
import { formatAuditAction, formatAuditEntityType } from "../audit-labels";

export interface AuditFiltersState {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  from: string;
  to: string;
}

const AUDIT_ACTIONS = [
  "settings_updated",
  "order_reviewed",
  "manual_order_created",
  "teacher_application_reviewed",
  "admin_created",
  "user_status_changed",
  "device_change_approved",
  "device_change_rejected",
  "student_device_revoked",
] as const;

const AUDIT_ENTITY_TYPES = [
  "platform_settings",
  "order",
  "teacher_application",
  "user",
  "device_change_request",
  "device",
  "study_track",
  "subject",
] as const;

/** Renders URL-backed filter inputs for the append-only audit log. */
export function AuditFiltersBar({
  filters,
  invalidRange,
  onPatch,
  onReset,
}: {
  filters: AuditFiltersState;
  invalidRange: boolean;
  onPatch: (updates: Record<string, string | undefined>) => void;
  onReset: () => void;
}) {
  const { t, i18n } = useTranslation("auditLog");
  return (
    <SurfacePanel>
      <Stack spacing="md">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            id="audit-action-filter"
            label={t("filters.action")}
            onValueChange={(value) =>
              onPatch({ action: value === "__all__" ? undefined : value, page: "1" })
            }
            options={[
              { value: "__all__", label: t("filters.allActions") },
              ...AUDIT_ACTIONS.map((action) => ({
                value: action,
                label: formatAuditAction(i18n, action),
              })),
            ]}
            placeholder={t("filters.allActions")}
            value={filters.action || "__all__"}
          />
          <Select
            id="audit-entity-type-filter"
            label={t("filters.entityType")}
            onValueChange={(value) =>
              onPatch({ entityType: value === "__all__" ? undefined : value, page: "1" })
            }
            options={[
              { value: "__all__", label: t("filters.allEntities") },
              ...AUDIT_ENTITY_TYPES.map((entity) => ({
                value: entity,
                label: formatAuditEntityType(i18n, entity),
              })),
            ]}
            placeholder={t("filters.allEntities")}
            value={filters.entityType || "__all__"}
          />
          <TextField
            id="audit-actor-filter"
            label={t("filters.actorId")}
            onChange={(event) => onPatch({ actorId: event.target.value || undefined, page: "1" })}
            value={filters.actorId}
          />
          <TextField
            id="audit-entity-id-filter"
            label={t("filters.entityId")}
            onChange={(event) => onPatch({ entityId: event.target.value || undefined, page: "1" })}
            value={filters.entityId}
          />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full max-w-xl">
            <DateRangeFields
              fromLabel={t("filters.from")}
              fromValue={filters.from}
              idPrefix="audit-date"
              onFromChange={(from) => onPatch({ from: from || undefined, page: "1" })}
              onToChange={(to) => onPatch({ to: to || undefined, page: "1" })}
              toLabel={t("filters.to")}
              toValue={filters.to}
              {...(invalidRange ? { error: t("filters.invalidRange") } : {})}
            />
          </div>
          <Button onClick={onReset} size="sm" variant="secondary">
            {t("filters.reset")}
          </Button>
        </div>
      </Stack>
    </SurfacePanel>
  );
}
