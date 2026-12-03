import { cn } from "@/lib/utils";
import fullNavy from "@/assets/brand/logo-full-navy.png.asset.json";
import fullWhite from "@/assets/brand/logo-full-white.png.asset.json";
import fullNavyWebp from "@/assets/brand/logo-full-navy.webp.asset.json";
import fullWhiteWebp from "@/assets/brand/logo-full-white.webp.asset.json";

/** "dark" = the surface is dark, so the white artwork is used; "light" = navy artwork. */
export type LogoVariant = "light" | "dark";
type ImgOpts = { priority?: boolean | undefined; lazy?: boolean | undefined };

/** Renders exactly one designer image (WebP with PNG fallback), so only one file downloads. */
function BrandImg({ webp, png, width, height, priority, lazy }: { webp: string; png: string; width: number; height: number } & ImgOpts) {
  return (
    <picture className="contents">
      <source srcSet={webp} type="image/webp" />
      <img src={png} alt="" width={width} height={height} className="h-full w-auto" decoding="async"
        {...(priority ? { fetchPriority: "high" as const } : {})} {...(lazy ? { loading: "lazy" as const } : {})} />
    </picture>
  );
}

const ink = (v: LogoVariant) => (v === "dark" ? "white" : "navy");

/** Use the supplied designer mark at every size; never reconstruct the logo. */
export function LogoMark({ className, title = "Postnobill", variant, lazy }: { className?: string | undefined; title?: string; variant: LogoVariant } & ImgOpts) {
  return <span className={cn("brand-mark inline-flex", className)} role="img" aria-label={title}><BrandImg webp={`/brand/icon-${ink(variant)}.webp`} png={`/brand/icon-${ink(variant)}.png`} width={108} height={128} lazy={lazy} /></span>;
}

/** Designer's icon. */
export function LogoIcon({ className, variant }: { className?: string | undefined; variant: LogoVariant }) {
  return <span className={cn("inline-flex", className)} role="img" aria-label="Postnobill"><BrandImg webp={`/brand/icon-${ink(variant)}.webp`} png={`/brand/icon-${ink(variant)}.png`} width={108} height={128} /></span>;
}

/** Designer's text-only wordmark. */
export function Logo({ className, size = "md", variant }: { className?: string | undefined; size?: "sm" | "md" | "lg"; variant: LogoVariant }) {
  const h = { sm: "h-7", md: "h-9", lg: "h-12" }[size];
  return <span className={cn("inline-flex shrink-0 items-center", h, className)} role="img" aria-label="Postnobill"><BrandImg webp={`/brand/logo-${ink(variant)}.webp`} png={`/brand/logo-${ink(variant)}.png`} width={438} height={96} /></span>;
}

/** Designer's horizontal icon-and-wordmark logo, matching the app mockups. */
export function LogoFull({ className, size = "md", variant }: { className?: string | undefined; size?: "sm" | "md" | "lg"; variant: LogoVariant }) {
  const height = { sm: "h-7", md: "h-9", lg: "h-12" }[size];
  const dark = variant === "dark";
  return <span className={cn("inline-flex shrink-0 items-center", height, className)} role="img" aria-label="Postnobill">
    <BrandImg webp={(dark ? fullWhiteWebp : fullNavyWebp).url} png={(dark ? fullWhite : fullNavy).url} width={424} height={96} />
  </span>;
}

/** Designer's stacked logo, reserved for the splash screen. */
export function LogoStack({ className, variant, priority }: { className?: string | undefined; variant: LogoVariant } & ImgOpts) {
  return <span className={cn("inline-flex h-16 shrink-0 items-center", className)} role="img" aria-label="Postnobill">
    <BrandImg webp={`/brand/logo-stack-${ink(variant)}.webp`} png={`/brand/logo-stack-${ink(variant)}.png`} width={501} height={520} priority={priority} />
  </span>;
}
