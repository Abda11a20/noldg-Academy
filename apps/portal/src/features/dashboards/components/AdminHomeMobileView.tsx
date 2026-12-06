import { useTranslation } from "react-i18next";
import {
  Badge,
  EditorialHighlight,
  EditorialNote,
  EditorialRow,
  Heading,
  Icon,
  Link,
  MetricStrip,
  SectionHeader,
  Text,
} from "@noldg/ui";
import type { TeacherApplication } from "@noldg/api/contracts/admin";
import type { AdminDashboard } from "@noldg/api/contracts/dashboards";
import type { FinanceSummary, FinanceTeacherBreakdown } from "@noldg/api/contracts/finance";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import {
  getAdminFinanceTeacherPath,
  getAdminOrderPath,
  getAdminTeacherApplicationPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatDurationFromSeconds } from "../../../shared/time/time";

function SuperAdminMobileFinanceSection({
  summary,
  rows,
}: {
  summary: FinanceSummary | undefined;
  rows: readonly FinanceTeacherBreakdown["rows"][number][];
}) {
  const { t } = useTranslation("dashboards");
  if (!summary) return null;

  return (
    <div className="space-y-5">
      <div className="border-y border-border py-4">
        <div className="text-xs font-medium text-foreground-muted">
          {t("admin.mobile.grossSalesLabel")}
        </div>
        <div className="mt-1 font-display text-3xl font-bold tabular-nums text-foreground">
          {formatMoney(summary.grossSales)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3">
          <div className="min-w-0">
            <div className="text-xs text-foreground-muted">
              {t("admin.mobile.platformFeeLabel")}
            </div>
            <div className="mt-0.5 truncate font-display text-base font-bold tabular-nums text-foreground">
              {formatMoney(summary.platformFee)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-foreground-muted">
              {t("admin.mobile.teachersShareLabel")}
            </div>
            <div className="mt-0.5 truncate font-display text-base font-bold tabular-nums text-foreground">
              {formatMoney(summary.teachersShare)}
            </div>
          </div>
        </div>
      </div>

      {rows.length > 0 ? (
        <section>
          <SectionHeader
            action={
              <Link
                className="border-b border-border-strong pb-0.5 text-xs text-foreground no-underline"
                to={ROUTE_PATHS.adminFinance}
              >
                {t("common.viewAll")}
              </Link>
            }
            level={3}
            title={t("admin.desktop.salesByTeacherTitle")}
          />
          {rows.slice(0, 4).map((row) => (
            <EditorialRow
              key={row.id}
              subtitle={t("admin.desktop.studentsCount", { count: row.studentsCount })}
              title={row.name}
              to={getAdminFinanceTeacherPath(row.id)}
              trailing={
                <span className="font-display text-sm font-bold tabular-nums text-foreground">
                  {formatMoney(row.amount)}
                </span>
              }
            />
          ))}
        </section>
      ) : null}

      <EditorialNote title={t("admin.mobile.financeNoteTitle")}>
        <div className="space-y-2">
          <p>{t("admin.mobile.financeNoteBody")}</p>
          <Link
            className="inline-block border-b border-border-strong pb-0.5 text-xs font-semibold text-foreground no-underline"
            to={ROUTE_PATHS.adminFinance}
          >
            {t("admin.desktop.financeAction")}
          </Link>
        </div>
      </EditorialNote>
    </div>
  );
}

function MobileOrdersAndApplicationsSection({
  orders,
  applications,
}: {
  orders: readonly OrderSummary[];
  applications: readonly TeacherApplication[];
}) {
  const { t } = useTranslation("dashboards");
  return (
    <>
      <section>
        <SectionHeader
          action={
            <Link
              className="border-b border-border-strong pb-0.5 text-xs text-foreground no-underline"
              to={`${ROUTE_PATHS.adminOrders}?status=awaiting_payment`}
            >
              {t("common.viewAll")}
            </Link>
          }
          level={3}
          title={t("admin.mobile.oldestOrdersTitle")}
        />
        {orders.length === 0 ? (
          <div className="py-3">
            <Text size="sm" tone="muted">
              {t("admin.desktop.ordersEmpty")}
            </Text>
          </div>
        ) : (
          orders.slice(0, 4).map((order) => (
            <EditorialRow
              key={order.id}
              subtitle={`${order.product.name} · ${formatMoney(order.priceSnapshot.amount)}`}
              title={
                order.student ? `${order.orderNumber} · ${order.student.name}` : order.orderNumber
              }
              to={getAdminOrderPath(order.id)}
              trailing={
                <Badge size="sm" tone="warning">
                  {t("admin.mobile.awaitingBadge")}
                </Badge>
              }
            />
          ))
        )}
      </section>

      <section>
        <SectionHeader
          action={
            <Link
              className="border-b border-border-strong pb-0.5 text-xs text-foreground no-underline"
              to={`${ROUTE_PATHS.adminTeachers}?tab=applications`}
            >
              {t("common.viewAll")}
            </Link>
          }
          level={3}
          title={t("admin.mobile.teacherRequestsTitle")}
        />
        {applications.length === 0 ? (
          <div className="py-3">
            <Text size="sm" tone="muted">
              {t("admin.desktop.applicationsEmpty")}
            </Text>
          </div>
        ) : (
          applications.slice(0, 4).map((app) => (
            <EditorialRow
              key={app.id}
              leading={
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
                >
                  {(app.name.replace(/^(?:أ|د|م)\.\s*/u, "").trim() || app.name).slice(0, 1)}
                </span>
              }
              subtitle={app.phone}
              title={app.name}
              to={getAdminTeacherApplicationPath(app.id)}
              trailing={
                <Badge size="sm" tone="primary">
                  {t("admin.mobile.newBadge")}
                </Badge>
              }
            />
          ))
        )}
      </section>
    </>
  );
}

/** Mobile & APK Admin (`admin_1.html`) and Super Admin (`superadmin_1.html`) home view. */
export function AdminHomeMobileView({
  data,
  isSuperAdmin,
  dateLabel,
  locale,
  pendingApplications,
  awaitingOrders,
  financeSummary,
  salesByTeacher,
}: {
  data: AdminDashboard;
  isSuperAdmin: boolean;
  dateLabel: string;
  locale: "ar-EG" | "en-EG";
  pendingApplications: readonly TeacherApplication[];
  awaitingOrders: readonly OrderSummary[];
  financeSummary: FinanceSummary | undefined;
  salesByTeacher: readonly FinanceTeacherBreakdown["rows"][number][];
}) {
  const { t } = useTranslation("dashboards");
  const { counters, today, averageReviewSeconds } = data;

  return (
    <div className="space-y-5 pb-4">
      <header className="space-y-1">
        <p className="text-xs text-foreground-muted">{dateLabel}</p>
        <Heading className="text-3xl leading-snug" level={1} size="xl">
          {t("admin.title")}
        </Heading>
        <p className="font-display text-2xl font-bold leading-snug text-foreground">
          <EditorialHighlight>
            {isSuperAdmin ? t("admin.mobile.superAdminHero") : t("admin.heroHighlight")}
          </EditorialHighlight>
        </p>
      </header>

      {counters ? (
        <MetricStrip
          items={[
            {
              id: "orders",
              value: formatNumber(counters.ordersAwaiting),
              label: t("admin.mobile.ordersShort"),
            },
            {
              id: "teachers",
              value: formatNumber(counters.teacherApplicationsPending),
              label: t("admin.mobile.teachersShort"),
            },
            {
              id: "devices",
              value: formatNumber(counters.deviceRequestsPending),
              label: t("admin.mobile.devicesShort"),
            },
          ]}
        />
      ) : null}

      {isSuperAdmin ? (
        <SuperAdminMobileFinanceSection rows={salesByTeacher} summary={financeSummary} />
      ) : null}

      <MobileOrdersAndApplicationsSection
        applications={pendingApplications}
        orders={awaitingOrders}
      />

      {today ? (
        <section>
          <SectionHeader level={3} title={t("admin.today.title")} />
          <EditorialRow
            leading={<Icon color="muted" name="users" size="sm" />}
            title={t("admin.today.registrations")}
            trailing={
              <span className="font-display text-sm font-bold tabular-nums text-foreground">
                {formatNumber(today.registrations)}
              </span>
            }
          />
          <EditorialRow
            leading={<Icon color="muted" name="check" size="sm" />}
            title={t("admin.today.ordersApproved")}
            trailing={
              <span className="font-display text-sm font-bold tabular-nums text-foreground">
                {formatNumber(today.ordersApproved)}
              </span>
            }
          />
          {averageReviewSeconds !== undefined ? (
            <EditorialRow
              leading={<Icon color="muted" name="clock" size="sm" />}
              title={t("admin.today.averageReview")}
              trailing={
                <span className="font-display text-sm font-bold tabular-nums text-foreground">
                  {averageReviewSeconds !== null
                    ? formatDurationFromSeconds(averageReviewSeconds, locale)
                    : t("common.notAvailableShort")}
                </span>
              }
            />
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
