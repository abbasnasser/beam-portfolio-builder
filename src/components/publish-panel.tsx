"use client";

import { useActionState } from "react";
import { publishPortfolio } from "@/lib/actions/publish";
import { Button } from "@/components/ui/button";

export function PublishPanel({ portfolioId, status, username }: { portfolioId: string; status: string; username: string }) {
  const action = publishPortfolio.bind(null, portfolioId);
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <div className="space-y-2">
      <p className="text-sm text-neutral-600">
        Status: {status.toLowerCase()}
        {status === "PUBLISHED" ? ` · live at /p/${username}` : ""}
      </p>
      <form action={formAction}>
        <Button type="submit" disabled={pending}>
          {pending ? "Publishing..." : "Publish changes"}
        </Button>
      </form>
      {state.error ? <p role="alert" className="text-sm text-red-600">{state.error}</p> : null}
      {state.published ? <p className="text-sm text-green-700">Published.</p> : null}
    </div>
  );
}
