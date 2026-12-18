import Image from "next/image";

const logoSizes = {
  compact: { width: 72, height: 76 },
  medium: { width: 88, height: 93 },
  large: { width: 112, height: 118 },
} as const;

export function BrandLogo({
  size = "compact",
  className,
}: {
  size?: keyof typeof logoSizes;
  className?: string;
}) {
  const dimensions = logoSizes[size];

  return (
    <Image
      src="/images/zifi-logo.webp"
      alt="ZIFI Hotel & Suites"
      width={dimensions.width}
      height={dimensions.height}
      className={`block shrink-0 object-contain ${className ?? ""}`}
    />
  );
}
