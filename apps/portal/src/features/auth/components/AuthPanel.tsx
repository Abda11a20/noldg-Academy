import type { ReactNode } from "react";
import { Heading, Logo, Text } from "@noldg/ui/shell";

export interface AuthPanelProps {
  title: string;
  subtitle: string;
  brandAlt?: string;
  showBrandMark?: boolean;
  children: ReactNode;
}

/** Editorial paper-canvas authentication container matching the mobile and desktop design screens. */
export function AuthPanel({
  title,
  subtitle,
  brandAlt,
  showBrandMark = false,
  children,
}: AuthPanelProps) {
  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-6 py-4 sm:py-10">
      {showBrandMark && brandAlt ? <Logo alt={brandAlt} className="h-11 self-start" /> : null}
      <header className="flex flex-col gap-1.5 border-b border-border pb-4">
        <Heading className="text-3xl sm:text-4xl" level={1} size="xl">
          {title}
        </Heading>
        <Text className="text-sm" tone="muted">
          {subtitle}
        </Text>
      </header>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}
