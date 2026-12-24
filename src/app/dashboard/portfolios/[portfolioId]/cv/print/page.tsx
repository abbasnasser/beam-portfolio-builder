import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { getCvData, CV_SECTION_LABELS, type CvSectionType } from "@/lib/cv";
import { PrintButton } from "@/components/print-button";

export const instant = false;

// A4 only for the MVP. Browsers save this page as PDF through the print dialog.
const printStyles = `
@page { size: A4; margin: 15mm; }
@media print { .print\\:hidden { display: none !important; } body { background: white; } }
`;

function formatMonth(value: Date | null | undefined) {
  return value ? value.toISOString().slice(0, 7) : "";
}

export default async function CvPrintPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CV_GENERATOR");
  const data = await getCvData(portfolio.id);
  const profile = data.profile;

  const renderSection = (type: CvSectionType) => {
    switch (type) {
      case "ABOUT":
        return profile ? <p className="whitespace-pre-line">{profile.bio}</p> : null;
      case "EXPERIENCE":
        return (
          <ul className="space-y-3">
            {data.experiences.map((item) => (
              <li key={item.id}>
                <p className="font-medium">{item.jobTitle} · {item.company}</p>
                <p className="text-sm text-neutral-600">
                  {formatMonth(item.startDate)} – {item.current ? "Present" : formatMonth(item.endDate)}
                  {item.location ? ` · ${item.location}` : ""}
                </p>
                {item.description ? <p className="text-sm">{item.description}</p> : null}
              </li>
            ))}
          </ul>
        );
      case "EDUCATION":
        return (
          <ul className="space-y-2">
            {data.educations.map((item) => (
              <li key={item.id}>
                <p className="font-medium">{item.degree}{item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}</p>
                <p className="text-sm text-neutral-600">{item.institution}</p>
              </li>
            ))}
          </ul>
        );
      case "SKILLS":
        return <p className="text-sm">{data.skills.map((skill) => skill.name).join(", ")}</p>;
      case "PROJECTS":
        return (
          <ul className="space-y-2">
            {data.projects.map((item) => (
              <li key={item.id}>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm">{item.summary}</p>
              </li>
            ))}
          </ul>
        );
      case "CERTIFICATIONS":
        return (
          <ul className="space-y-1 text-sm">
            {data.certifications.map((item) => (
              <li key={item.id}>{item.name} · {item.issuer}</li>
            ))}
          </ul>
        );
    }
  };

  return (
    <main className="mx-auto w-[210mm] max-w-full space-y-6 bg-white p-8 text-black">
      <style dangerouslySetInnerHTML={{ __html: printStyles }} />
      <div className="print:hidden flex items-center justify-between">
        <PrintButton />
      </div>
      <header>
        <h1 className="text-2xl font-semibold">{profile?.fullName ?? portfolio.username}</h1>
        <p className="text-neutral-700">{profile?.headline}</p>
        <p className="text-sm text-neutral-600">
          {[profile?.location, profile?.showEmail ? profile.email : null, profile?.showPhone ? profile.phone : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>
      {data.order.map((type) => (
        <section key={type} className="space-y-2">
          <h2 className="border-b pb-1 text-sm font-semibold uppercase tracking-widest">{CV_SECTION_LABELS[type]}</h2>
          {renderSection(type)}
        </section>
      ))}
    </main>
  );
}
