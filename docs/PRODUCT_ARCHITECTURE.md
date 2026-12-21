# iProTracks product architecture notes

## Product direction
iProTracks is the online learning and academic delivery foundation of IPPN Global Academy. The learner journey is: discover a pathway → enrol → complete structured lessons → complete module assessments and practical work → submit the final project → demonstrate competence → earn a verifiable certificate → build a skills portfolio.

## Catalogue model
The public catalogue presents four programme families:
- `core_course`: main structured IPPN courses; available at launch.
- `short_course`: focused, shorter learning experiences; available at launch.
- `future_academic`: future academic programmes; Coming Soon until explicitly opened.
- `practical_vocational`: physical / centre-based vocational training; Coming Soon until centres, trainers, attendance and practical assessment workflows are ready.

Keep programme family separate from subject area (e.g. Technology, Business, Creative). Keep programme family separate from availability state (available, coming_soon, enrolment_closed, in_development). The current `courses.category` field is already used as a subject-area label; do not overload it with programme-family or earning statuses. A dedicated, constrained `programme_type` and `availability_status` model can be introduced in a reviewed database migration when authoring and catalogue workflows are ready. Do not apply schema changes without explicit approval.

## Future Learn-to-Earn integration boundary
Learn-to-Earn (IL2E) is intentionally out of launch scope. Do not show earning balances, Study Coins, referrals, ambassador rewards, cash-out or payout flows in the current learner interface.

Keep the LMS as the source of truth for learning events and expose a clean, versioned integration boundary later. The future IL2E service should consume verified events such as:
- course enrolment confirmed;
- lesson/module completion recorded;
- assessment passed;
- final project approved;
- certificate issued;
- approved learning challenge completed.

The future rewards service should own reward rules, eligibility, ledger entries, coin balances, referrals, redemption and any payout workflows. Never calculate or store a spendable balance in the browser. Rewards must be idempotent, auditable and independently reversible; duplicate event delivery must not issue duplicate rewards. A learner's academic result must never depend on earning activity.

Suggested future event envelope: `event_id`, `event_type`, `user_id`, `course_id`, `source_record_id`, `occurred_at`, `schema_version`, and minimal metadata. Use a server-side outbox or equivalent reliable delivery pattern when the feature is approved. Do not add these tables, endpoints or UI before the post-launch IL2E phase.

## Future hybrid vocational delivery
Vocational programmes need a distinct delivery model rather than pretending every course is fully online: approved training centre, location, trainer, session timetable, attendance, practical evidence, trainer rubric/assessment, moderation and certificate eligibility. Keep these pathways Coming Soon until those operational controls exist.

## Launch scope
Prioritize the reliable online learner journey, academic review, module-by-module assessment, final project grading, certificate eligibility, responsive learner experience and course authoring. The public catalogue can show upcoming programme families without enabling enrolment for them.
