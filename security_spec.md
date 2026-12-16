# Kestrel Firestore Security Specification

## Data Invariants
1. **Strict Identity Ownership**: Every user-owned document (`users`, `enrollments`, `project_submissions`, `certificates`, `workspaces`, `tutor_sessions`, `activity_logs`) must bind its `userId` / `uid` to `request.auth.uid` on creation and keep it immutable across updates.
2. **No Self-Assigned Privileges**: A learner creating `/users/{userId}` must have `role == 'student'`. Only an existing trusted admin (`isAdmin()`) may alter `role` or write to `/admins/{adminUid}`, `/custom_courses/{courseId}`, or `/custom_projects/{projectId}`.
3. **Verified Identity for Mutations**: All authenticated writes require `request.auth.token.email_verified == true`.
4. **PII Isolation**: `/users/{userId}` contains `email` and is strictly readable only by the owner (`isOwner(userId)`) or `isAdmin()`. Public verification of `/certificates/{certificateId}` is restricted to `get` (single document by verification code) and omits all PII (`email`, phone, address).
5. **Temporal Integrity**: `createdAt`, `updatedAt`, `issuedAt`, and `grantedAt` must strictly equal `request.time`.
6. **Terminal State Locking**: Once an `Enrollment` reaches `status == 'completed'` or a `ProjectSubmission` reaches `status == 'submitted'`, non-admin updates cannot regress terminal status.
7. **Bounded Arrays & Payloads**: Every string enforces `.size()` limits, every ID validates `isValidId()`, and every array enforces a strict `.size() <= MAX` bound.
8. **Subject Curriculum Docs Master Gate & Draft Isolation**: Only `isAdmin()` may create, update, or delete `/subject_docs/{subjectId}` and `/subject_docs/{subjectId}/topics/{topicId}`. Non-admins may only read documents whose `status == 'published'` (enforced via `existing().status == 'published'` on `subject_docs` and parent `get(...)` Master Gate on `topics`). Creating a topic requires `existsAfter(...)` on the parent `subject_docs/{subjectId}` document to prevent orphans.

## The "Dirty Dozen+" Adversarial Payloads
1. **Self-Admin Escalation**: Creating `/users/u1` with `role: "admin"` -> DENIED.
2. **Shadow Field Injection**: Updating `/users/u1` with extra ghost key `isVerified: true` -> DENIED.
3. **Spoofed Admin Email**: Request with `email: "nadesh.rajvardhan@gmail.com"` and `email_verified: false` -> DENIED.
4. **Cross-User PII Read**: User `u2` calling `get` on `/users/u1` -> DENIED.
5. **Unscoped Collection Scraping**: User `u2` calling `list` on `/enrollments` without `userId == 'u2'` -> DENIED.
6. **Forged Certificate Score**: Creating `/certificates/CERT-1` with `score: 40` (below passing score 70) -> DENIED.
7. **Certificate Immutability Violation**: Student updating an issued `/certificates/CERT-1` score from 75 to 100 -> DENIED.
8. **ID Poisoning**: Creating `/workspaces/<200-char-invalid-chars>` -> DENIED.
9. **Client Timestamp Forgery**: Creating `/enrollments/e1` with backdated `createdAt` != `request.time` -> DENIED.
10. **Terminal State Regression**: Re-opening a submitted project submission (`status: "submitted"` -> `"draft"`) as student -> DENIED.
11. **Unbounded Array Exhaustion**: Saving 100 items in `completedLessons` (limit 50) -> DENIED.
12. **Unauthorized Course Creation**: Student creating a document in `/custom_courses/c1` -> DENIED.
13. **Unauthorized Subject Doc Write**: Student creating `/subject_docs/python` -> DENIED.
14. **Draft Subject Doc Scraping**: Unauthenticated user or student reading a `status: "draft"` `/subject_docs/secret-draft` or its `/topics/t1` -> DENIED.
15. **Orphaned Subject Topic Creation**: Admin creating `/subject_docs/nonexistent/topics/t1` without parent document -> DENIED.
