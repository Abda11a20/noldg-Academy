import type { ReactNode } from "react";

export interface AppShellProps {
  topbar: ReactNode;
  sidebar: ReactNode;
  mobileNavigation: ReactNode;
  children: ReactNode;
}

/** Composes separated desktop (full-height sidebar + topbar) and mobile (clean topbar + bottom tabs) shells. */
export function AppShell({ topbar, sidebar, mobileNavigation, children }: AppShellProps) {
  const bottomSpacing = mobileNavigation ? "pb-24 md:pb-10" : "pb-10";
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-screen-2xl">
        {sidebar ? (
          <aside className="hidden w-64 shrink-0 border-e border-border bg-surface md:sticky md:top-0 md:flex md:h-screen md:flex-col">
            {sidebar}
          </aside>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          {topbar}
          <main className={`min-w-0 flex-1 px-5 pt-4 md:px-8 md:pt-6 lg:px-10 ${bottomSpacing}`}>
            {children}
          </main>
        </div>
      </div>
      {mobileNavigation}
    </div>
  );
}
