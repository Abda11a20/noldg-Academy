import type { HTMLAttributes } from "react";
import { Image } from "../image/Image";
import type { ImageKey } from "../../images";

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  label: string;
  initials: string;
  asset?: ImageKey;
  remoteSrc?: string;
  size?: "sm" | "md" | "lg";
}

const sizes = { sm: "size-8 text-sm", md: "size-10 text-base", lg: "size-14 text-xl" } as const;

/** Displays a teacher/user photo when available or an editorial monogram circle fallback. */
export function Avatar({
  label,
  initials,
  asset,
  remoteSrc,
  size = "md",
  className = "",
  ...props
}: AvatarProps) {
  const hasImage = Boolean(asset || remoteSrc);
  return (
    <span
      {...(!hasImage ? { "aria-label": label, role: "img" } : {})}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-strong bg-background font-display font-bold text-foreground ${sizes[size]} ${className}`.trim()}
      {...props}
    >
      {asset || remoteSrc ? (
        <Image
          alt={label}
          {...(asset ? { asset } : {})}
          {...(remoteSrc ? { remoteSrc } : {})}
          className="size-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}
