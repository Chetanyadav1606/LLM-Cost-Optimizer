"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copy this link:", url);
        }
      }}
      className="min-h-11 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold hover:bg-canvas"
    >
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}
