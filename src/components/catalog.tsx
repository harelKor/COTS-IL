import { shopifyImage } from "@/lib/images";
import { SupplierPhoto } from "./supplier-photo";

export { familyHref, productHref, productImageTransition } from "@/lib/catalog-links";
export { sized } from "@/lib/images";

type ProductImageProps = { src: string | undefined; alt: string; width: number; className?: string };

export function ProductImage({ src, alt, width, className }: ProductImageProps) {
  if (!src) return <div className={`bg-tile ${className}`} aria-hidden />;
  return (
    // Supplier photos are shot on white, so a multiply blend sits them on the light tile.
    <div className={`overflow-hidden bg-tile ${className}`}>
      <SupplierPhoto {...shopifyImage(src, width)} alt={alt} loading="lazy" className="size-full object-contain mix-blend-multiply" />
    </div>
  );
}
