"use client";

import { useState, useActionState } from "react";
import { Button } from "@/components/ui/button";

type LinkState = { error?: string; link?: string };

// Shows a one-time link returned by a server action. The link is never stored
// in the page's URL or logs, and it's shown until the admin leaves the page.
export function LinkForm({
  action,
  submitLabel,
  children,
}: {
  action: (previous: LinkState, formData: FormData) => Promise<LinkState>;
  submitLabel: string;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-3">
      <form action={formAction} className="space-y-3">
        {children}
        <Button type="submit" disabled={pending}>
          {pending ? "Working..." : submitLabel}
        </Button>
      </form>
      {state.error ? <p role="alert" className="text-sm text-red-600">{state.error}</p> : null}
      {state.link ? (
        <div className="space-y-2 rounded-md border bg-neutral-50 p-3">
          <p className="text-sm text-neutral-600">
            Send this link to the user. It works once and expires in 48 hours. It won&apos;t be shown again.
          </p>
          <code className="block break-all text-sm">{state.link}</code>
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={async () => {
              await navigator.clipboard.writeText(state.link ?? "");
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
