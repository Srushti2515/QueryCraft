
import { useState } from 'react';
import {
  Trophy,
  Flame,
  Target,
  BookOpen,
  Code2,
  Star,
  LockKeyhole,
  CheckCircle2,
  Award,
  Zap,
  Medal,
  Crown,
  Sparkles,
} from 'lucide-react';

const achievements = [
  {
    id: 1,
    title: 'First Query',
    description: 'Successfully solve your first SQL question.',
    icon: Code2,
    category: 'Practice',
    unlocked: true,
    progress: 100,
    date: 'Nov 20, 2026',
    reward: '10 XP',
  },
  {
    id: 2,
    title: 'SQL Explorer',
    description: 'Complete 10 SQL practice questions.',
    icon: Target,
    category: 'Practice',
    unlocked: true,
    progress: 100,
    date: 'Nov 23, 2026',
    reward: '25 XP',
  },
  {
    id: 3,
    title: 'Quick Learner',
    description: 'Complete your first SQL course.',
    icon: BookOpen,
    category: 'Learning',
    unlocked: true,
    progress: 100,
    date: 'Nov 25, 2026',
    reward: '30 XP',
  },
  {
    id: 4,
    title: 'Consistency Champ',
    description: 'Practice SQL for 7 consecutive days.',
    icon: Flame,
    category: 'Consistency',
    unlocked: true,
    progress: 100,
    date: 'Nov 28, 2026',
    reward: '40 XP',
  },
  {
    id: 5,
    title: 'Query Master',
    description: 'Solve 50 SQL practice questions.',
    icon: Medal,
    category: 'Practice',
    unlocked: false,
    progress: 68,
    current: 34,
    target: 50,
    reward: '75 XP',
  },
  {
    id: 6,
    title: 'Perfect Accuracy',
    description: 'Achieve 90% accuracy in SQL challenges.',
    icon: Star,
    category: 'Performance',
    unlocked: false,
    progress: 78,
    current: 78,
    target: 90,
    reward: '100 XP',
  },
  {
    id: 7,
    title: 'Course Champion',
    description: 'Complete 5 SQL learning courses.',
    icon: Crown,
    category: 'Learning',
    unlocked: false,
    progress: 40,
    current: 2,
    target: 5,
    reward: '100 XP',
  },
  {
    id: 8,
    title: '30-Day Streak',
    description: 'Practice SQL for 30 consecutive days.',
    icon: Zap,
    category: 'Consistency',
    unlocked: false,
    progress: 20,
    current: 6,
    target: 30,
    reward: '150 XP',
  },
];

const milestones = [
  { title: 'First SQL query solved', completed: true },
  { title: 'Complete 10 practice questions', completed: true },
  { title: 'Complete your first course', completed: true },
  { title: 'Maintain a 7-day streak', completed: true },
  { title: 'Solve 50 SQL questions', completed: false },
];

