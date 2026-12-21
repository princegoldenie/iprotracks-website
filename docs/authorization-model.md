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
