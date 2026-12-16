import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  BookOpen,
  Layers,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import type { Difficulty, UserProfile, UserRole } from '../types';

export function AdminPage() {
  const {
    authReady,
    user,
    isAdmin,
    isOwner,
    courses,
    createCustomCourse,
    deleteCustomCourse,
    fetchAllUsersAdmin,
    updateUserRoleAdmin,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'courses' | 'users'>('overview');
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  // Course creation form
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cCat, setCCat] = useState('Python');
  const [cTech, setCTech] = useState('Python');
  const [cDiff, setCDiff] = useState<Difficulty>('Beginner');
  const [cHours, setCHours] = useState(4);
  const [cInstructor, setCInstructor] = useState('tech.com Faculty');
  const [cLessons, setCLessons] = useState(6);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      setLoadingUsers(true);
      fetchAllUsersAdmin()
        .then(setUsersList)
        .catch(() => {})
        .finally(() => setLoadingUsers(false));
    }
  }, [isAdmin, fetchAllUsersAdmin]);

  if (!authReady) {
    return <div className="max-w-7xl mx-auto px-4 py-16 text-sm text-slate-500">Checking permissions...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Administrator access required
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This management panel is protected by role-based access control. Sign in with an authorized administrator account to manage courses and users.
        </p>
        <Link to="/dashboard" className="inline-block px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const categoryCounts = Object.entries(
    courses.reduce<Record<string, number>>((acc, c) => {
      acc[c.category] = (acc[c.category] || 0) + 1;
      return acc;
    }, {})
  ).map(([category, count]) => ({ category, count }));

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cTitle.trim().length < 2 || cDesc.trim().length < 5) {
      showToast('Please enter a valid course title and description.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await createCustomCourse({
        title: cTitle,
        description: cDesc,
        category: cCat,
        technology: cTech,
        difficulty: cDiff,
        durationHours: cHours,
        instructor: cInstructor,
        lessonsCount: cLessons,
      });
      setCTitle('');
      setCDesc('');
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to publish course.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (uid: string, role: UserRole) => {
    try {
      await updateUserRoleAdmin(uid, role);
      setUsersList((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to update user role.'), 'error');
    }
  };

  const handleDeleteCourse = async (slug: string) => {
    try {
      await deleteCustomCourse(slug);
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to delete course.'), 'error');
    }
  };

  const filteredUsers = usersList.filter(
    (u) =>
      u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const totalCatalogEnrollments = courses.reduce((s, c) => s + c.enrollmentCount, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
            Role-Protected Administration
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Admin Management Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <Link
              to="/admin/curriculum"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-700 transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              Curriculum Studio & AI Sync
            </Link>
          )}
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'courses', label: `Courses (${courses.length})` },
              { id: 'users', label: `Users (${usersList.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Registered Users</span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="font-display text-3xl font-bold tabular-nums">{usersList.length}</div>
            </div>
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Published Courses</span>
                <BookOpen className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
              </div>
              <div className="font-display text-3xl font-bold tabular-nums">{courses.length}</div>
            </div>
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-xs text-slate-500 mb-2">Catalog Enrollments</div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {totalCatalogEnrollments.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <h2 className="font-display text-lg font-bold mb-4">Courses by Category</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={categoryCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#52525233" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="#737373" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#737373" width={30} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0a0a0a',
                      border: '1px solid #262626',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Courses" fill="#B91C1C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid lg:grid-cols-12 gap-8">
          <form onSubmit={handleCreateCourse} className="lg:col-span-5 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 self-start">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              Publish New Course
            </h2>
            <input
              type="text"
              required
              placeholder="Course title"
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            />
            <textarea
              rows={3}
              required
              placeholder="Course description"
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Category"
                value={cCat}
                onChange={(e) => setCCat(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              />
              <select
                value={cTech}
                onChange={(e) => setCTech(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              >
                <option value="Python">Python</option>
                <option value="SQL">SQL</option>
                <option value="JavaScript">JavaScript</option>
                <option value="AI">AI</option>
                <option value="Machine Learning">Machine Learning</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={cDiff}
                onChange={(e) => setCDiff(e.target.value as Difficulty)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input
                type="number"
                min={1}
                max={100}
                value={cHours}
                onChange={(e) => setCHours(Number(e.target.value))}
                placeholder="Hours"
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={cLessons}
                onChange={(e) => setCLessons(Number(e.target.value))}
                placeholder="Lessons"
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <input
              type="text"
              placeholder="Instructor name"
              value={cInstructor}
              onChange={(e) => setCInstructor(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Course to Firestore'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 font-display font-bold text-base">
              Catalog Courses
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {courses.map((c) => (
                <div key={c.slug} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{c.title}</div>
                    <div className="text-xs text-slate-500">
                      {c.technology} · {c.difficulty} · {c.durationHours}h {c.isCustom ? '· Custom (Firestore)' : '· Core'}
                    </div>
                  </div>
                  {c.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(c.slug)}
                      aria-label="Delete course"
                      className="p-2 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold">Registered Accounts</h2>
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 max-w-xs w-full"
            />
          </div>
          {loadingUsers ? (
            <p className="p-6 text-sm text-slate-500">Loading users...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                    <th className="px-5 py-3 font-semibold">User</th>
                    <th className="px-5 py-3 font-semibold">Plan</th>
                    <th className="px-5 py-3 font-semibold">XP</th>
                    <th className="px-5 py-3 font-semibold">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="px-5 py-3">
                        <div className="font-medium">{u.displayName}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="px-5 py-3 uppercase text-xs font-mono">{u.plan}</td>
                      <td className="px-5 py-3 font-mono tabular-nums">{u.xp}</td>
                      <td className="px-5 py-3">
                        <select
                          aria-label={`Role for ${u.displayName}`}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.uid, e.target.value as UserRole)}
                          className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="student">Student</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
