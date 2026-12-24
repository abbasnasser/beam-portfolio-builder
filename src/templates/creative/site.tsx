import Link from "next/link";
import { formatMonth, safeHref, type PublicData } from "@/lib/public-data";

// The Creative template. A bold layout: a large heading and colored section blocks.
// Class names are written out in full so Tailwind generates them.
const BLOCK = {
  about: "bg-amber-300 text-neutral-900",
  experience: "bg-sky-300 text-neutral-900",
  education: "bg-lime-300 text-neutral-900",
  skills: "bg-rose-300 text-neutral-900",
  projects: "bg-violet-300 text-neutral-900",
  certifications: "bg-teal-300 text-neutral-900",
  services: "bg-orange-300 text-neutral-900",
  testimonials: "bg-pink-300 text-neutral-900",
  publications: "bg-indigo-300 text-neutral-900",
  awards: "bg-yellow-300 text-neutral-900",
} as const;

export function CreativeSite({ data, base }: { data: PublicData; base: string }) {
  const { profile, enabledSections: on } = data;
  const ctaHref = safeHref(profile.primaryCtaUrl);
  const emailHref = profile.email ? `mailto:${profile.email}` : null;

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <div className="mx-auto max-w-5xl space-y-10 px-6 py-12">
        <header className="space-y-5">
          <h1 className="text-6xl font-black leading-none tracking-tight sm:text-8xl">{profile.fullName}</h1>
          <p className="text-2xl font-semibold">{profile.headline}</p>
          <p className="text-sm font-medium text-neutral-600">
            {[profile.location, profile.phone].filter(Boolean).join(" · ")}
          </p>
          <nav className="flex flex-wrap gap-2 text-sm font-semibold">
            {data.blogEnabled && data.blogPostCount > 0 ? (
              <Link className="rounded-full bg-neutral-900 px-4 py-2 text-white" href={`${base}/blog`}>Blog</Link>
            ) : null}
            {emailHref ? <a className="rounded-full bg-neutral-900 px-4 py-2 text-white" href={emailHref}>Email</a> : null}
            {ctaHref && profile.primaryCtaLabel ? (
              <a className="rounded-full bg-neutral-900 px-4 py-2 text-white" href={ctaHref}>{profile.primaryCtaLabel}</a>
            ) : null}
            {on.has("CONTACT")
              ? data.socialLinks.map((link) => {
                  const href = safeHref(link.url);
                  return href ? (
                    <a key={link.id} className="rounded-full border-2 border-neutral-900 px-4 py-2" href={href}>{link.platform}</a>
                  ) : null;
                })
              : null}
          </nav>
        </header>

        {on.has("ABOUT") ? (
          <Block tone={BLOCK.about} title="About">
            <p className="whitespace-pre-line text-lg">{profile.bio}</p>
          </Block>
        ) : null}

        {on.has("EXPERIENCE") && data.experiences.length > 0 ? (
          <Block tone={BLOCK.experience} title="Experience">
            {data.experiences.map((item) => (
              <div key={item.id} className="space-y-1">
                <p className="text-xl font-bold">{item.jobTitle} · {item.company}</p>
                <p className="text-sm font-medium opacity-75">
                  {formatMonth(item.startDate)} – {item.current ? "Present" : formatMonth(item.endDate)}
                  {item.location ? ` · ${item.location}` : ""}
                </p>
                {item.description ? <p className="whitespace-pre-line">{item.description}</p> : null}
              </div>
            ))}
          </Block>
        ) : null}

        {on.has("EDUCATION") && data.educations.length > 0 ? (
          <Block tone={BLOCK.education} title="Education">
            {data.educations.map((item) => (
              <div key={item.id}>
                <p className="text-xl font-bold">{item.degree}{item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}</p>
                <p className="font-medium opacity-75">{item.institution}</p>
              </div>
            ))}
          </Block>
        ) : null}

        {on.has("SKILLS") && data.skills.length > 0 ? (
          <Block tone={BLOCK.skills} title="Skills">
            <div className="flex flex-wrap gap-2">
              {data.skills.map((skill) => (
                <span key={skill.id} className="rounded-full bg-white px-3 py-1 text-sm font-semibold">{skill.name}</span>
              ))}
            </div>
          </Block>
        ) : null}

        {on.has("PROJECTS") && data.projects.length > 0 ? (
          <Block tone={BLOCK.projects} title="Projects">
            {data.projects.map((item) => {
              const href = safeHref(item.projectUrl);
              return (
                <div key={item.id} className="space-y-1">
                  <p className="text-xl font-bold">
                    {href ? <a className="underline decoration-4" href={href}>{item.title}</a> : item.title}
                  </p>
                  <p>{item.summary}</p>
                </div>
              );
            })}
          </Block>
        ) : null}

        {on.has("CERTIFICATIONS") && data.certifications.length > 0 ? (
          <Block tone={BLOCK.certifications} title="Certifications">
            {data.certifications.map((item) => {
              const href = safeHref(item.verificationUrl);
              return (
                <p key={item.id} className="font-medium">
                  {item.name} · {item.issuer}
                  {href ? <> · <a className="underline decoration-2" href={href}>Verify</a></> : null}
                </p>
              );
            })}
          </Block>
        ) : null}

        {on.has("SERVICES") && data.services.length > 0 ? (
          <Block tone={BLOCK.services} title="Services">
            {data.services.map((item) => {
              const href = safeHref(item.ctaUrl);
              return (
                <div key={item.id} className="space-y-1">
                  <p className="text-xl font-bold">
                    {item.title}{item.startingPrice ? ` · ${item.startingPrice}` : ""}
                  </p>
                  {item.description ? <p className="whitespace-pre-line">{item.description}</p> : null}
                  {href && item.ctaLabel ? <a className="font-semibold underline decoration-2" href={href}>{item.ctaLabel}</a> : null}
                </div>
              );
            })}
          </Block>
        ) : null}

        {on.has("TESTIMONIALS") && data.testimonials.length > 0 ? (
          <Block tone={BLOCK.testimonials} title="Testimonials">
            {data.testimonials.map((item) => (
              <figure key={item.id} className="space-y-1">
                <blockquote className="whitespace-pre-line text-xl font-semibold">&ldquo;{item.quote}&rdquo;</blockquote>
                <figcaption className="text-sm font-medium opacity-75">
                  {[item.clientName, item.clientRole, item.company].filter(Boolean).join(" · ")}
                </figcaption>
              </figure>
            ))}
          </Block>
        ) : null}

        {on.has("PUBLICATIONS") && data.publications.length > 0 ? (
          <Block tone={BLOCK.publications} title="Publications">
            {data.publications.map((item) => {
              const href = safeHref(item.url);
              return (
                <div key={item.id}>
                  <p className="text-xl font-bold">
                    {href ? <a className="underline decoration-4" href={href}>{item.title}</a> : item.title}
                  </p>
                  <p className="font-medium opacity-75">{[item.venue, formatMonth(item.publishedOn)].filter(Boolean).join(" · ")}</p>
                </div>
              );
            })}
          </Block>
        ) : null}

        {on.has("AWARDS") && data.awards.length > 0 ? (
          <Block tone={BLOCK.awards} title="Awards">
            {data.awards.map((item) => (
              <p key={item.id} className="font-medium">
                {item.title}
                {item.issuer ? ` · ${item.issuer}` : ""}
                {formatMonth(item.awardedOn) ? ` · ${formatMonth(item.awardedOn)}` : ""}
              </p>
            ))}
          </Block>
        ) : null}
      </div>
    </div>
  );
}

function Block({ tone, title, children }: { tone: string; title: string; children: React.ReactNode }) {
  return (
    <section className={`space-y-4 rounded-3xl p-8 ${tone}`}>
      <h2 className="text-3xl font-black uppercase tracking-tight">{title}</h2>
      {children}
    </section>
  );
}
