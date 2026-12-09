"use client";

import { useState, type ComponentProps, type ReactNode } from "react";

type Props = Omit<ComponentProps<"img">, "referrerPolicy" | "ref" | "src"> & {
  src: string | undefined;
  /** What shows instead of a dead photo. By default nothing, so the pearl tile the photo sits on stays. */
  fallback?: ReactNode;
};

/**
 * A supplier photo, hot-linked from the supplier's CDN (as agreed in the plan, so next/image is not
 * used). A dead link (AndyMark's am-4692.jpg, Dec 2026) leaves the pearl tile under it, or `fallback`,
 * instead of the browser's broken-image icon. A photo that failed before hydration fired its error
 * before React listened, so the ref also looks for one that was fetched and has no size (a lazy
 * photo not fetched yet has no `currentSrc`). A new `src` (the gallery's next photo) gets its own try.
 */
export function SupplierPhoto({ fallback = null, onError, alt = "", src, ...props }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return fallback;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      ref={(img) => {
        if (img?.complete && img.currentSrc && img.naturalWidth === 0) setFailed(src);
      }}
      onError={(e) => {
        setFailed(src);
        onError?.(e);
      }}
    />
  );
}
