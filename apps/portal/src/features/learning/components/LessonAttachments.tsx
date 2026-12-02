import { useTranslation } from "react-i18next";
import { Button, EmptyState, Icon, SectionHeader, Text } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { capabilities } from "@noldg/api/config/capabilities";
import type { useAttachmentDownload } from "../hooks/useAttachmentDownload";

type AttachmentDownload = ReturnType<typeof useAttachmentDownload>;

/** Renders editorial hairline attachment rows and capability state. */
export function LessonAttachments({
  lesson,
  download,
}: {
  lesson: StudentLesson;
  download: AttachmentDownload;
}) {
  const { t } = useTranslation("learning");
  return (
    <section className="space-y-2">
      <SectionHeader title={t("lesson.attachments")} />
      {lesson.attachments.length > 0 ? (
        <div className="divide-y divide-border">
          {lesson.attachments.map((attachment) => (
            <div className="flex items-center justify-between gap-3 py-3" key={attachment.id}>
              <div className="flex min-w-0 items-center gap-3">
                <Icon color="muted" name="file" size="sm" />
                <Button
                  className="h-auto justify-start border-0 px-0 py-0 text-start font-medium hover:bg-transparent hover:text-link"
                  disabled={download.isPending || !capabilities.attachmentDownload}
                  onClick={() => download.mutate(attachment.id)}
                  variant="ghost"
                >
                  {attachment.name}
                </Button>
              </div>
              <Icon color="muted" name="download" size="sm" />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          description={t("lesson.noAttachmentsDescription")}
          icon="file"
          title={t("lesson.noAttachments")}
        />
      )}
      {download.isError ? (
        <Text role="alert" tone="danger">
          {t("lesson.attachmentDownloadError")}
        </Text>
      ) : null}
      {!capabilities.attachmentDownload ? (
        <Text size="sm" tone="muted">
          {t("lesson.attachmentsUnavailable")}
        </Text>
      ) : null}
    </section>
  );
}
