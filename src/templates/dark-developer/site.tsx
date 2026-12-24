import Link from "next/link";
import { formatMonth, safeHref, type PublicData } from "@/lib/public-data";

// The Dark Developer template. Dark background, monospace accents. Content comes in as PublicData.
export function DarkDeveloperSite({ data, base }: { data: PublicData; base: string }) {
  const { profile, enabledSections: on } = data;
  const ctaHref = safeHref(profile.primaryCtaUrl);
  const emailHref = profile.email ? `mailto:${profile.email}` : null;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-200">
      <div className="mx-auto max-w-3xl space-y-14 px-6 py-16 leading-7">
        <header className="space-y-4">
          <p className="font-mono text-sm text-emerald-400">$ whoami</p>
          <h1 className="font-mono text-4xl font-semibold tracking-tight text-neutral-50">{profile.fullName}</h1>
          <p className="text-xl text-neutral-400">{profile.headline}</p>
          <p className="font-mono text-sm text-neutral-500">
            {[profile.location, profile.phone].filter(Boolean).join(" · ")}
          </p>
          <nav className="flex flex-wrap gap-4 font-mono text-sm">
            {data.blogEnabled && data.blogPostCount > 0 ? (
              <Link className="text-emerald-400 hover:underline" href={`${base}/blog`}>./blog</Link>
            ) : null}
            {emailHref ? <a className="text-emerald-400 hover:underline" href={emailHref}>./email</a> : null}
            {ctaHref && profile.primaryCtaLabel ? (
              <a className="text-emerald-400 hover:underline" href={ctaHref}>./{profile.primaryCtaLabel}</a>
            ) : null}
            {on.has("CONTACT")
              ? data.socialLinks.map((link) => {
                  const href = safeHref(link.url);
                  return href ? (
                    <a key={link.id} className="text-emerald-400 hover:underline" href={href}>./{link.platform}</a>
                  ) : null;
                })
              : null}
          </nav>
        </header>

        {on.has("ABOUT") ? (
          <Section title="about">
            <p className="whitespace-pre-line">{profile.bio}</p>
          </Section>
        ) : null}

        {on.has("EXPERIENCE") && data.experiences.length > 0 ? (
          <Section title="experience">
            {data.experiences.map((item) => (
              <div key={item.id} className="space-y-1 border-l-2 border-emerald-500/40 pl-4">
                <p className="font-medium text-neutral-50">{item.jobTitle} <span className="text-neutral-500">@</span> {item.company}</p>
                <p className="font-mono text-sm text-neutral-500">
                  {formatMonth(item.startDate)} → {item.current ? "present" : formatMonth(item.endDate)}
                  {item.location ? ` · ${item.location}` : ""}
                </p>
                {item.description ? <p className="whitespace-pre-line">{item.description}</p> : null}
              </div>
            ))}
          </Section>
        ) : null}

        {on.has("EDUCATION") && data.educations.length > 0 ? (
          <Section title="education">
            {data.educations.map((item) => (
              <div key={item.id}>
                <p className="font-medium text-neutral-50">{item.degree}{item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}</p>
                <p className="font-mono text-sm text-neutral-500">{item.institution}</p>
              </div>
            ))}
          </Section>
        ) : null}

        {on.has("SKILLS") && data.skills.length > 0 ? (
          <Section title="skills">
            <div className="flex flex-wrap gap-2 font-mono text-sm">
              {data.skills.map((skill) => (
                <span key={skill.id} className="rounded border border-emerald-500/40 px-2 py-0.5 text-emerald-300">
                  {skill.name}
                </span>
              ))}
            </div>
          </Section>
        ) : null}

        {on.has("PROJECTS") && data.projects.length > 0 ? (
          <Section title="projects">
            {data.projects.map((item) => {
              const href = safeHref(item.projectUrl);
              return (
                <div key={item.id} className="space-y-1">
                  <p className="font-medium text-neutral-50">
                    {href ? <a className="text-emerald-400 hover:underline" href={href}>{item.title}</a> : item.title}
                  </p>
                  <p>{item.summary}</p>
                </div>
              );
            })}
          </Section>
        ) : null}

        {on.has("CERTIFICATIONS") && data.certifications.length > 0 ? (
          <Section title="certifications">
            {data.certifications.map((item) => {
              const href = safeHref(item.verificationUrl);
              return (
                <p key={item.id}>
                  {item.name} <span className="text-neutral-500">·</span> {item.issuer}
                  {href ? (
                    <>
                      {" "}<span className="text-neutral-500">·</span>{" "}
                      <a className="font-mono text-emerald-400 hover:underline" href={href}>verify</a>
                    </>
                  ) : null}
                </p>
              );
            })}
          </Section>
        ) : null}

        {on.has("SERVICES") && data.services.length > 0 ? (
          <Section title="services">
            {data.services.map((item) => {
              const href = safeHref(item.ctaUrl);
              return (
                <div key={item.id} className="space-y-1">
                  <p className="font-medium text-neutral-50">
                    {item.title}{item.startingPrice ? <span className="font-mono text-sm text-emerald-400"> {item.startingPrice}</span> : null}
                  </p>
                  {item.description ? <p className="whitespace-pre-line">{item.description}</p> : null}
                  {href && item.ctaLabel ? (
                    <a className="font-mono text-sm text-emerald-400 hover:underline" href={href}>./{item.ctaLabel}</a>
                  ) : null}
                </div>
              );
            })}
          </Section>
        ) : null}

        {on.has("TESTIMONIALS") && data.testimonials.length > 0 ? (
          <Section title="testimonials">
            {data.testimonials.map((item) => (
              <figure key={item.id} className="space-y-1">
                <blockquote className="whitespace-pre-line border-l-2 border-emerald-500/40 pl-4">&ldquo;{item.quote}&rdquo;</blockquote>
                <figcaption className="font-mono text-sm text-neutral-500">
                  {[item.clientName, item.clientRole, item.company].filter(Boolean).join(" · ")}
                </figcaption>
              </figure>
            ))}
          </Section>
        ) : null}

        {on.has("PUBLICATIONS") && data.publications.length > 0 ? (
          <Section title="publications">
            {data.publications.map((item) => {
              const href = safeHref(item.url);
              return (
                <div key={item.id}>
                  <p className="font-medium text-neutral-50">
                    {href ? <a className="text-emerald-400 hover:underline" href={href}>{item.title}</a> : item.title}
                  </p>
                  <p className="font-mono text-sm text-neutral-500">
                    {[item.venue, formatMonth(item.publishedOn)].filter(Boolean).join(" · ")}
                  </p>
                </div>
              );
            })}
          </Section>
        ) : null}

        {on.has("AWARDS") && data.awards.length > 0 ? (
          <Section title="awards">
            {data.awards.map((item) => (
              <p key={item.id}>
                {item.title}
                {item.issuer ? ` · ${item.issuer}` : ""}
                {formatMonth(item.awardedOn) ? <span className="font-mono text-sm text-neutral-500"> {formatMonth(item.awardedOn)}</span> : null}
              </p>
            ))}
          </Section>
        ) : null}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="font-mono text-sm font-semibold text-emerald-400">
        <span className="text-neutral-600">## </span>{title}
      </h2>
      <div className="space-y-4 border-t border-neutral-800 pt-4">{children}</div>
    </section>
  );
}
