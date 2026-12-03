
import { useState } from 'react';
import {
  BookOpen,
  Code2,
  Target,
  Clock3,
  TrendingUp,
  TrendingDown,
  Trophy,
  CheckCircle2,
  ArrowUpRight,
  Brain,
  Activity,
} from 'lucide-react';

const courseProgress = [
  { name: 'SQL Fundamentals', progress: 85, lessons: '17/20', color: '#2F7D78' },
  { name: 'SQL Joins & Relationships', progress: 60, lessons: '9/15', color: '#477DA8' },
  { name: 'Aggregate Functions', progress: 40, lessons: '4/10', color: '#D6A65D' },
  { name: 'Advanced SQL Queries', progress: 15, lessons: '3/20', color: '#8B7DB8' },
];

const weeklyData = [
  { day: 'Mon', hours: 1.5 },
  { day: 'Tue', hours: 2 },
  { day: 'Wed', hours: 0.8 },
  { day: 'Thu', hours: 2.5 },
  { day: 'Fri', hours: 1.2 },
  { day: 'Sat', hours: 3 },
  { day: 'Sun', hours: 1.8 },
];

const topics = [
  { name: 'SELECT & WHERE', score: 92, status: 'Strong' },
  { name: 'Aggregate Functions', score: 85, status: 'Strong' },
  { name: 'SQL Joins', score: 58, status: 'Improving' },
  { name: 'Subqueries', score: 35, status: 'Needs practice' },
];

