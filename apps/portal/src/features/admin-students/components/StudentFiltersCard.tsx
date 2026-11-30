import { useTranslation } from "react-i18next";
import { Button, Card, CardBody, SearchField, Select, type SelectOption } from "@noldg/ui";

export interface StudentFiltersCardProps {
  q: string;
  trackId: string;
  status: string;
  trackOptions: readonly SelectOption[];
  hasFilters: boolean;
  onUpdate: (updates: Record<string, string | null>) => void;
}

/** Renders search, track filter, and status filter controls for `/admin/students`. */
export function StudentFiltersCard({
  q,
  trackId,
  status,
  trackOptions,
  hasFilters,
  onUpdate,
}: StudentFiltersCardProps) {
  const { t } = useTranslation("adminStudents");
  const allTracks: SelectOption[] = [
    { value: "all", label: t("students.allTracks") },
    ...trackOptions,
  ];
  const statusOptions: SelectOption[] = [
    { value: "all", label: t("students.allStatuses") },
    { value: "active", label: t("students.statuses.active") },
    { value: "suspended", label: t("students.statuses.suspended") },
  ];

  return (
    <Card>
      <CardBody>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col justify-end">
            <SearchField
              label={t("students.searchLabel")}
              onChange={(event) => onUpdate({ q: event.target.value || null, page: null })}
              placeholder={t("students.searchPlaceholder")}
              value={q}
            />
          </div>
          <Select
            id="admin-students-track"
            label={t("students.trackLabel")}
            onValueChange={(value) =>
              onUpdate({ trackId: value === "all" ? null : value, page: null })
            }
            options={allTracks}
            placeholder={t("students.allTracks")}
            value={trackId || "all"}
          />
          <Select
            id="admin-students-status"
            label={t("students.statusLabel")}
            onValueChange={(value) =>
              onUpdate({ status: value === "all" ? null : value, page: null })
            }
            options={statusOptions}
            placeholder={t("students.allStatuses")}
            value={status || "all"}
          />
          {hasFilters ? (
            <div className="flex items-end">
              <Button
                onClick={() => onUpdate({ q: null, trackId: null, status: null, page: null })}
                variant="ghost"
              >
                {t("students.resetFilters")}
              </Button>
            </div>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}
