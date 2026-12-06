import { createElement, useMemo, useState } from "react";
import type { UserSummary } from "@noldg/api/contracts/admin";
import { Badge, type DataColumn, type ErrorStateProps } from "@noldg/ui";
import { AppError } from "@noldg/api/errors";
import { useTranslation } from "react-i18next";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { useTeacherAccountList, useUpdateTeacherStatus } from "./useTeacherAdministration";

function renderTeacherNameCell(name: string) {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim() || name;
  return createElement(
    "div",
    { className: "flex items-center gap-3" },
    createElement(
      "span",
      {
        "aria-hidden": "true",
        className:
          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground",
      },
      cleaned.slice(0, 1),
    ),
    createElement("span", { className: "font-semibold text-foreground" }, name),
  );
}

function accountListError(
  error: unknown,
  forbiddenTitle: string,
  forbiddenBody: string,
  unavailableTitle: string,
  unavailableBody: string,
  retryLabel: string,
  retry: () => void,
): ErrorStateProps | undefined {
  if (!error) return undefined;
  const forbidden = error instanceof AppError && error.status === 403;
  return {
    title: forbidden ? forbiddenTitle : unavailableTitle,
    description: forbidden ? forbiddenBody : unavailableBody,
    retryLabel,
    onRetry: retry,
  };
}

/** Owns the teacher account list and status mutation state.
 * @param status Account view to query.
 * @returns View data, selection, query and localized labels.
 */
export function useTeacherAccountsPanel(status: "active" | "suspended") {
  const { t } = useTranslation("admin");
  const listState = useListUrlState();
  const list = useTeacherAccountList(listState.state, status);
  const updateStatus = useUpdateTeacherStatus();
  const [selected, setSelected] = useState<UserSummary>();
  const columns = useMemo<readonly DataColumn<UserSummary>[]>(
    () => [
      {
        id: "name",
        header: t("teachers.fields.name"),
        render: (row) => renderTeacherNameCell(row.name),
      },
      {
        id: "phone",
        header: t("teachers.fields.phone"),
        render: (row) => createElement("span", { className: "font-latin" }, row.phone),
      },
      {
        id: "status",
        header: t("teachers.fields.status"),
        render: (row) =>
          createElement(Badge, {
            size: "sm",
            tone: row.status === "active" ? "success" : "danger",
            children: t(
              row.status === "active" ? "teachers.statuses.active" : "teachers.statuses.suspended",
            ),
          }),
      },
    ],
    [t],
  );
  const nextStatus: "active" | "suspended" = status === "active" ? "suspended" : "active";
  const error = accountListError(
    list.error,
    t("teachers.states.forbiddenTitle"),
    t("teachers.states.forbiddenBody"),
    t("teachers.states.unavailableTitle"),
    t("teachers.states.unavailableBody"),
    t("teachers.actions.retry"),
    () => void list.refetch(),
  );
  const confirmStatus = (reason: string) => {
    if (!selected) return;
    updateStatus.mutate(
      { id: selected.id, status: nextStatus, reason },
      { onSuccess: () => setSelected(undefined) },
    );
  };
  return {
    t,
    listState,
    list,
    updateStatus,
    selected,
    setSelected,
    columns,
    nextStatus,
    error,
    confirmStatus,
  };
}
