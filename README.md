# Harvard CV Compressor (MVP)

One-page web app built with Next.js + TypeScript + Tailwind to compress long CV text into:

1. Harvard-style CV (1 page, ATS-friendly)
2. 200-character summary
3. LinkedIn About section (max 2,600 chars)
4. PDF download flow for Harvard CV

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Build

```bash
npm run build
```

## Environment variables

Create `.env.local` (optional unless using AI mode):

```bash
OPENAI_API_KEY=your_key_here
```

- **Rules mode** works without environment variables.
- **AI mode** requires `OPENAI_API_KEY`.

## PDF generation

Use the button **"Descargar PDF (Harvard)"**.

This triggers browser print mode (`window.print()`) with print CSS that hides UI and leaves only the Harvard CV content.
Then choose **Save as PDF** in the browser dialog.

## Notes

- No database in MVP.
- Input text is not persisted.
- Harvard restrictions are enforced by deterministic rules and reinforced in AI prompt mode.
