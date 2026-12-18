import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary";

const styles: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-ink/90 shadow-sm",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-canvas",
};

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return (
    <Link
      className={clsx(
        "inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold transition-colors",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
