import { ButtonLink } from "@/components/button-link";

export default function ReportNotFound() {
  return (
    <div className="flex flex-col items-start gap-4 py-10">
      <h1 className="text-2xl font-semibold">We couldn&apos;t find that report</h1>
      <p className="text-ink-muted">The link may be mistyped. Reports are kept by link only.</p>
      <ButtonLink href="/analyze">Run a new analysis</ButtonLink>
    </div>
  );
}
