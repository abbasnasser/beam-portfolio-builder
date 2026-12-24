import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { canUseTemplate } from "@/lib/template-access";
import { setTemplate } from "@/lib/actions/template";
import { TEMPLATES, DEFAULT_TEMPLATE_ID } from "@/templates/registry";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function TemplatePage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  const current = portfolio.templateId ?? DEFAULT_TEMPLATE_ID;

  const options = await Promise.all(
    TEMPLATES.map(async (template) => ({ ...template, available: await canUseTemplate(portfolio.ownerId, template.id) })),
  );

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Template</h1>
      <p className="text-sm text-neutral-600">Changes go live when you publish.</p>
      <ul className="divide-y rounded-md border">
        {options.map((template) => (
          <li key={template.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-medium">{template.name}</p>
              <p className="text-sm text-neutral-500">
                {template.tier === "FREE" ? "Free" : "Paid"}
                {template.id === current ? " · current" : ""}
              </p>
            </div>
            {template.id === current ? null : template.available ? (
              <form action={setTemplate.bind(null, portfolio.id, template.id)}>
                <Button type="submit" variant="outline">Use this template</Button>
              </form>
            ) : (
              <span className="text-sm text-neutral-500">Needs a paid plan</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
