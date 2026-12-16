import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// primary: the ONE white button per screen. secondary: everything else. Words in normal
// capitalization ("Join the round"), medium weight.
type Variant = "primary" | "secondary" | "quiet";

const base =
  "inline-flex min-h-tap items-center justify-center gap-2 rounded-control px-6 body font-semibold disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary",
  secondary: "border border-line-strong glass text-ink",
  quiet: "text-accent-ink",
};

export function buttonClass(variant: Variant = "secondary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({
  href,
  variant = "secondary",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(variant, className)}>
      {children}
    </Link>
  );
}
