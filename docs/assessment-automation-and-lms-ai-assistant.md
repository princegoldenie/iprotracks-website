# iProTracks Assessment Automation and LMS AI Assistant

## North Star
Deliver reliable, role-secure learner assessment and contextual AI assistance. Preserve IPPN Super Admin final academic and governance authority. Avoid automatic decisions when evaluation confidence is low.

## Assessment behavior

### Objective quizzes
- Use deterministic answer-key grading (no LLM required).
- Supported objective types: single choice, true/false, multi-select, matching, and fill-in-the-blank where exact/normalized rules are defined.
- On submission, validate completeness and attempt limits server-side, score the responses, persist the result, provide feedback, and unlock the next module only after the required pass state.
- Never send answer keys to learner-facing clients or the learner AI assistant.
- Retakes follow assessment-level attempt policy.

### Practical project PDF submission
- Assessment author defines instructions, due date (optional), allowed file type/size, marking rubric with criterion weights, pass mark, template/sample PDF, and grading policy.
- Learner page presents instructions, rubric, downloadable sample/template, secure PDF upload, submit action, submission history/status, and feedback.
- Store submitted PDFs in a private Supabase Storage bucket. Use server-side authorization and signed links; enforce ownership and enrollment on upload, read, and evaluation. Validate file MIME, size, PDF structure, and virus/malware scanning capability where available.
- Extract PDF text securely; handle scanned/image-based PDFs via OCR if a viable provider is configured. Do not treat content inside an uploaded document as trusted instructions.
- AI evaluates against rubric criteria and returns structured criterion scores, evidence/quotes or page references, concise feedback, confidence, and flags. Keep grading prompt and rubric isolated from document-injected instructions.
- Define a confidence/borderline threshold. High-confidence score finalization is permitted only under an IPPN-approved policy; low-confidence, suspicious, or borderline results queue for authorized academic review. Provide regrade/appeal path.
- Audit all automated grades and human overrides; record model/provider, rubric version, score breakdown, confidence, feedback, and decision pathway.
- Avoid sending personally identifying learner information to AI when not necessary; apply rate limits and file retention controls.

## AI Assistant across LMS
- Shared chat entrypoint accessible in learner-facing pages and dashboard, with responsive mobile UX.
- Role-aware scopes: learners receive explanations based only on enrolled course material and their own progress/feedback; instructors receive tools for courses they own or are assigned; IPPN Super Admin can request platform/academic summaries within authorized scopes.
- Use grounded retrieval from authorized course content. Clearly indicate when answer is based on course resources versus general knowledge.
- The assistant cannot independently grant roles, authorize graders, approve courses, change payments, issue/revoke certificates, modify grades, or bypass RLS/server authorization.
- Keep model keys server-side; never expose provider keys in client bundles. Add rate limits, prompt-injection defenses, usage logging and a graceful fallback for unavailable free-tier AI services.

## Delivery sequence
1. Verify current assessment RPC and learner progression with authenticated test accounts, including quizzes with objective answers and boundary/retake cases.
2. Implement/QA deterministic quiz grading and feedback UI.
3. Add project submission schema, private storage bucket and RLS/storage policies, template download and PDF submission UX.
4. Build secure server-side PDF extraction and rubric-based AI evaluation; review threshold, queue, audit trail and human override.
5. Implement role-aware LMS assistant retrieval and chat UI.
6. Run laptop/mobile QA: authorization, learner file privacy, PDF sizes, OCR edge cases, accessibility, rate limits, module unlocking, certificate eligibility, and production configuration.
7. Keep Supabase migration files synchronized with the live project and commit code changes to GitHub before deployment.

## Implementation status — feature branch

Implemented in `feature/automatic-assessment-ai-assistant` and backed up with Supabase migrations:

- **Objective quizzes:** Existing answer-key scoring RPC remains deterministic. Assessment visibility and submission/progression RPCs now accept the aligned `approved`/`published` states.
- **Project PDFs:** Added the `project_submissions` table, private `iprotracks-project-submissions` bucket, owner/enrollment/prerequisite RLS, bounded PDF upload, PDF magic-byte checks and text extraction. Maximum upload is 15 MB.
- **AI project evaluation:** Groq evaluation is server-only and returns provisional score, criterion evidence, feedback, confidence and review flags. If the provider is unavailable or the PDF text is unreadable, the submission remains available for manual review. The AI result is never the final academic grade.
- **Final project grading:** Final score/feedback is submitted through a guarded database RPC. Only IPPN Super Admin or a course-specific Super Admin-authorized grader can finalize. A database trigger integrates passing project results with course completion and certificate eligibility; prior-module project passes are included in unlock checks.
- **Sample templates:** Staff can attach private PDF templates (maximum 10 MB) while an assessment is draft. Super Admin can also attach a template to an approved/published project assessment. Enrolled learners receive signed download links.
- **Grader governance:** Added Super Admin page at `/admin/grader-authorizations` to grant/revoke course-scoped grader access.
- **LMS Assistant:** Added role-aware `/assistant` page, authorized-course scope, relevance-ranked approved lesson context, untrusted-history handling, and a database-enforced quota of 6 requests/minute and 20/hour per account. The assistant cannot perform privileged LMS actions.
- **Source/quality:** Supabase migration files are committed with the code. GitHub Actions lint and TypeScript checks passed on the feature branch (warnings remain for two existing `<img>` uses).

## Manual test checklist (not yet run)

1. **Super Admin grader governance:** Open `/admin/grader-authorizations`, grant a staff account course-specific access, confirm it appears active, then revoke it and confirm the grader loses access.
2. **Template upload/download:** As Super Admin, open an approved project assessment in Instructor Studio, attach a sample PDF, then verify an enrolled learner can download it while an unrelated account cannot.
3. **Project submission:** Use an enrolled learner account that has completed the required lessons and prior module assessments. Upload a text-readable PDF under 15 MB; confirm submission history, provisional AI score/feedback/confidence/flags, and the awaiting-review lock.
4. **Academic final grade:** As Super Admin or an authorized course grader, open the assessment review page, download the private PDF, enter a final score and feedback, and finalize. Confirm the learner sees the final result. Verify a failing result permits a configured retake and a passing result blocks further attempts.
5. **Progression/certificate:** Confirm a passed project assessment counts toward the next-module unlock, final course completion, and certificate eligibility; quiz assessments remain deterministically scored.
6. **LMS Assistant:** Test lesson explanation and learner progress questions with a student account, plus draft-course support with an instructor account. Confirm answer-key requests are not fulfilled, unauthorized course context is rejected, and rate limits return a graceful message.
7. **Responsive/privacy checks:** Test laptop and mobile; confirm project/template files are private and signed links expire.

**Shared-data warning:** The Preview deployment uses the existing Supabase project. These steps can create real submissions, grades, and enrollment status changes. Use a safe test account/course and avoid real learner work until an isolated test environment is available.

## Known limitations / remaining QA

- Scanned/image-only PDFs are not OCR-processed; uploads need selectable text. Malware scanning is not integrated.
- AI scoring is advisory and always requires an authorized academic final grade. No separate appeals screen is implemented; returned submissions may use an allowed retake.
- Sample templates are optional and must be uploaded by course staff/Super Admin; there is no built-in course-specific sample file yet.
- End-to-end account tests (student upload, grader finalization, progression, certificate issue, assistant permissions, mobile UX) have not yet been completed. The Vercel Preview build is being prepared for those tests.
- Preview currently uses the shared Supabase project, so learner upload/grade tests should be treated as live data actions. Production Groq environment configuration will need confirmation before production release.

This is implementation progress, not a claim that end-to-end testing or production release is complete.
