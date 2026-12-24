import "server-only";
import { findTemplate, DEFAULT_TEMPLATE_ID } from "@/templates/registry";
import { getCurrentPlan } from "@/lib/entitlements";
import { planLimits } from "@/lib/plans";

// Paid templates need an entitlement: the owner's current plan must allow paid templates.
// Free templates are always available.
export async function canUseTemplate(ownerId: string, templateId: string): Promise<boolean> {
  const template = findTemplate(templateId);
  if (!template) return false;
  if (template.tier === "FREE") return true;
  return planLimits(await getCurrentPlan(ownerId)).paidTemplates;
}

// Render-time resolution. Never fails: an unavailable template uses the free default.
export async function resolveTemplateForRender(ownerId: string, templateId: string | null | undefined) {
  const requested = templateId ?? DEFAULT_TEMPLATE_ID;
  if (await canUseTemplate(ownerId, requested)) {
    return findTemplate(requested) ?? findTemplate(DEFAULT_TEMPLATE_ID)!;
  }
  return findTemplate(DEFAULT_TEMPLATE_ID)!;
}
