"use client";

import { useActionState } from "react";
import { grantEntitlement } from "@/lib/actions/admin-users";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PlanGrantForm({ userId }: { userId: string }) {
  const action = grantEntitlement.bind(null, userId);
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="max-w-md space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="plan">Plan</Label>
          <select id="plan" name="plan" defaultValue="PRO" className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm">
            <option value="PRO">Pro</option>
            <option value="BUSINESS">Business</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="planExpiresAt">End date (optional)</Label>
          <Input id="planExpiresAt" name="expiresAt" type="date" />
        </div>
      </div>
      {state.error ? <p role="alert" className="text-sm text-red-600">{state.error}</p> : null}
      <Button type="submit" variant="outline" disabled={pending}>{pending ? "Saving..." : "Grant plan"}</Button>
    </form>
  );
}
