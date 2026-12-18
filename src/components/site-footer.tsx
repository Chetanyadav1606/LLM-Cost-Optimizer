import { Container } from "./container";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <Container className="flex flex-col gap-2 py-8 text-sm text-ink-subtle sm:flex-row sm:justify-between">
        <p>TokenWise is a free tool by Meterline (a fictional company for this project).</p>
        <p>Estimates use public list prices. Not an invoice or a quality guarantee.</p>
      </Container>
    </footer>
  );
}
