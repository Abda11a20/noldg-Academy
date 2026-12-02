import type { ReactNode } from "react";

export interface AppShellProps {
  topbar: ReactNode;
  sidebar: ReactNode;
  mobileNavigation: ReactNode;
  children: ReactNode;
}

/** Composes a responsive editorial shell with desktop sidebar/topbar and mobile safe-area bottom bar. */
export function AppShell({ topbar, sidebar, mobileNavigation, children }: AppShellProps) {
  const bottomSpacing = mobileNavigation ? "pb-24 md:pb-10" : "pb-10";
  return (
    <div className="min-h-screen bg-background text-foreground">
      {topbar}
      <div className="mx-auto flex w-full max-w-screen-2xl">
        {sidebar ? (
          <aside className="hidden w-60 shrink-0 border-e border-border md:block">{sidebar}</aside>
        ) : null}
        <main className={`min-w-0 flex-1 px-4 pt-6 sm:px-6 lg:px-10 ${bottomSpacing}`.trim()}>
          {children}
        </main>
      </div>
      {mobileNavigation}
    </div>
  );
}
