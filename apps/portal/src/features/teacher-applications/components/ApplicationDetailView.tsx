import { ADMIN_REASON_MIN_LENGTH } from "@noldg/api/constants/admin";
import type { TeacherApplication } from "@noldg/api/contracts/admin";
import {
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  Chip,
  ConfirmDialog,
  Container,
  EditorialHighlight,
  EditorialNote,
  Heading,
  SectionHeader,
  StickyBottomBar,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import { useTranslation } from "react-i18next";
import { formatCairoDateTime } from "../../../shared/time/time";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { APPLICATION_STATUS_LABEL_KEYS } from "../translation-keys";

interface ApplicationDetailViewProps {
  record: TeacherApplication;
  decision: "approved" | "rejected" | null;
  onDecision: (decision: "approved" | "rejected" | null) => void;
  onSaveDecision: (reason?: string) => void;
}

function statusTone(status: TeacherApplication["status"]): "warning" | "success" | "danger" {
  if (status === "approved") return "success";
  if (status === "rejected") return "danger";
  return "warning";
}

function ApplicationTimelineList({ record }: { record: TeacherApplication }) {
  const { t, i18n } = useTranslation("admin");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  return (
    <ol className="space-y-3 text-sm text-foreground">
      <li className="border-b border-border pb-3">
        {t("teachers.detail.timelineEntry", {
          label: t("teachers.statuses.submitted"),
          date: formatCairoDateTime(record.submittedAt, locale),
        })}
      </li>
      <li className="border-b border-border pb-3">{t("teachers.statuses.review")}</li>
      <li>
        {t("teachers.detail.timelineEntry", {
          label: t("teachers.statuses.decision"),
          date: record.reviewedAt
            ? formatCairoDateTime(record.reviewedAt, locale)
            : t(APPLICATION_STATUS_LABEL_KEYS[record.status]),
        })}
      </li>
      {record.status === "rejected" ? (
        <li className="pt-2">
          <EditorialNote title={t("teachers.fields.reason")}>
            {record.rejectionReason ?? t("teachers.detail.noReason")}
          </EditorialNote>
        </li>
      ) : null}
    </ol>
  );
}

function buildTeacherInitials(name: string): string {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim();
  const initials = cleaned
    .split(" ")
    .slice(0, 2)
    .map((part) => part.at(0))
    .join("");
  return initials || name.slice(0, 1);
}

function ApplicationProfileBlock({ record }: { record: TeacherApplication }) {
  const { t } = useTranslation("admin");
  const offeringChips = record.offerings.map((offering) => (
    <Chip key={`${offering.trackId}-${offering.subjectId}`}>
      {t("teachers.detail.offering", {
        track: offering.track?.name ?? offering.trackId,
        subject: offering.subject?.name ?? offering.subjectId,
      })}
    </Chip>
  ));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar
          initials={buildTeacherInitials(record.name)}
          label={record.name}
          {...(record.imageUrl ? { remoteSrc: record.imageUrl } : {})}
          size="lg"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Heading level={2} size="md">
              {record.name}
            </Heading>
            <Badge size="sm" tone={statusTone(record.status)}>
              {t(APPLICATION_STATUS_LABEL_KEYS[record.status])}
            </Badge>
          </div>
          <Text className="font-latin" size="sm" tone="muted">
            {record.phone}
          </Text>
        </div>
      </div>

      <div className="space-y-5">
        <div className="space-y-1.5">
          <SectionHeader level={3} title={t("teachers.fields.bio")} />
          <p className="text-sm leading-relaxed text-foreground">{record.bio}</p>
        </div>
        <div className="space-y-2.5">
          <SectionHeader level={3} title={t("teachers.fields.offerings")} />
          <div className="flex flex-wrap gap-2">{offeringChips}</div>
        </div>
      </div>
    </div>
  );
}

function DesktopApplicationHeader({
  recordName,
  isPending,
  onDecision,
}: {
  recordName: string;
  isPending: boolean;
  onDecision: (decision: "approved" | "rejected") => void;
}) {
  const { t } = useTranslation("admin");
  return (
    <>
      <Breadcrumbs
        items={[
          { label: t("teachers.title"), to: ROUTE_PATHS.adminTeachers },
          { label: recordName },
        ]}
        label={t("list.pageLabel")}
      />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{t("teachers.detail.title")}</EditorialHighlight>
        </Heading>
        <div className="flex gap-2.5">
          <Button disabled={!isPending} onClick={() => onDecision("approved")} variant="primary">
            {t("teachers.actions.approve")}
          </Button>
          <Button disabled={!isPending} onClick={() => onDecision("rejected")} variant="danger">
            {t("teachers.actions.reject")}
          </Button>
        </div>
      </header>
    </>
  );
}

/** Renders separated Desktop SurfacePanel and Mobile (`admin_2.html`) teacher application review view. */
export function ApplicationDetailView({
  record,
  decision,
  onDecision,
  onSaveDecision,
}: ApplicationDetailViewProps) {
  const { t } = useTranslation("admin");
  const isMobile = useLayoutMode() === "mobile";
  const isPending = record.status === "pending";
  const rejectReason = {
    id: "review-reason",
    label: t("teachers.fields.reason"),
    hint: t("teachers.detail.reasonHint", { count: ADMIN_REASON_MIN_LENGTH }),
    minimumLength: ADMIN_REASON_MIN_LENGTH,
  };

  return (
    <Container size="lg">
      <div className={isMobile && isPending ? "space-y-5 pb-24" : "space-y-6"}>
        {!isMobile ? (
          <DesktopApplicationHeader
            isPending={isPending}
            onDecision={onDecision}
            recordName={record.name}
          />
        ) : null}

        {isMobile ? (
          <div className="space-y-6">
            <ApplicationProfileBlock record={record} />
            <section className="space-y-3">
              <Heading level={2} size="md">
                {t("teachers.detail.timelineTitle")}
              </Heading>
              <ApplicationTimelineList record={record} />
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
            <SurfacePanel>
              <ApplicationProfileBlock record={record} />
            </SurfacePanel>
            <SurfacePanel className="h-fit space-y-4">
              <Heading level={2} size="md">
                {t("teachers.detail.timelineTitle")}
              </Heading>
              <ApplicationTimelineList record={record} />
            </SurfacePanel>
          </div>
        )}

        {isMobile && isPending ? (
          <StickyBottomBar>
            <div className="flex items-center gap-2.5">
              <Button className="flex-1" onClick={() => onDecision("approved")} size="lg">
                {t("teachers.actions.approve")}
              </Button>
              <Button onClick={() => onDecision("rejected")} size="lg" variant="danger">
                {t("teachers.actions.reject")}
              </Button>
            </div>
          </StickyBottomBar>
        ) : null}

        <ConfirmDialog
          cancelLabel={t("academic.actions.cancel")}
          closeLabel={t("common.close")}
          confirmLabel={t("teachers.actions.save")}
          onConfirm={onSaveDecision}
          onOpenChange={(open) => {
            if (!open) onDecision(null);
          }}
          open={decision !== null}
          {...(decision === "rejected" ? { reason: rejectReason } : {})}
          title={t(
            decision === "rejected"
              ? "teachers.detail.rejectTitle"
              : "teachers.detail.approveTitle",
          )}
        />
      </div>
    </Container>
  );
}
