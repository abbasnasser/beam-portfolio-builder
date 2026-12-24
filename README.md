# Beam Portfolio Builder

A simple, elegant SaaS for building and publishing a professional portfolio: profile, experience, education, skills, projects, certifications, services, testimonials, contact, blog, and CV. Users pick a template, edit their content, and publish. The platform handles hosting, SSL, and custom domains.

## Stack

- Next.js (App Router) and TypeScript
- Prisma 7 with PostgreSQL
- Tailwind CSS and shadcn-style components
- Cloudflare R2 for images and generated files (private bucket, signed URLs)
- Zod for validation

## Getting started

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL and the R2 values
npm run dev
```

## Scripts

- `npm run dev`: start the development server
- `npm run build`: production build
- `npm run lint`: lint the project

## Design notes

- Content and presentation are separate. Templates render published snapshots and never query draft data.
- Every content query is scoped to the signed-in owner's site.
- Public pages never render raw HTML. Rich text is stored as structured JSON.
- Each portfolio is in one language, English or Arabic, chosen at setup.
