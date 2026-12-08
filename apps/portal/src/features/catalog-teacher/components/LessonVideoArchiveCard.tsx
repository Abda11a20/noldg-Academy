import { useTranslation } from "react-i18next";
import { Badge, Button, Icon, Text } from "@noldg/ui";
import type { CatalogLesson } from "@noldg/api/contracts/catalog";
import { formatFileSize } from "../../../shared/i18n/formatting";

export interface LessonArchiveActionState {
  restoring: boolean;
  downloading: boolean;
  onRestore: () => void;
  onDownload: () => void;
}

interface LessonVideoArchiveCardProps {
  lesson: CatalogLesson;
  actions: LessonArchiveActionState;
}

/** Shows cold-archive status for expired lesson videos with 1-click restore to Bunny Stream and signed MP4 download. */
export function LessonVideoArchiveCard({ lesson, actions }: LessonVideoArchiveCardProps) {
  const { t } = useTranslation("catalog");
  const archive = lesson.videoArchive;
  if (!archive) return null;

  const isRestoring = archive.status === "restoring" || actions.restoring;
  const canRestore =
    !isRestoring && (lesson.videoState === "archived" || lesson.videoState === "failed");

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface-subtle p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge size="sm" tone={isRestoring ? "warning" : "neutral"}>
            {t(isRestoring ? "videoArchiveRestoring" : "videoArchived")}
          </Badge>
          {archive.sizeBytes ? (
            <Text size="sm" tone="muted">
              {formatFileSize(archive.sizeBytes)}
            </Text>
          ) : null}
        </div>
        <Text className="font-medium" size="sm">
          {t("videoArchiveTitle")}
        </Text>
      </div>
      <Text size="sm" tone="muted">
        {t("videoArchiveDescription")}
      </Text>
      <div className="flex flex-wrap gap-2">
        {canRestore ? (
          <Button
            disabled={isRestoring}
            loading={actions.restoring}
            onClick={actions.onRestore}
            size="sm"
            type="button"
          >
            <Icon name="rotateCcw" size="sm" />
            <span>{t("restoreArchiveVideo")}</span>
          </Button>
        ) : null}
        <Button
          disabled={actions.downloading}
          loading={actions.downloading}
          onClick={actions.onDownload}
          size="sm"
          type="button"
          variant="secondary"
        >
          <Icon name="download" size="sm" />
          <span>{t("downloadArchiveVideo")}</span>
        </Button>
      </div>
    </div>
  );
}
