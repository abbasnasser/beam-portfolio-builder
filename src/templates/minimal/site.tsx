import Link from "next/link";
import { formatMonth, safeHref, type PublicData } from "@/lib/public-data";

// The Minimal template. Layout and styling live here; content comes in as PublicData.
export function MinimalSite({ data, base }: { data: PublicData; base: string }) {
  const { profile, enabledSections: on } = data;
  const ctaHref = safeHref(profile.primaryCtaUrl);
  const emailHref = profile.email ? `mailto:${profile.email}` : null;

  return (
    <div className="mx-auto max-w-3xl space-y-14 px-6 py-16 leading-7">
      <header className="space-y-4">
        <h1 className="text-4xl font-semibold tracking-tight">{profile.fullName}</h1>
        <p className="text-xl text-neutral-600">{profile.headline}</p>
        <p className="text-sm text-neutral-500">
          {[profile.location, profile.phone].filter(Boolean).join(" · ")}
        </p>
        <nav className="flex flex-wrap gap-4 text-sm">
          {data.blogEnabled && data.blogPostCount > 0 ? <Link className="underline" href={`${base}/blog`}>Blog</Link> : null}
          {emailHref ? <a className="underline" href={emailHref}>Email</a> : null}
          {ctaHref && profile.primaryCtaLabel ? (
            <a className="underline" href={ctaHref}>{profile.primaryCtaLabel}</a>
          ) : null}
          {on.has("CONTACT")
            ? data.socialLinks.map((link) => {
                const href = safeHref(link.url);
                return href ? <a key={link.id} className="underline" href={href}>{link.platform}</a> : null;
              })
            : null}
        </nav>
      </header>

      {on.has("ABOUT") ? (
        <Section title="About">
          <p className="whitespace-pre-line">{profile.bio}</p>
        </Section>
      ) : null}

      {on.has("EXPERIENCE") && data.experiences.length > 0 ? (
        <Section title="Experience">
          {data.experiences.map((item) => (
            <div key={item.id} className="space-y-1">
              <p className="font-medium">{item.jobTitle} · {item.company}</p>
              <p className="text-sm text-neutral-500">
                {formatMonth(item.startDate)} – {item.current ? "Present" : formatMonth(item.endDate)}
                {item.location ? ` · ${item.location}` : ""}
              </p>
              {item.description ? <p className="whitespace-pre-line">{item.description}</p> : null}
            </div>
          ))}
        </Section>
      ) : null}

      {on.has("EDUCATION") && data.educations.length > 0 ? (
        <Section title="Education">
          {data.educations.map((item) => (
            <div key={item.id}>
              <p className="font-medium">{item.degree}{item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}</p>
              <p className="text-sm text-neutral-500">{item.institution}</p>
            </div>
          ))}
        </Section>
      ) : null}

      {on.has("SKILLS") && data.skills.length > 0 ? (
        <Section title="Skills">
          <p>{data.skills.map((skill) => skill.name).join(" · ")}</p>
        </Section>
      ) : null}

      {on.has("PROJECTS") && data.projects.length > 0 ? (
        <Section title="Projects">
          {data.projects.map((item) => {
            const href = safeHref(item.projectUrl);
            return (
              <div key={item.id} className="space-y-1">
                <p className="font-medium">
                  {href ? <a className="underline" href={href}>{item.title}</a> : item.title}
                </p>
                <p>{item.summary}</p>
              </div>
            );
          })}
        </Section>
      ) : null}

      {on.has("CERTIFICATIONS") && data.certifications.length > 0 ? (
        <Section title="Certifications">
          {data.certifications.map((item) => {
            const href = safeHref(item.verificationUrl);
            return (
              <p key={item.id}>
                {item.name} · {item.issuer}
                {href ? <> · <a className="underline" href={href}>Verify</a></> : null}
              </p>
            );
          })}
        </Section>
      ) : null}

      {on.has("SERVICES") && data.services.length > 0 ? (
        <Section title="Services">
          {data.services.map((item) => {
            const href = safeHref(item.ctaUrl);
            return (
              <div key={item.id} className="space-y-1">
                <p className="font-medium">
                  {item.title}{item.startingPrice ? ` · ${item.startingPrice}` : ""}
                </p>
                {item.description ? <p className="whitespace-pre-line">{item.description}</p> : null}
                {href && item.ctaLabel ? <a className="text-sm underline" href={href}>{item.ctaLabel}</a> : null}
              </div>
            );
          })}
        </Section>
      ) : null}

      {on.has("TESTIMONIALS") && data.testimonials.length > 0 ? (
        <Section title="Testimonials">
          {data.testimonials.map((item) => (
            <figure key={item.id} className="space-y-1">
              <blockquote className="whitespace-pre-line">&ldquo;{item.quote}&rdquo;</blockquote>
              <figcaption className="text-sm text-neutral-500">
                {[item.clientName, item.clientRole, item.company].filter(Boolean).join(" · ")}
              </figcaption>
            </figure>
          ))}
        </Section>
      ) : null}

      {on.has("PUBLICATIONS") && data.publications.length > 0 ? (
        <Section title="Publications">
          {data.publications.map((item) => {
            const href = safeHref(item.url);
            const date = formatMonth(item.publishedOn);
            return (
              <div key={item.id}>
                <p className="font-medium">
                  {href ? <a className="underline" href={href}>{item.title}</a> : item.title}
                </p>
                <p className="text-sm text-neutral-500">
                  {[item.venue, date].filter(Boolean).join(" · ")}
                </p>
              </div>
            );
          })}
        </Section>
      ) : null}

      {on.has("AWARDS") && data.awards.length > 0 ? (
        <Section title="Awards">
          {data.awards.map((item) => {
            const date = formatMonth(item.awardedOn);
            return (
              <p key={item.id}>
                {item.title}
                {item.issuer ? ` · ${item.issuer}` : ""}
                {date ? ` · ${date}` : ""}
              </p>
            );
          })}
        </Section>
      ) : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b pb-2 text-sm font-semibold uppercase tracking-widest text-neutral-500">{title}</h2>
      {children}
    </section>
  );
}
