import type { MouseEventHandler, ReactNode } from "react";
import { useUiContext } from "../../providers/UiProvider";
import { assertSafeLinkTarget, resolveSafeLinkRel } from "./link-security";

const linkTones = {
  default: "text-link",
  inherit: "text-current",
  accent: "text-accent",
} as const;

type LinkTone = keyof typeof linkTones;

export interface LinkProps {
  to: string;
  children: ReactNode;
  tone?: LinkTone;
  className?: string;
  id?: string;
  title?: string;
  target?: string;
  rel?: string;
  tabIndex?: number;
  "aria-label"?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}
/** Renders navigation through the router link injected by UiProvider. @param props Destination and link attributes. @throws Error outside a provider or for unsafe protocols. */
export function Link({
  to,
  children,
  tone = "default",
  className = "",
  target,
  rel,
  ...props
}: LinkProps) {
  const { linkComponent: LinkComponent } = useUiContext();
  if (!LinkComponent) throw new Error("Link requires a UiProvider router link component.");
  assertSafeLinkTarget(to);
  return (
    <LinkComponent
      className={`${linkTones[tone]} underline-offset-4 hover:underline ${className}`.trim()}
      rel={resolveSafeLinkRel(target, rel)}
      target={target}
      to={to}
      {...props}
    >
      {children}
    </LinkComponent>
  );
}
