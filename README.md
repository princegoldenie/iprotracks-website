# IPPN iProTracks

IPPN Global Academy’s practical-learning platform. The modernization branch contains the Next.js application, Supabase-backed learning workflows, academic governance, assessments, certification, and AI-assisted course authoring.

## Technology
- Next.js App Router + TypeScript
- Supabase Auth, PostgreSQL, and Row Level Security (RLS)
- Supabase SSR/browser clients using the project publishable key
- Responsive IPPN brown, gold, cream, and dark palette
- Optional AI course generation through Gemini API or GroqCloud

## Local setup
1. Install Node.js 24.x.
2. Copy `.env.example` to `.env.local`.
3. Configure the Supabase project URL and publishable key.
4. Optionally configure one AI provider key (see below).
5. Run `npm install`.
6. Start the app with `npm run dev`.

## Environment variables

### Supabase
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — project publishable key.

The application does not require a service-role key in the browser or client code. Never expose secret keys with a `NEXT_PUBLIC_` prefix.

### AI Course Creator (optional)
- `AI_PROVIDER` — optional `groq` or `gemini`; if omitted, Groq is selected when `GROQ_API_KEY` exists, otherwise Gemini.
- `GROQ_API_KEY` — server-only GroqCloud API key.
- `GROQ_MODEL` — optional; defaults to `openai/gpt-oss-120b`.
- `GEMINI_API_KEY` — server-only Gemini API key.
- `GEMINI_MODEL` — optional; defaults to `gemini-3.8-flash`.

The AI Course Creator accepts a PDF/DOCX source (maximum 5 MB) or pasted/TXT/Markdown reference text. PDF extraction requires a selectable text layer; scanned PDFs are not OCR-processed. The uploaded original is not stored in Supabase, but extracted text is sent to the configured AI provider. Generated courses are saved as editable drafts and are never auto-published.

Provider data handling:
- Groq states customer inputs/outputs are not used to train its models; reliability/abuse logs may contain request data for up to 30 days unless Zero Data Retention is enabled. See [Groq data controls](https://console.groq.com/docs/your-data).
- Gemini unpaid/free API quota may use submitted inputs and outputs to improve Google products, and human reviewers may process them. Do not send confidential, personal, or proprietary course material through unpaid Gemini quota. See [Gemini API terms](https://ai.google.dev/gemini-api/terms).

### Password reset
- `NEXT_PUBLIC_SITE_URL` — optional base URL used for password-recovery redirects. When omitted, the app uses Vercel’s production deployment URL, then the current deployment URL, then localhost.

## Core workflows
- Learner registration and sign-in; email-based password recovery.
- Free course self-enrollment and paid course transfer-reference submission.
- Finance-admin verification and enrollment after payment approval.
- Instructor course drafts, modules, lessons, and assessment authoring.
- Academic review, course/assessment approval, and controlled publication.
- Learner progress tracking, quiz/project attempts, manual grading, certificate issuance, and public certificate verification.
- Super-admin role governance for existing member profiles. New users register through the shareable signup link and initially receive the learner role; email invitations are not yet integrated.

## Roles
- `student`
- `instructor`
- `academic_admin`
- `admin`
- `super_admin`

Super-admin role changes are protected by RLS, and a super-admin cannot demote their own account.

## Quality checks
GitHub Actions runs:
- `npm run lint`
- `npm run typecheck`
- `npm run build`

Database changes are tracked in `supabase/migrations/`. Security-definer RPCs are intentionally exposed only to the roles required by their guarded workflows; the public certificate-verification RPC returns only minimal verification details.
