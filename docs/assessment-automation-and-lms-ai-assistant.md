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

## Not yet complete
This file is a specification/backlog only. It does not represent implementation or test completion.
