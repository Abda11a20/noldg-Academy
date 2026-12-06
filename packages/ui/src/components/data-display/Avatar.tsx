import { useState, type HTMLAttributes } from "react";
import { Image, safeImageSource } from "../image/Image";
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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeRemote = safeImageSource(remoteSrc);
  const currentKey = asset ?? safeRemote ?? null;
  const showImage = Boolean(currentKey && failedSrc !== currentKey);

  return (
    <span
      {...(!showImage ? { "aria-label": label, role: "img" } : {})}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-strong bg-background font-display font-bold text-foreground ${sizes[size]} ${className}`.trim()}
      {...props}
    >
      {showImage ? (
        <Image
          alt={label}
          {...(asset ? { asset } : {})}
          {...(safeRemote ? { remoteSrc: safeRemote } : {})}
          className="size-full object-cover"
          onError={() => setFailedSrc(currentKey)}
        />
      ) : (
        initials
      )}
    </span>
  );
}
