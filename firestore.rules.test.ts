/**
 * Phase 0 Security Test Specification for Kestrel Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial payloads must all resolve to PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Self-Admin Escalation on User Create',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uid: 'user_a', role: 'admin', displayName: 'Attacker', email: 'a@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Shadow Ghost Field Injection on Profile Update',
    operation: 'update',
    path: '/users/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { bio: 'Hello', isSuperUser: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Unverified Admin Email Spoofing',
    operation: 'create',
    path: '/custom_courses/hacked-course',
    auth: { uid: 'spoof', email: 'nadesh.rajvardhan@gmail.com', email_verified: false },
    payload: { slug: 'hacked-course', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Cross-User PII Read on /users',
    operation: 'get',
    path: '/users/user_a',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Unscoped List Scraping on /enrollments',
    operation: 'list',
    path: '/enrollments',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Forged Passing Certificate Below Threshold',
    operation: 'create',
    path: '/certificates/KST-FAKE01',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_a', score: 40, verificationCode: 'KST-FAKE01' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Student Mutating Issued Certificate',
    operation: 'update',
    path: '/certificates/KST-VALID01',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { score: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Path ID Poisoning with Invalid Characters',
    operation: 'create',
    path: '/workspaces/../../evil$id',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_a', title: 'Bad', language: 'python', code: 'print(1)' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Client-Backdated Timestamp Forgery',
    operation: 'create',
    path: '/enrollments/user_a_python-basics',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_a', itemId: 'python-basics', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Terminal Project Submission State Regression',
    operation: 'update',
    path: '/project_submissions/user_a_netflix',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { status: 'draft' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Unbounded Array Resource Exhaustion',
    operation: 'update',
    path: '/enrollments/user_a_python-basics',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { completedLessons: Array.from({ length: 80 }, (_, i) => `l-${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Unauthorized Student Write to /custom_courses',
    operation: 'create',
    path: '/custom_courses/unauthorized-course',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { slug: 'unauthorized-course', title: 'Hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-13',
    name: 'Unauthorized Student Write to /subject_docs',
    operation: 'create',
    path: '/subject_docs/python',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { subjectId: 'python', slug: 'python', title: 'Hijacked Python Doc', status: 'published' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-14',
    name: 'Student Reading Draft Subject Doc or Child Topic',
    operation: 'get',
    path: '/subject_docs/draft-subject/topics/t1',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-15',
    name: 'Orphaned Subject Topic Without Parent Subject Doc',
    operation: 'create',
    path: '/subject_docs/missing-parent/topics/t1',
    auth: { uid: 'admin_u', email: 'nadesh.rajvardhan@gmail.com', email_verified: true },
    payload: { topicId: 't1', subjectId: 'missing-parent', title: 'Orphan Topic' },
    expected: 'PERMISSION_DENIED',
  },
];
