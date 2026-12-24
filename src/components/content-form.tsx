"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { FieldDef } from "@/lib/content-config";

type ContentState = { error?: string; saved?: boolean };

export function ContentForm({
  action,
  fields,
}: {
  action: (previous: ContentState, formData: FormData) => Promise<ContentState>;
  fields: FieldDef[];
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the form after a successful add so the next entry starts empty.
  useEffect(() => {
    if (state.saved) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="max-w-xl space-y-4 rounded-md border p-4">
      {fields.map((field) => (
        <div key={field.name} className="space-y-2">
          {field.type === "checkbox" ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name={field.name} className="size-4" />
              {field.label}
            </label>
          ) : (
            <>
              <Label htmlFor={field.name}>{field.label}{field.required ? " *" : ""}</Label>
              {field.type === "textarea" ? (
                <Textarea id={field.name} name={field.name} required={field.required} />
              ) : (
                <Input
                  id={field.name}
                  name={field.name}
                  type={field.type === "url" ? "url" : field.type === "date" ? "date" : "text"}
                  required={field.required}
                />
              )}
            </>
          )}
        </div>
      ))}
      {state.error ? <p role="alert" className="text-sm text-red-600">{state.error}</p> : null}
      {state.saved ? <p className="text-sm text-green-700">Added. Publish changes to show it on your site.</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Adding..." : "Add"}</Button>
    </form>
  );
}
