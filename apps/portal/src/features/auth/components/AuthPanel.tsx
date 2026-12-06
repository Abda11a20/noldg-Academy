import type { ReactNode } from "react";
import { Heading, Logo, Text } from "@noldg/ui/shell";

export interface AuthPanelProps {
  title: string;
  subtitle: string;
  brandAlt?: string;
  showBrandMark?: boolean;
  mobileHeader?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

/** Separated editorial authentication container (clean warm-paper mobile canvas + elevated desktop card). */
export function AuthPanel({
  title,
  subtitle,
  brandAlt,
  showBrandMark = false,
  mobileHeader,
  footer,
  children,
}: AuthPanelProps) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md flex-col justify-between py-2 md:min-h-0 md:py-10">
      <div>
        {mobileHeader ? <div className="-mx-5 -mt-4 mb-5 md:hidden">{mobileHeader}</div> : null}
        <section className="flex flex-col gap-6 md:rounded-2xl md:border md:border-border md:bg-surface md:p-8">
          {showBrandMark && brandAlt ? (
            <Logo alt={brandAlt} className="mt-4 h-14 self-start md:mt-0 md:h-12" />
          ) : null}
          <header className="flex flex-col gap-1.5">
            <Heading className="text-3xl sm:text-4xl" level={1} size="xl">
              {title}
            </Heading>
            <Text className="text-sm" tone="muted">
              {subtitle}
            </Text>
          </header>
          <div className="flex flex-col gap-5">{children}</div>
        </section>
      </div>
      {footer ? <div className="pt-8">{footer}</div> : null}
    </div>
  );
}