function Achievements({ isDark = false }) {
  const [filter, setFilter] = useState('All');

  const theme = isDark
    ? {
        page: 'bg-[#101A24] text-[#E8EEF3]',
        card: 'bg-[#172431] border-[#293846]',
        muted: 'text-[#9AAAB8]',
        track: 'bg-[#30404E]',
        secondary: 'bg-[#223443]',
      }
    : {
        page: 'bg-[#F4F6F8] text-[#19324D]',
        card: 'bg-white border-[#E1E7EC]',
        muted: 'text-[#718096]',
        track: 'bg-[#E9EEF2]',
        secondary: 'bg-[#EDF2F5]',
      };

  const unlocked = achievements.filter((item) => item.unlocked);
  const locked = achievements.filter((item) => !item.unlocked);

  const filteredAchievements =
    filter === 'All'
      ? achievements
      : filter === 'Unlocked'
      ? unlocked
      : locked;

  return (
    <div className={`min-h-screen p-4 sm:p-6 lg:p-8 ${theme.page}`}>
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Header */}
        <div>
          <div className="flex items-center gap-2">
            <Trophy size={25} className="text-[#D6A65D]" />
            <h1 className="text-2xl font-bold">Achievements</h1>
          </div>
          <p className={`mt-2 text-sm ${theme.muted}`}>
            Celebrate your progress and unlock rewards as you master SQL.
          </p>
        </div>

        {/* Achievement banner */}
        <section className="relative overflow-hidden rounded-2xl bg-[#19324D] p-6 text-white sm:p-8">
          <div className="absolute -right-8 -top-10 opacity-10">
            <Trophy size={190} />
          </div>

          <div className="relative z-10 max-w-xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
              <Sparkles size={25} className="text-[#E8BD73]" />
            </div>
            <p className="text-sm text-[#D6E1EA]">Your learning journey</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Every query brings you closer to mastery.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#D6E1EA]">
              Keep learning, practising and completing challenges to earn new achievements.
            </p>
          </div>
        </section>

        {/* Stats */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            icon={<Trophy size={20} />}
            label="Total Badges"
            value={achievements.length}
            color="#D6A65D"
            theme={theme}
          />
          <SummaryCard
            icon={<CheckCircle2 size={20} />}
            label="Unlocked"
            value={unlocked.length}
            color="#2F7D78"
            theme={theme}
          />
          <SummaryCard
            icon={<LockKeyhole size={20} />}
            label="Locked"
            value={locked.length}
            color="#477DA8"
            theme={theme}
          />
          <SummaryCard
            icon={<Star size={20} />}
            label="XP Earned"
            value="105"
            color="#8B7DB8"
            theme={theme}
          />
        </section>

        {/* Overall achievement progress */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Achievement Collection</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                Your badge collection progress
              </p>
            </div>
            <Award size={25} className="text-[#D6A65D]" />
          </div>

          <div className="mt-5 flex items-center justify-between text-sm">
            <span className={theme.muted}>Badges unlocked</span>
            <span className="font-bold">{unlocked.length}/{achievements.length}</span>
          </div>

          <div className={`mt-2 h-2.5 overflow-hidden rounded-full ${theme.track}`}>
            <div
              className="h-full rounded-full bg-[#2F7D78]"
              style={{ width: `${(unlocked.length / achievements.length) * 100}%` }}
            />
          </div>
        </section>

        {/* Filters */}
        <section>
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Your Achievements</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                Explore your earned and upcoming badges.
              </p>
            </div>

            <div className="flex gap-2">
              {['All', 'Unlocked', 'Locked'].map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    filter === item
                      ? 'bg-[#19324D] text-white'
                      : `${theme.secondary} ${theme.muted}`
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filteredAchievements.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-5 transition hover:-translate-y-1 hover:shadow-md ${theme.card}`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                        item.unlocked
                          ? 'bg-[#D6A65D]/15 text-[#C1944D]'
                          : theme.secondary + ' ' + theme.muted
                      }`}
                    >
                      <Icon size={27} />
                    </div>

                    {item.unlocked ? (
                      <CheckCircle2 size={19} className="text-[#2F7D78]" />
                    ) : (
                      <LockKeyhole size={18} className={theme.muted} />
                    )}
                  </div>

                  <div className="mt-5">
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${theme.muted}`}>
                      {item.category}
                    </span>
                    <h3 className="mt-1 font-bold">{item.title}</h3>
                    <p className={`mt-2 min-h-10 text-xs leading-5 ${theme.muted}`}>
                      {item.description}
                    </p>
                  </div>

                  {item.unlocked ? (
                    <div className="mt-5 border-t border-dashed border-gray-300 pt-3">
                      <p className="text-xs font-semibold text-[#2F7D78]">
                        Unlocked
                      </p>
                      <div className="mt-1 flex justify-between gap-2">
                        <span className={`text-[11px] ${theme.muted}`}>
                          {item.date}
                        </span>
                        <span className="text-xs font-bold text-[#D6A65D]">
                          {item.reward}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 border-t border-dashed border-gray-300 pt-3">
                      <div className="flex justify-between text-xs">
                        <span className={theme.muted}>Progress</span>
                        <span className="font-bold">{item.progress}%</span>
                      </div>
                      <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${theme.track}`}>
                        <div
                          className="h-full rounded-full bg-[#D6A65D]"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <div className="mt-2 flex justify-between">
                        <span className={`text-[10px] ${theme.muted}`}>
                          {item.current}/{item.target} completed
                        </span>
                        <span className="text-xs font-bold text-[#D6A65D]">
                          {item.reward}
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Milestones */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#2F7D78]/10 p-3 text-[#2F7D78]">
              <Target size={22} />
            </div>
            <div>
              <h2 className="font-bold">Learning Milestones</h2>
              <p className={`mt-1 text-xs ${theme.muted}`}>
                Important steps in your SQL learning journey.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {milestones.map((milestone, index) => (
              <div key={milestone.title} className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    milestone.completed
                      ? 'bg-[#2F7D78]/15 text-[#2F7D78]'
                      : `${theme.secondary} ${theme.muted}`
                  }`}
                >
                  {milestone.completed ? (
                    <CheckCircle2 size={17} />
                  ) : (
                    <span className="text-xs font-bold">{index + 1}</span>
                  )}
                </div>
                <p className={`flex-1 text-sm ${milestone.completed ? 'font-medium' : theme.muted}`}>
                  {milestone.title}
                </p>
                <span className={`text-xs font-semibold ${milestone.completed ? 'text-[#2F7D78]' : theme.muted}`}>
                  {milestone.completed ? 'Completed' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Streak */}
        <section className={`flex flex-col justify-between gap-5 rounded-2xl border p-5 sm:flex-row sm:items-center sm:p-6 ${theme.card}`}>
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-orange-500/10 p-4 text-orange-500">
              <Flame size={30} />
            </div>
            <div>
              <h2 className="font-bold">Learning Streak</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                Build a daily habit of practising SQL.
              </p>
            </div>
          </div>
          <div className="flex gap-8">
            <div>
              <p className="text-2xl font-bold">6 days</p>
              <p className={`text-xs ${theme.muted}`}>Current streak</p>
            </div>
            <div>
              <p className="text-2xl font-bold">12 days</p>
              <p className={`text-xs ${theme.muted}`}>Longest streak</p>
            </div>
          </div>
        </section>

        <p className={`pb-3 text-center text-xs ${theme.muted}`}>
          QueryCraft · Learn SQL. Practice. Achieve.
          <br />
          Achievement information shown here is sample demo data.
        </p>
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, color, theme }) {
  return (
    <div className={`rounded-2xl border p-5 ${theme.card}`}>
      <div
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}20`, color }}
      >
        {icon}
      </div>
      <p className={`text-sm ${theme.muted}`}>{label}</p>
      <h3 className="mt-1 text-2xl font-bold">{value}</h3>
    </div>
  );
}

export default Achievements;
