import "server-only";
import { findTemplate, DEFAULT_TEMPLATE_ID } from "@/templates/registry";

// Paid templates need an entitlement. Entitlements don't exist yet (billing is step 9),
// so paid templates are unavailable and portfolios fall back to the free one.
export async function canUseTemplate(portfolioId: string, templateId: string): Promise<boolean> {
  const template = findTemplate(templateId);
  if (!template) return false;
  if (template.tier === "FREE") return true;
  void portfolioId;
  return false;
}

// Render-time resolution. Never fails: an unavailable template uses the free default.
export async function resolveTemplateForRender(portfolioId: string, templateId: string | null | undefined) {
  const requested = templateId ?? DEFAULT_TEMPLATE_ID;
  if (await canUseTemplate(portfolioId, requested)) {
    return findTemplate(requested) ?? findTemplate(DEFAULT_TEMPLATE_ID)!;
  }
  return findTemplate(DEFAULT_TEMPLATE_ID)!;
}

