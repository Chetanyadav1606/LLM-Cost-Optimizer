import Link from "next/link";
import { ButtonLink } from "./button-link";
import { Container } from "./container";

const nav = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#levers", label: "What we check" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface/80 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-md bg-ink font-mono text-xs text-white"
          >
            TW
          </span>
          TokenWise
        </Link>
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-7 text-sm text-ink-muted">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ButtonLink href="/analyze" className="min-h-10 px-4">
          Analyze my spend
        </ButtonLink>
      </Container>
    </header>
  );
}
