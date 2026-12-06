import { Badge, Icon, SectionHeader } from "@noldg/ui";
import type { TeacherApplication } from "@noldg/api/contracts/admin";
import { useTranslation } from "react-i18next";
import { formatCairoDateTime } from "../../../shared/time/time";

interface TeacherApplicationTimelineProps {
  application?: TeacherApplication | undefined;
  rejected: boolean;
}

function ApplicationHistoryItems({
  events,
  locale,
}: {
  events: NonNullable<TeacherApplication["statusHistory"]>;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("auth");
  return (
    <>
      {events.map((event, index) => {
        const isCurrentPending = index === events.length - 1 && event.status === "pending";
        const iconName = event.status === "approved" ? "check" : "clock";
        const iconColor = event.status === "rejected" ? "danger" : "primary";
        const dateLabel = formatCairoDateTime(event.occurredAt, locale);
        return (
          <li
            className="flex items-start gap-3 py-3.5"
            key={`${event.status}-${event.occurredAt}-${index}`}
          >
            <Icon className="mt-0.5 shrink-0" color={iconColor} name={iconName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                {t(`pending.history.${event.status}`)}
              </p>
              <p className="text-xs text-foreground-muted">
                {dateLabel}
                {event.reason ? `: ${event.reason}` : ""}
              </p>
            </div>
            {isCurrentPending ? (
              <Badge size="sm" tone="warning">
                {t("pending.nowTag")}
              </Badge>
            ) : null}
          </li>
        );
      })}
    </>
  );
}

function DefaultTimelineSteps({
  submittedAt,
  rejected,
}: {
  submittedAt: string;
  rejected: boolean;
}) {
  const { t } = useTranslation("auth");
  const decisionKey = rejected ? "pending.rejected" : "pending.decisionPending";
  return (
    <>
      <li className="flex items-center gap-3 py-3.5">
        <Icon color="primary" name="check" size="sm" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{t("pending.submitted")}</p>
          {submittedAt ? <p className="text-xs text-foreground-muted">{submittedAt}</p> : null}
        </div>
      </li>
      <li className="flex items-center gap-3 py-3.5">
        <Icon color="primary" name="clock" size="sm" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{t("pending.underReview")}</p>
        </div>
        {!rejected ? (
          <Badge size="sm" tone="warning">
            {t("pending.nowTag")}
          </Badge>
        ) : null}
      </li>
      <li className="flex items-center gap-3 py-3.5">
        <Icon color={rejected ? "danger" : "muted"} name="lock" size="sm" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{t(decisionKey)}</p>
        </div>
      </li>
    </>
  );
}

/** Renders editorial hairline milestones for a teacher application matching the design reference. */
export function TeacherApplicationTimeline({
  application,
  rejected,
}: TeacherApplicationTimelineProps) {
  const { t, i18n } = useTranslation("auth");
  const locale: "ar-EG" | "en-EG" = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const submittedAt = application ? formatCairoDateTime(application.submittedAt, locale) : "";
  const events = application?.statusHistory ?? [];

  return (
    <section className="space-y-1">
      <SectionHeader title={t("pending.timelineTitle")} />
      <ol className="divide-y divide-border">
        {events.length > 0 ? (
          <ApplicationHistoryItems events={events} locale={locale} />
        ) : (
          <DefaultTimelineSteps rejected={rejected} submittedAt={submittedAt} />
        )}
      </ol>
    </section>
  );
}
