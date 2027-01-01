import Image from "next/image";

interface PortfolioMediaProps {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  fit?: "cover" | "contain";
  preload?: boolean;
}

export function PortfolioMedia({
  src,
  alt,
  sizes,
  className = "",
  fit = "cover",
  preload = false,
}: PortfolioMediaProps) {
  const fitClassName = fit === "contain" ? "object-contain" : "object-cover";

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      fetchPriority={preload ? "high" : undefined}
      className={`${fitClassName} ${className}`}
    />
  );
}
