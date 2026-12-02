import type { ReactNode } from "react";
import { Button } from "../button/Button";
import { Table } from "./Table";

export interface DataColumn<Row> {
  id: string;
  header: string;
  render: (row: Row) => ReactNode;
  sort?: "ascending" | "descending" | "none";
}
export interface DataTableProps<Row> {
  label: string;
  columns: readonly DataColumn<Row>[];
  rows: readonly Row[];
  getRowKey: (row: Row) => string;
  loading?: boolean;
  loadingContent: ReactNode;
  emptyContent: ReactNode;
  errorContent?: ReactNode;
  onSort?: (columnId: string) => void;
  sortLabel?: (columnLabel: string) => string;
  rowActions?: (row: Row) => ReactNode;
  actionColumnLabel?: string;
}

/** Displays editorial hairline desktop tables and touch-friendly stacked hairline rows on mobile. */
export function DataTable<Row>({
  label,
  columns,
  rows,
  getRowKey,
  loading = false,
  loadingContent,
  emptyContent,
  errorContent,
  onSort,
  sortLabel,
  rowActions,
  actionColumnLabel,
}: DataTableProps<Row>) {
  if (errorContent) return <>{errorContent}</>;
  if (loading) return <>{loadingContent}</>;
  if (rows.length === 0) return <>{emptyContent}</>;
  return (
    <>
      <div className="hidden lg:block">
        <Table label={label}>
          <thead className="border-y border-border-strong text-start">
            <tr>
              {columns.map((column) => (
                <th
                  aria-sort={column.sort ?? "none"}
                  className="px-3 py-3 text-start text-xs font-semibold uppercase tracking-wide text-foreground-muted"
                  key={column.id}
                  scope="col"
                >
                  {onSort && sortLabel ? (
                    <Button
                      aria-label={sortLabel(column.header)}
                      iconEnd="sort"
                      onClick={() => onSort(column.id)}
                      size="sm"
                      variant="ghost"
                    >
                      {column.header}
                    </Button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
              {rowActions ? (
                <th
                  className="px-3 py-3 text-start text-xs font-semibold text-foreground-muted"
                  scope="col"
                >
                  <span className="sr-only">{actionColumnLabel ?? label}</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr className="transition-colors hover:bg-surface-muted/40" key={getRowKey(row)}>
                {columns.map((column) => (
                  <td className="px-3 py-3.5 text-foreground" key={column.id}>
                    {column.render(row)}
                  </td>
                ))}
                {rowActions ? <td className="px-3 py-3.5">{rowActions(row)}</td> : null}
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      <div className="divide-y divide-border border-t border-border-strong lg:hidden">
        {rows.map((row) => (
          <article aria-label={label} className="py-3.5" key={getRowKey(row)}>
            <dl className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              {columns.map((column, index) => (
                <div
                  className={
                    index === 0
                      ? "basis-full"
                      : "text-xs text-foreground-muted"
                  }
                  key={column.id}
                >
                  <dt className="sr-only">{column.header}</dt>
                  <dd
                    className={
                      index === 0
                        ? "text-base font-bold leading-snug text-foreground"
                        : "text-xs text-foreground-muted"
                    }
                  >
                    {column.render(row)}
                  </dd>
                </div>
              ))}
            </dl>
            {rowActions ? <div className="mt-2.5 flex flex-wrap gap-2">{rowActions(row)}</div> : null}
          </article>
        ))}
      </div>
    </>
  );
}