function MyProgress({ isDark = false }) {
  const [period, setPeriod] = useState('Week');

  const theme = isDark
    ? {
        page: 'bg-[#101A24] text-[#E8EEF3]',
        card: 'bg-[#172431] border-[#293846]',
        muted: 'text-[#9AAAB8]',
        track: 'bg-[#30404E]',
        button: 'bg-[#253746] text-[#E8EEF3]',
      }
    : {
        page: 'bg-[#F4F6F8] text-[#19324D]',
        card: 'bg-white border-[#E1E7EC]',
        muted: 'text-[#718096]',
        track: 'bg-[#E9EEF2]',
        button: 'bg-[#E8EDF1] text-[#19324D]',
      };

  const totalHours = weeklyData.reduce((sum, item) => sum + item.hours, 0);

  return (
    <div className={`min-h-screen p-4 sm:p-6 lg:p-8 ${theme.page}`}>
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold">My Progress</h1>
          <p className={`mt-1 text-sm ${theme.muted}`}>
            Track your SQL learning journey and discover your improvements.
          </p>
        </div>

        {/* Overall progress */}
        <section className={`rounded-2xl border p-6 sm:p-7 ${theme.card}`}>
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className={`text-sm font-medium ${theme.muted}`}>
                Overall Learning Progress
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-bold">68%</span>
                <span className="text-sm font-medium text-[#2F7D78]">
                  <TrendingUp size={15} className="mr-1 inline" />
                  Learning journey
                </span>
              </div>
              <p className={`mt-2 text-sm ${theme.muted}`}>
                Keep practising to complete your SQL learning goals.
              </p>
            </div>

            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full"
              style={{
                background: 'conic-gradient(#2F7D78 68%, #DCE5E9 68%)',
              }}
            >
              <div className={`flex h-[76px] w-[76px] items-center justify-center rounded-full text-xl font-bold ${isDark ? 'bg-[#172431]' : 'bg-white'}`}>
                68%
              </div>
            </div>
          </div>

          <div className={`mt-6 h-2.5 overflow-hidden rounded-full ${theme.track}`}>
            <div className="h-full rounded-full bg-[#2F7D78]" style={{ width: '68%' }} />
          </div>
        </section>

        {/* Statistics */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={<BookOpen size={20} />}
            title="Courses Completed"
            value="2"
            description="Out of 6 courses"
            accent="#2F7D78"
            theme={theme}
          />
          <StatCard
            icon={<Code2 size={20} />}
            title="Questions Solved"
            value="124"
            description="SQL practice questions"
            accent="#477DA8"
            theme={theme}
          />
          <StatCard
            icon={<Target size={20} />}
            title="Accuracy Rate"
            value="78%"
            description="Correct answers"
            accent="#D6A65D"
            theme={theme}
          />
          <StatCard
            icon={<Clock3 size={20} />}
            title="Learning Hours"
            value="32.5"
            description="Total study time"
            accent="#8B7DB8"
            theme={theme}
          />
        </section>

        {/* Course progress */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Course Progress</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                Track your progress in each SQL course.
              </p>
            </div>
            <BookOpen className={theme.muted} size={22} />
          </div>

          <div className="space-y-6">
            {courseProgress.map((course) => (
              <div key={course.name}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{course.name}</p>
                    <p className={`mt-1 text-xs ${theme.muted}`}>
                      {course.lessons} lessons completed
                    </p>
                  </div>
                  <span className="text-sm font-bold">{course.progress}%</span>
                </div>

                <div className={`h-2 overflow-hidden rounded-full ${theme.track}`}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${course.progress}%`,
                      backgroundColor: course.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Weekly activity */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Learning Activity</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                Understand how much time you spend learning.
              </p>
            </div>

            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className={`rounded-lg border-0 px-3 py-2 text-sm outline-none ${theme.button}`}
            >
              <option>Week</option>
              <option>Month</option>
            </select>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-3xl font-bold">
              {period === 'Week' ? totalHours.toFixed(1) : '32.5'}
            </span>
            <span className={`text-sm ${theme.muted}`}>
              Hours studied this {period.toLowerCase()}
            </span>
          </div>

          <div className="mt-7 flex h-48 items-end justify-between gap-2 sm:gap-5">
            {weeklyData.map((item) => (
              <div key={item.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className={`text-[10px] ${theme.muted}`}>
                  {item.hours}h
                </span>
                <div className={`flex h-32 w-full max-w-12 items-end overflow-hidden rounded-t-lg ${theme.track}`}>
                  <div
                    className="w-full rounded-t-lg bg-[#2F7D78] transition-all"
                    style={{ height: `${(item.hours / 3) * 100}%` }}
                  />
                </div>
                <span className={`text-xs ${theme.muted}`}>{item.day}</span>
              </div>
            ))}
          </div>
          <p className={`mt-4 text-xs ${theme.muted}`}>
            Weekly chart shown as sample data. Monthly selection currently displays a sample total.
          </p>
        </section>

        {/* Topic performance */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Topic Performance</h2>
            <p className={`mt-1 text-sm ${theme.muted}`}>
              Identify your strong topics and areas that need more practice.
            </p>
          </div>

          <div className="space-y-5">
            {topics.map((topic) => (
              <div key={topic.name}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">{topic.name}</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${theme.muted}`}>{topic.status}</span>
                    <span className="text-sm font-bold">{topic.score}%</span>
                  </div>
                </div>

                <div className={`h-2 overflow-hidden rounded-full ${theme.track}`}>
                  <div
                    className={`h-full rounded-full ${
                      topic.score >= 80
                        ? 'bg-[#2F7D78]'
                        : topic.score >= 50
                        ? 'bg-[#D6A65D]'
                        : 'bg-[#C77D70]'
                    }`}
                    style={{ width: `${topic.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Improvement suggestions */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#D6A65D]/15 p-3 text-[#B58A48]">
              <Brain size={22} />
            </div>
            <div>
              <h2 className="font-semibold">Areas to Improve</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                Your sample performance suggests focusing on these topics:
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {['Subqueries', 'SQL Joins'].map((topic) => (
              <div key={topic} className={`flex items-center justify-between rounded-xl p-4 ${isDark ? 'bg-[#101A24]' : 'bg-[#F4F6F8]'}`}>
                <div>
                  <p className="text-sm font-semibold">{topic}</p>
                  <p className={`mt-1 text-xs ${theme.muted}`}>
                    Recommended for revision
                  </p>
                </div>
                <ArrowUpRight size={18} className="text-[#2F7D78]" />
              </div>
            ))}
          </div>
        </section>

        <p className={`text-center text-xs ${theme.muted}`}>
          QueryCraft · Learn SQL. Practice. Improve.
          <br />
          All statistics are illustrative demo data until backend integration.
        </p>

      </div>
    </div>
  );
}

function StatCard({ icon, title, value, description, accent, theme }) {
  return (
    <div className={`rounded-2xl border p-5 ${theme.card}`}>
      <div
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${accent}20`, color: accent }}
      >
        {icon}
      </div>
      <p className={`text-sm ${theme.muted}`}>{title}</p>
      <h3 className="mt-1 text-2xl font-bold">{value}</h3>
      <p className={`mt-1 text-xs ${theme.muted}`}>{description}</p>
    </div>
  );
}

export default MyProgress;
