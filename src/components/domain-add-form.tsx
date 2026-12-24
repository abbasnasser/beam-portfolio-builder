"use client";

import { useActionState } from "react";
import { addDomain } from "@/lib/actions/domains";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DomainAddForm({ portfolioId }: { portfolioId: string }) {
  const action = addDomain.bind(null, portfolioId);
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="hostname">Domain you own</Label>
        <Input id="hostname" name="hostname" placeholder="example.com" required />
      </div>
      {state.error ? <p role="alert" className="text-sm text-red-600">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Adding..." : "Add domain"}</Button>
    </form>
  );
}
