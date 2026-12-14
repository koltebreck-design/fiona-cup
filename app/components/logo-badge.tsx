import Image from "next/image";

// The Fiona logo always sits inside a round black badge.
export function LogoBadge({
  size,
  priority = false,
}: {
  size: number;
  priority?: boolean;
}) {
  return (
    <span
      className="inline-flex shrink-0 overflow-hidden rounded-full bg-logo-ground"
      style={{ width: size, height: size }}
    >
      <Image
        src="/fiona-logo.jpg"
        alt="Fiona Golf logo"
        width={size}
        height={size}
        priority={priority}
      />
    </span>
  );
}
