import { images, type ImageKey } from "../../images";

export interface ImageProps {
  asset?: ImageKey;
  remoteSrc?: string;
  alt: string;
  fixedAspect?: boolean;
  className?: string;
  onError?: () => void;
}

/** Renders a registered image with required alternative text and lazy loading. */
export function Image({
  asset,
  remoteSrc,
  alt,
  fixedAspect = false,
  className = "",
  onError,
}: ImageProps) {
  const image = asset ? images[asset] : undefined;
  const source = image?.src ?? safeImageSource(remoteSrc);
  if (!source) return null;
  const aspectClass = fixedAspect ? "aspect-video object-cover" : "h-auto";

  return (
    <img
      alt={alt}
      className={`${aspectClass} ${className}`.trim()}
      decoding="async"
      loading="lazy"
      {...(onError ? { onError } : {})}
      referrerPolicy="no-referrer"
      src={source}
      {...(image ? { height: image.height, width: image.width } : {})}
    />
  );
}

/** Returns a safe HTTPS remote image URL or undefined when the input is not HTTPS. */
export function safeImageSource(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}
