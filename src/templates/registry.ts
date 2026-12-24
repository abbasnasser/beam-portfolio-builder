import type { ComponentType } from "react";
import { minimalManifest } from "@/templates/minimal/manifest";
import { MinimalSite } from "@/templates/minimal/site";
import { darkDeveloperManifest } from "@/templates/dark-developer/manifest";
import { DarkDeveloperSite } from "@/templates/dark-developer/site";
import { creativeManifest } from "@/templates/creative/manifest";
import { CreativeSite } from "@/templates/creative/site";
import type { PublicData } from "@/lib/public-data";

export type TemplateTier = "FREE" | "PAID";

export type TemplateEntry = {
  id: string;
  name: string;
  tier: TemplateTier;
  Component: ComponentType<{ data: PublicData; base: string }>;
};

// Every template the platform offers. Developers add entries here; owners only pick one.
export const TEMPLATES: TemplateEntry[] = [
  { id: minimalManifest.id, name: minimalManifest.name, tier: minimalManifest.tier, Component: MinimalSite },
  { id: darkDeveloperManifest.id, name: darkDeveloperManifest.name, tier: darkDeveloperManifest.tier, Component: DarkDeveloperSite },
  { id: creativeManifest.id, name: creativeManifest.name, tier: creativeManifest.tier, Component: CreativeSite },
];

export const DEFAULT_TEMPLATE_ID = minimalManifest.id;

export function findTemplate(id: string | null | undefined): TemplateEntry | null {
  return TEMPLATES.find((template) => template.id === id) ?? null;
}
