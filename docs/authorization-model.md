# iProTracks authorization model

Status: implementation specification for the modernization branch. This document is not a substitute for application or database enforcement.

## Required roles

- `student`: learner access only; no course-authoring or AI course-generation access.
- `instructor`: access only to courses assigned to the instructor and the instructor workflows explicitly granted by policy. No access to iCourse Creator unless separately granted.
- `instructional_designer`: access to iCourse Creator and course-draft authoring; may prepare and edit drafts, but cannot grant roles or bypass academic review.
- `academic_admin`: academic oversight and course review/publishing workflows as defined by the academic policy.
- `admin`: operational administration, with no implicit ability to grant or modify the super-admin role.
- `super_admin`: platform-wide authority, including role assignment, user administration, settings, and all course-authoring workflows.

## iCourse Creator access policy

1. Only authenticated users with an explicitly authorized staff role may invoke iCourse Creator.
2. Students must be denied both the UI entry point and all server/API endpoints, even when they know the URL.
3. Hiding navigation is not authorization. Every server action, route handler, and data mutation must independently verify the session and role.
4. The AI provider key and privileged Supabase credentials must remain server-side.
5. Generated courses must be saved as drafts. AI generation must never publish a course or bypass the normal review process.
6. An instructor must not receive iCourse Creator access merely by being an instructor; access must be separately granted or represented by the instructional-designer role.
7. Super Admin must retain full access, with sensitive role changes and administrative actions auditable.

## Account provisioning

- Initial platform owner email: `ippnglobalacademy@gmail.com`.
- Do not create a public signup flow that can self-assign privileged roles.
- Provision the first Super Admin through a trusted server-side administrative process after verifying the email identity.
- Send a password-setup or invitation link through Supabase Auth; never set or transmit a password in chat.
- The account must not be treated as provisioned until the Auth user and matching profile role are both verified.

## Implementation and release gates

- Update the database role constraint and any role enums/types.
- Update centralized authorization helpers, server routes/actions, and UI navigation.
- Add tests proving students are denied direct API access and staff roles are granted only intended capabilities.
- Test account invitation, password setup, session, and role persistence in Preview.
- Confirm all changes are committed to this feature branch and CI passes before merging to the modernization branch.
- Do not merge to `main` or deploy Production until Preview acceptance and security checks pass.


## North Star and implementation audit (2026-12-21)

### Product North Star

iProTracks is the **IPPN Professional Learning Hub**: a practical, intelligent, outcome-driven learning platform where knowledge becomes competence, competence creates opportunity, and learning contributes to impact. It is a standalone LMS for the current phase, architected for later integration with the wider IPPN ecosystem. It is not the institutional IPPN website, a generic course-selling storefront, or an AI generator presented as the product itself.

The primary learner journey is: discover a course → enrol → learn through structured lessons → complete assessments and practical projects → demonstrate competence → earn a verifiable certificate. Authoring, AI assistance, academic review, learner support, and administration exist to make that journey reliable.

### Verified repository/database findings

- The existing LMS foundation includes course catalogue and authoring, course modules and lessons, enrolment/payment review, learner progress, assessments and grading, certificates and verification, and administrative workflows.
- The current iCourse Creator page and server action still authorize `instructor`, `academic_admin`, `admin`, and `super_admin`. This does not match the agreed rule that instructor access is not automatic.
- The live `public.profiles` role check currently permits only `student`, `instructor`, `academic_admin`, `admin`, and `super_admin`. The `instructional_designer` role is not yet provisioned in the database.
- Public signup writes only user-supplied full-name metadata; it does not accept a role field. New profiles should continue to default to `student` through the database provisioning flow.
- The owner account `ippnglobalacademy@gmail.com` was not found in `auth.users` during this audit. No invitation or account provisioning has been completed.

### Required implementation order

1. Add `instructional_designer` to the database role constraint and generated role types, without granting it academic approval or publication authority.
2. Update every relevant RLS policy for course, module, lesson, assessment, question, and answer-key authoring so an instructional designer can work on their own drafts while review/publishing permissions remain with academic staff.
3. Update all server actions and route/page guards. iCourse Creator must allow instructional designers, academic admins, admins, and super admins; it must deny students and ordinary instructors on both page loads and direct server-action calls.
4. Update the admin member-role selector and authoring workspace navigation; rename the user-facing tool consistently to **iCourse Creator**.
5. Test role-by-role access, direct URL attempts, server-action attempts, draft ownership, academic review separation, and signup role defaults in Preview.
6. Provision the initial Super Admin only through a trusted Auth invitation flow, then verify both the Auth user and matching `profiles.role` before treating setup as complete.
7. Keep Production unchanged until the Preview release gates pass and the owner explicitly approves release.

### Scope discipline

Do not prioritize unrelated ecosystem modules, social/community features, or extra AI features ahead of the core learner journey, course quality, role security, assessment integrity, and verifiable certification. AI-generated material must remain editable draft content and must never bypass academic review.


## Implementation status on feature branch (2026-12-21)

The following changes are committed on `feature/iprotracks-rbac-north-star` and are pending Preview validation:

- The iCourse Creator page and both server actions now permit only `instructional_designer`, `academic_admin`, `admin`, and `super_admin`. Ordinary instructors and students are denied even when they call the server actions directly.
- The instructor studio no longer displays the iCourse Creator link to ordinary instructors. Instructional Designers and academic/platform administrators retain the entry point.
- Instructional Designers are included in course authoring routes and actions. They can only manage courses where their own profile ID is the course author; academic administrators and platform administrators retain their existing broader oversight.
- The Super Admin member-role list and server-side role allowlist now include `instructional_designer`.
- A database migration adds the role to the profile constraint, extends existing instructor-owned RLS authoring policies for courses/modules/lessons/assessments/questions/answer keys, and protects course/lesson review audit metadata from author edits.

Important: the migration is committed but has **not** been applied to the shared Supabase project. It must be applied to an isolated Preview database and tested before any live database change. The application changes alone do not activate the new role until the migration is applied.

### Outstanding release gates

- Run lint, TypeScript, production build, and role-based security tests.
- Apply the migration only to an isolated Preview database; do not use the shared production database as a test environment.
- Verify student and ordinary instructor denial for direct URL and server-action calls; verify Instructional Designer ownership boundaries; verify Academic Admin review/publish permissions remain separate.
- Provision and verify the initial Super Admin through a trusted Auth invitation flow.
- Do not merge to the production branch or deploy Production without explicit owner approval.
