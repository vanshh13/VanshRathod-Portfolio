import type { ReactNode } from "react";

interface ContentSectionProps {
  id: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function ContentSection({
  id,
  children,
  className = "",
  contentClassName = "",
}: ContentSectionProps) {
  return (
    <section
      id={id}
      className={`relative scroll-mt-24 border-t border-border px-6 py-24 sm:px-10 md:py-32 lg:px-16 ${className}`}
    >
      <div className={`mx-auto w-full max-w-6xl ${contentClassName}`}>
        {children}
      </div>
    </section>
  );
}   