"use client";

import { useActionState } from "react";
import { saveProfile } from "@/lib/actions/profile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ProfileDefaults = {
  fullName?: string;
  headline?: string;
  bio?: string;
  location?: string | null;
  email?: string | null;
  phone?: string | null;
  showEmail?: boolean;
  showPhone?: boolean;
};

export function ProfileForm({
  portfolioId,
  defaults,
}: {
  portfolioId: string;
  defaults: ProfileDefaults;
}) {
  const action = saveProfile.bind(null, portfolioId);
  const [state, formAction, pending] = useActionState<{ error?: string; saved?: boolean }, FormData>(action, {});

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" defaultValue={defaults.fullName ?? ""} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="headline">Headline</Label>
          <Input id="headline" name="headline" defaultValue={defaults.headline ?? ""} required />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" name="bio" rows={6} defaultValue={defaults.bio ?? ""} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input id="location" name="location" defaultValue={defaults.location ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Public email</Label>
          <Input id="email" name="email" type="email" defaultValue={defaults.email ?? ""} />
          <label className="flex items-center gap-2 text-sm">
            <Checkbox name="showEmail" defaultChecked={defaults.showEmail ?? false} />
            Show on my site
          </label>
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={defaults.phone ?? ""} />
          <label className="flex items-center gap-2 text-sm">
            <Checkbox name="showPhone" defaultChecked={defaults.showPhone ?? false} />
            Show on my site
          </label>
        </div>
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">{state.error}</p>
      ) : null}
      {state.saved ? (
        <p className="text-sm text-neutral-600">Saved. Publish to update your live site.</p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save draft"}
      </Button>
    </form>
  );
}
