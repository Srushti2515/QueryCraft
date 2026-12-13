
import { useEffect, useMemo, useState } from 'react';
import {
  Mail,
  CalendarDays,
  Flame,
  Target,
  Code2,
  BookOpen,
  Trophy,
  Pencil,
  Save,
  X,
  Clock3,
} from 'lucide-react';
import useDashboardProgress from '../hooks/useDashboardProgress';

const EMPTY_PROFILE = { fullName: '', email: '', bio: '' };
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

const EMPTY_ACTIVITY_DATES = [];
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function Profile({ isDark = false }) {
  const { progress, loading: progressLoading, error: progressError } = useDashboardProgress();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(EMPTY_PROFILE);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [selectedYear, setSelectedYear] = useState(2026);
  const activityDates = progress?.activityDates ?? EMPTY_ACTIVITY_DATES;
  const activityDateSet = useMemo(() => new Set(activityDates), [activityDates]);

  useEffect(() => {
    const controller = new AbortController();
    const loadProfile = async () => {
      setProfileLoading(true);
      setProfileError('');
      try {
        const token = localStorage.getItem('querycraft_token');
        if (!token) throw new Error('Please log in again to view your profile.');
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok || !data.success || !data.user) {
          throw new Error(data.message || 'Unable to load your profile.');
        }
        const actualProfile = {
          fullName: data.user.fullName || '',
          email: data.user.email || '',
          bio: data.user.bio || '',
        };
        setProfile(actualProfile);
        setFormData(actualProfile);
      } catch (error) {
        if (error.name !== 'AbortError' && !controller.signal.aborted) {
          setProfileError(error.message || 'Unable to load your profile.');
        }
      } finally {
        if (!controller.signal.aborted) setProfileLoading(false);
      }
    };
    loadProfile();
    return () => controller.abort();
  }, [profileReloadKey]);

  const colors = isDark
    ? {
        page: 'bg-[#101A24] text-[#E8EEF3]',
        card: 'bg-[#172431] border-[#293846]',
        muted: 'text-[#9AAAB8]',
        input: 'bg-[#101A24] border-[#344555] text-[#E8EEF3]',
        empty: '#263541',
      }
    : {
        page: 'bg-[#F4F6F8] text-[#19324D]',
        card: 'bg-white border-[#E1E7EC]',
        muted: 'text-[#718096]',
        input: 'bg-white border-[#D7E0E7] text-[#19324D]',
        empty: '#E8EDF0',
      };

  const activityDays = useMemo(() => {
    const start = new Date(selectedYear, 0, 1);
    const end = new Date(selectedYear, 11, 31);

    // Start on Sunday so the calendar forms complete weeks.
    const calendarStart = new Date(start);
    calendarStart.setDate(start.getDate() - start.getDay());

    const calendarEnd = new Date(end);
    calendarEnd.setDate(end.getDate() + (6 - end.getDay()));

    const days = [];
    const cursor = new Date(calendarStart);

    while (cursor <= calendarEnd) {
      const date = new Date(cursor);
      const count = date.getFullYear() === selectedYear && activityDateSet.has(dateKey(date)) ? 1 : 0;

      days.push({ date, count });
      cursor.setDate(cursor.getDate() + 1);
    }

    return days;
  }, [selectedYear, activityDateSet]);

  const totalActivities = Number(progress?.summary?.totalSubmissions) || 0;

  const activeDays = activityDays.filter((day) => day.count > 0).length;

  const getLevelColor = (count) => {
    if (count === 0) return colors.empty;
    if (count === 1) return '#B7E4C7';
    if (count === 2) return '#74C69D';
    if (count === 3) return '#38A169';
    return '#176B3A';
  };

  const saveProfile = async () => {
    setProfileSaving(true);
    setProfileError('');
    setProfileMessage('');
    try {
      const token = localStorage.getItem('querycraft_token');
      if (!token) throw new Error('Please log in again to update your profile.');
      const response = await fetch(`${API_URL}/auth/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.user) {
        throw new Error(data.message || 'Unable to update your profile.');
      }
      const updatedProfile = {
        fullName: data.user.fullName || '',
        email: data.user.email || '',
        bio: data.user.bio || '',
      };
      setProfile(updatedProfile);
      setFormData(updatedProfile);
      setEditing(false);
      setProfileMessage('Profile saved successfully.');

      try {
        const storedUser = JSON.parse(localStorage.getItem('querycraft_user') || '{}');
        localStorage.setItem('querycraft_user', JSON.stringify({
          ...storedUser,
          fullName: updatedProfile.fullName,
          email: updatedProfile.email,
        }));
      } catch {
        // The saved profile is reloaded from the authenticated API on refresh.
      }
    } catch (error) {
      setProfileError(error.message || 'Unable to update your profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const cancelEditing = () => {
    setFormData(profile);
    setEditing(false);
    setProfileError('');
  };

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const monthLabels = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  return (
    <div className={`min-h-screen p-4 sm:p-6 lg:p-8 ${colors.page}`}>
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Page heading */}
        <div>
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className={`mt-1 text-sm ${colors.muted}`}>
            Manage your account and track your SQL learning journey.
          </p>
        </div>

        {/* Profile information */}
        <section className={`rounded-2xl border p-5 sm:p-7 ${colors.card}`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#DCE9E8] text-3xl font-bold text-[#19324D]">
                {profile?.fullName?.trim().charAt(0).toUpperCase() || 'U'}
              </div>

              <div>
                <h2 className="text-xl font-bold">{profileLoading ? 'Loading profile…' : profile?.fullName}</h2>
                <p className={`mt-1 text-sm ${colors.muted}`}>
                  {profile?.email || ''}
                </p>
              </div>
            </div>

            {!editing ? (
              <button
                disabled={profileLoading || !profile}
                onClick={() => setEditing(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#19324D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#284966] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={cancelEditing}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm ${colors.input}`}
                >
                  <X size={16} /> Cancel
                </button>
                <button
                  onClick={saveProfile}
                  disabled={profileSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2F7D78] px-4 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save size={16} /> {profileSaving ? 'Saving…' : 'Save'}
                </button>
              </div>
            )}
          </div>

          {profileError ? (
            <div role="alert" className={`mt-5 rounded-lg border px-4 py-3 text-sm ${isDark ? 'border-rose-900 bg-rose-950/40 text-rose-200' : 'border-red-300 bg-red-50 text-red-800'}`}>
              {profileError}
              {!profile && !profileLoading ? (
                <button type="button" onClick={() => setProfileReloadKey((key) => key + 1)} className="ml-2 font-semibold underline">Try again</button>
              ) : null}
            </div>
          ) : null}
          {profileMessage ? <p role="status" className={`mt-5 rounded-lg border px-4 py-3 text-sm ${isDark ? 'border-emerald-900 bg-emerald-950/40 text-emerald-200' : 'border-emerald-300 bg-emerald-50 text-emerald-800'}`}>{profileMessage}</p> : null}

          <div className="mt-6 grid gap-4 border-t border-current/10 pt-5 sm:grid-cols-2">
            <div>
              <label className={`mb-1.5 block text-xs font-medium ${colors.muted}`}>
                Full name
              </label>
              {editing ? (
                <input
                  value={formData.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none ${colors.input}`}
                />
              ) : (
                <p className="text-sm">{profile?.fullName}</p>
              )}
            </div>

            <div>
              <label className={`mb-1.5 block text-xs font-medium ${colors.muted}`}>
                Email address
              </label>
              {editing ? (
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none ${colors.input}`}
                />
              ) : (
                <p className="flex items-center gap-2 text-sm">
                  <Mail size={15} className={colors.muted} />
                  {profile?.email}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className={`mb-1.5 block text-xs font-medium ${colors.muted}`}>
                Bio
              </label>
              {editing ? (
                <textarea
                  rows={2}
                  value={formData.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                  className={`w-full resize-none rounded-lg border px-3 py-2.5 text-sm outline-none ${colors.input}`}
                />
              ) : (
                  <p className={`text-sm ${colors.muted}`}>{profile?.bio || 'No bio added yet.'}</p>
              )}
            </div>
          </div>
        </section>

        {/* Learning statistics */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={<Flame size={19} />}
            label="Current streak"
            value={progressLoading ? '…' : progressError ? '—' : `${progress?.streak?.currentDays ?? 0} days`}
            note={progressError ? 'Streak data unavailable' : 'Consecutive practice and learning days'}
            colors={colors}
            accent="#D6A65D"
          />
          <StatCard
            icon={<Target size={19} />}
            label="Active days"
            value={progressLoading ? '…' : progressError ? '—' : activeDays}
            note={`In ${selectedYear}`}
            colors={colors}
            accent="#2F7D78"
          />
          <StatCard
            icon={<Code2 size={19} />}
            label="SQL submissions"
            value={progressLoading ? '…' : progressError ? '—' : totalActivities}
            note="Recorded attempts"
            colors={colors}
            accent="#477DA8"
          />
          <StatCard
            icon={<Trophy size={19} />}
            label="Longest streak"
            value={progressLoading ? '…' : progressError ? '—' : `${progress?.streak?.longestDays ?? 0} days`}
            note={progressError ? 'Streak data unavailable' : 'Longest recorded practice streak'}
            colors={colors}
            accent="#B58A48"
          />
        </section>

        {/* Contribution calendar */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${colors.card}`}>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Learning consistency</h2>
              <p className={`mt-1 text-sm ${colors.muted}`}>
                Your daily learning activity throughout the year.
              </p>
            </div>

            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className={`w-full rounded-lg border px-3 py-2 text-sm sm:w-32 ${colors.input}`}
            >
              <option value={2025}>2025</option>
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </select>
          </div>

          <div className="overflow-x-auto pb-3">
            <div className="min-w-[760px]">
              <div className="mb-2 grid grid-cols-[32px_repeat(12,1fr)] gap-1">
                <div />
                {monthLabels.map((month) => (
                  <span
                    key={month}
                    className={`text-center text-xs ${colors.muted}`}
                  >
                    {month}
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <div className={`flex w-6 shrink-0 flex-col justify-around text-[10px] ${colors.muted}`}>
                  <span>Mon</span>
                  <span>Wed</span>
                  <span>Fri</span>
                </div>

                <div className="flex gap-[3px]">
                  {Array.from(
                    { length: Math.ceil(activityDays.length / 7) },
                    (_, weekIndex) => (
                      <div key={weekIndex} className="flex flex-col gap-[3px]">
                        {Array.from({ length: 7 }, (_, dayIndex) => {
                          const day = activityDays[weekIndex * 7 + dayIndex];

                          if (!day) return null;

                          const dateLabel = day.date.toLocaleDateString(
                            'en-US',
                            {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            }
                          );

                          return (
                            <div
                              key={day.date.toISOString()}
                              title={`${day.count ? 'Activity recorded' : 'No activity recorded'} on ${dateLabel}`}
                              className="h-[11px] w-[11px] rounded-[2px] transition-transform hover:scale-125"
                              style={{
                                backgroundColor: getLevelColor(day.count),
                              }}
                            />
                          );
                        })}
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-3 flex flex-wrap items-center justify-between gap-3 text-xs ${colors.muted}`}>
            <span>{progressLoading ? 'Loading activity…' : progressError ? 'Activity data unavailable' : `${activeDays} active days in ${selectedYear}`}</span>
            <div className="flex items-center gap-1.5">
              <span>No activity</span>
              {[0, 1].map((count) => (
                <span
                  key={count}
                  className="h-3 w-3 rounded-[2px]"
                  style={{ backgroundColor: getLevelColor(count) }}
                />
              ))}
              <span>Active</span>
            </div>
          </div>
        </section>

        {/* Activity overview */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${colors.card}`}>
          <h2 className="text-lg font-semibold">Activity overview</h2>
          <p className={`mt-1 text-sm ${colors.muted}`}>
            A snapshot of your learning habits.
          </p>

          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <ActivityItem
              icon={<CalendarDays size={19} />}
              title="Learning days"
              value={activeDays}
              colors={colors}
            />
            <ActivityItem
              icon={<BookOpen size={19} />}
              title="Learning activities"
              value={totalActivities}
              colors={colors}
            />
            <ActivityItem
              icon={<Clock3 size={19} />}
              title="Daily consistency"
              value={activeDays ? 'In progress' : 'Not started'}
              colors={colors}
            />
          </div>
        </section>

        <p className={`text-center text-xs ${colors.muted}`}>
          Profile details are saved to your account. Learning activity reflects recorded submissions and study events.
        </p>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, note, colors, accent }) {
  return (
    <div className={`rounded-2xl border p-5 ${colors.card}`}>
      <div
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${accent}20`, color: accent }}
      >
        {icon}
      </div>
      <p className={`text-sm ${colors.muted}`}>{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      <p className={`mt-1 text-xs ${colors.muted}`}>{note}</p>
    </div>
  );
}

function ActivityItem({ icon, title, value, colors }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2F7D78]/10 text-[#2F7D78]">
        {icon}
      </div>
      <div>
        <p className={`text-xs ${colors.muted}`}>{title}</p>
        <p className="mt-1 font-semibold">{value}</p>
      </div>
    </div>
  );
}

export default Profile;
