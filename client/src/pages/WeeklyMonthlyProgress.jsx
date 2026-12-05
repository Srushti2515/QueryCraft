
import { useMemo, useState } from 'react';
import {
  Clock3,
  Code2,
  Target,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Flame,
  Activity,
  BookOpen,
  ArrowUpRight,
  BarChart3,
ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const weeklyData = [
  { label: 'Mon', hours: 1.5, questions: 8 },
  { label: 'Tue', hours: 2.2, questions: 12 },
  { label: 'Wed', hours: 1.0, questions: 5 },
  { label: 'Thu', hours: 2.8, questions: 15 },
  { label: 'Fri', hours: 1.7, questions: 9 },
  { label: 'Sat', hours: 3.5, questions: 18 },
  { label: 'Sun', hours: 2.3, questions: 11 },
];

const monthlyData = [
  { label: 'Week 1', hours: 8, questions: 32 },
  { label: 'Week 2', hours: 12, questions: 48 },
  { label: 'Week 3', hours: 10, questions: 42 },
  { label: 'Week 4', hours: 15, questions: 65 },
];

const topicData = [
  { name: 'SELECT & WHERE', accuracy: 94 },
  { name: 'Aggregate Functions', accuracy: 86 },
  { name: 'SQL Joins', accuracy: 72 },
  { name: 'Subqueries', accuracy: 48 },
  { name: 'Advanced Queries', accuracy: 35 },
];

function WeeklyMonthlyProgress({ isDark = false }) {
  const [period, setPeriod] = useState('Week');
  const [metric, setMetric] = useState('hours');
  const [showCalendar, setShowCalendar] = useState(false);

  const theme = isDark
    ? {
        page: 'bg-[#101A24] text-[#E8EEF3]',
        card: 'bg-[#172431] border-[#293846]',
        muted: 'text-[#9AAAB8]',
        track: 'bg-[#30404E]',
        secondary: 'bg-[#223443]',
        border: 'border-[#293846]',
      }
    : {
        page: 'bg-[#F4F6F8] text-[#19324D]',
        card: 'bg-white border-[#E1E7EC]',
        muted: 'text-[#718096]',
        track: 'bg-[#E9EEF2]',
        secondary: 'bg-[#EDF2F5]',
        border: 'border-[#E1E7EC]',
      };

  const data = period === 'Week' ? weeklyData : monthlyData;

  const totals = useMemo(() => {
    const hours = data.reduce((sum, item) => sum + item.hours, 0);
    const questions = data.reduce((sum, item) => sum + item.questions, 0);

    return { hours, questions };
  }, [data]);

  const maxValue = Math.max(
    ...data.map((item) => item[metric]),
    1
  );

  const formatValue = (value) =>
    metric === 'hours' ? `${value}h` : value;

  return (
    <div className={`min-h-screen p-4 sm:p-6 lg:p-8 ${theme.page}`}>
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 size={25} className="text-[#2F7D78]" />
              <h1 className="text-2xl font-bold">
                Weekly / Monthly Progress
              </h1>
            </div>
            <p className={`mt-2 text-sm ${theme.muted}`}>
              Analyse your learning habits and track your SQL performance.
            </p>
          </div>

          {/* Period selector */}
          <div className={`flex w-fit rounded-xl p-1 ${theme.secondary}`}>
            {['Week', 'Month'].map((item) => (
              <button
                key={item}
                onClick={() => setPeriod(item)}
                className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                  period === item
                    ? 'bg-[#19324D] text-white shadow-sm'
                    : theme.muted
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Report period */}
        {/* Expandable Weekly Report */}
<button
  onClick={() => setShowCalendar(!showCalendar)}
  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition hover:border-[#2F7D78] ${theme.card}`}
>
  <div className="flex items-center gap-3">
    <div className="rounded-lg bg-[#2F7D78]/10 p-2.5 text-[#2F7D78]">
      <CalendarDays size={21} />
    </div>
    <div>
      <p className="text-sm font-semibold">Weekly Report</p>
      <p className={`mt-1 text-xs ${theme.muted}`}>
        Click to {showCalendar ? 'hide' : 'view'} practice calendar
      </p>
    </div>
  </div>

  <span className="text-sm text-[#2F7D78]">
    {showCalendar ? 'Close ▲' : 'Open ▼'}
  </span>
</button>

{/* Calendar appears only when clicked */}
{showCalendar && (
  <PracticeCalendar isDark={isDark} />
)}
          <div className="rounded-lg bg-[#2F7D78]/10 p-2.5 text-[#2F7D78]">
            <CalendarDays size={21} />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {period === 'Week' ? 'Weekly Report' : 'Monthly Report'}
            </p>
            <p className={`mt-1 text-xs ${theme.muted}`}>
              {period === 'Week'
                ? 'Sample activity across 7 days'
                : 'Sample activity across 4 weeks'}
            </p>
          </div>
        </div>

        {/* Main statistics */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={<Clock3 size={20} />}
            title="Learning Hours"
            value={`${totals.hours.toFixed(1)}h`}
            subtitle="Total study time"
            color="#2F7D78"
            theme={theme}
          />
          <StatCard
            icon={<Code2 size={20} />}
            title="Questions Solved"
            value={totals.questions}
            subtitle="SQL practice questions"
            color="#477DA8"
            theme={theme}
          />
          <StatCard
            icon={<Target size={20} />}
            title="Accuracy Rate"
            value={period === 'Week' ? '82%' : '78%'}
            subtitle="Correct answers"
            color="#D6A65D"
            theme={theme}
          />
          <StatCard
            icon={<Activity size={20} />}
            title="Active Days"
            value={period === 'Week' ? '7/7' : '22/30'}
            subtitle="Days with learning activity"
            color="#8B7DB8"
            theme={theme}
          />
        </section>

        {/* Activity chart */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Learning Activity</h2>
              <p className={`mt-1 text-sm ${theme.muted}`}>
                View your study time and solved questions.
              </p>
            </div>

            <div className={`flex w-fit rounded-lg p-1 ${theme.secondary}`}>
              <button
                onClick={() => setMetric('hours')}
                className={`rounded-md px-3 py-2 text-xs font-semibold ${
                  metric === 'hours'
                    ? 'bg-[#2F7D78] text-white'
                    : theme.muted
                }`}
              >
                Study Hours
              </button>
              <button
                onClick={() => setMetric('questions')}
                className={`rounded-md px-3 py-2 text-xs font-semibold ${
                  metric === 'questions'
                    ? 'bg-[#2F7D78] text-white'
                    : theme.muted
                }`}
              >
                Questions
              </button>
            </div>
          </div>

          <div className="mt-8 flex h-60 items-end justify-between gap-2 sm:gap-5">
            {data.map((item) => (
              <div
                key={item.label}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span className={`text-xs font-medium ${theme.muted}`}>
                  {formatValue(item[metric])}
                </span>

                <div className={`flex h-40 w-full max-w-16 items-end overflow-hidden rounded-t-lg ${theme.track}`}>
                  <div
                    className="w-full rounded-t-lg bg-[#2F7D78] transition-all duration-300"
                    style={{
                      height: `${(item[metric] / maxValue) * 100}%`,
                      minHeight: '4px',
                    }}
                  />
                </div>

                <span className={`text-xs ${theme.muted}`}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Comparison */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className={`rounded-2xl border p-5 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${theme.muted}`}>
                  Learning Time
                </p>
                <h3 className="mt-2 text-2xl font-bold">
                  {period === 'Week' ? '14.0 hrs' : '45.0 hrs'}
                </h3>
              </div>
              <div className="rounded-xl bg-[#2F7D78]/10 p-3 text-[#2F7D78]">
                <TrendingUp size={23} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#2F7D78]">
              <ArrowUpRight size={17} />
              12% improvement
            </div>
            <p className={`mt-1 text-xs ${theme.muted}`}>
              Compared with the previous {period.toLowerCase()} (sample).
            </p>
          </div>

          <div className={`rounded-2xl border p-5 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${theme.muted}`}>
                  Questions Solved
                </p>
                <h3 className="mt-2 text-2xl font-bold">
                  {period === 'Week' ? '68' : '187'}
                </h3>
              </div>
              <div className="rounded-xl bg-[#D6A65D]/15 p-3 text-[#D6A65D]">
                <Code2 size={23} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#2F7D78]">
              <TrendingUp size={17} />
              18% improvement
            </div>
            <p className={`mt-1 text-xs ${theme.muted}`}>
              Compared with the previous {period.toLowerCase()} (sample).
            </p>
          </div>
        </section>

        {/* Topic performance */}
        <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
          <div className="mb-6">
            <h2 className="text-lg font-bold">Topic-wise Performance</h2>
            <p className={`mt-1 text-sm ${theme.muted}`}>
              Review your accuracy across different SQL topics.
            </p>
          </div>

          <div className="space-y-5">
            {topicData.map((topic) => (
              <div key={topic.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">
                    {topic.name}
                  </span>
                  <span className="text-sm font-bold">
                    {topic.accuracy}%
                  </span>
                </div>

                <div className={`h-2.5 overflow-hidden rounded-full ${theme.track}`}>
                  <div
                    className={`h-full rounded-full ${
                      topic.accuracy >= 80
                        ? 'bg-[#2F7D78]'
                        : topic.accuracy >= 50
                        ? 'bg-[#D6A65D]'
                        : 'bg-[#C77D70]'
                    }`}
                    style={{ width: `${topic.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Consistency and recommendations */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className={`rounded-2xl border p-5 ${theme.card}`}>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-orange-500/10 p-3 text-orange-500">
                <Flame size={24} />
              </div>
              <div>
                <h2 className="font-bold">Learning Consistency</h2>
                <p className={`text-xs ${theme.muted}`}>
                  Keep your learning habit active.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className={`rounded-xl p-4 ${theme.secondary}`}>
                <p className="text-2xl font-bold">
                  {period === 'Week' ? '6' : '12'}
                </p>
                <p className={`mt-1 text-xs ${theme.muted}`}>
                  Current streak
                </p>
              </div>
              <div className={`rounded-xl p-4 ${theme.secondary}`}>
                <p className="text-2xl font-bold">12</p>
                <p className={`mt-1 text-xs ${theme.muted}`}>
                  Longest streak
                </p>
              </div>
            </div>
          </div>

        
<div className={`rounded-2xl border p-5 ${theme.card}`}>
  <div className="flex items-center gap-3">
    <div className="rounded-xl bg-[#D6A65D]/15 p-3 text-[#B58A48]">
      <BookOpen size={23} />
    </div>

    <div>
      <h2 className="font-bold">Learning Focus</h2>
      <p className={`text-xs ${theme.muted}`}>
        Suggested areas for improvement.
      </p>
    </div>
  </div>

  <div className="mt-5 space-y-3">
    {['Subqueries', 'Advanced Queries'].map((item) => (
      <div
        key={item}
        className={`flex items-center justify-between rounded-lg p-3 ${theme.secondary}`}
      >
        <span className="text-sm font-medium">{item}</span>
        <span className="text-xs font-semibold text-[#D6A65D]">
          Practise more
        </span>
      </div>
    ))}
  </div>
</div>
</section>

<p className={`pb-3 text-center text-xs ${theme.muted}`}>
  QueryCraft · Learn SQL. Track Progress. Improve.
  <br />
  All statistics are illustrative demo data until backend integration.
</p>

</div>
);
}


function StatCard({ icon, title, value, subtitle, color, theme }) {
  return (
    <div className={`rounded-2xl border p-5 ${theme.card}`}>
      <div
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
        style={{
          backgroundColor: `${color}20`,
          color,
        }}
      >
        {icon}
      </div>
      <p className={`text-sm ${theme.muted}`}>{title}</p>
      <h3 className="mt-1 text-2xl font-bold">{value}</h3>
      <p className={`mt-1 text-xs ${theme.muted}`}>{subtitle}</p>
    </div>
  );
}


function PracticeCalendar({ isDark }) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const today = new Date();

  // Illustrative demo activity. Replace with backend records later.
  const demoPracticeDays = [1, 3, 5, 8, 9, 12, 14, 18, 20, 23, 25];

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  // Make Monday the first day of the calendar week.
  const startingOffset = (firstDay + 6) % 7;

  const isCurrentMonth =
    year === today.getFullYear() && month === today.getMonth();

  const isFutureMonth =
    new Date(year, month, 1) > new Date(today.getFullYear(), today.getMonth(), 1);

  const getStatus = (day) => {
    if (isFutureMonth) return 'future';

    if (
      isCurrentMonth &&
      new Date(year, month, day) > new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      )
    ) {
      return 'future';
    }

    return demoPracticeDays.includes(day) ? 'practised' : 'missed';
  };

  const practicedCount = Array.from(
    { length: daysInMonth },
    (_, index) => index + 1
  ).filter((day) => getStatus(day) === 'practised').length;

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const monthName = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const calendarDays = [
    ...Array(startingOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const colors = isDark
    ? {
        card: 'bg-[#172431] border-[#293846]',
        muted: 'text-[#9AAAB8]',
        empty: 'bg-[#30404E]',
        future: 'bg-[#223443]',
      }
    : {
        card: 'bg-white border-[#E1E7EC]',
        muted: 'text-[#718096]',
        empty: 'bg-[#E9EEF2]',
        future: 'bg-[#F4F6F8]',
      };

  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${colors.card}`}>
      {/* Calendar heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold">Practice Activity Calendar</h2>
          <p className={`mt-1 text-sm ${colors.muted}`}>
            Check the days you practised SQL.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={goToPreviousMonth}
            aria-label="Previous month"
            className={`rounded-lg p-2 ${colors.future} ${colors.muted}`}
          >
            <ChevronLeft size={19} />
          </button>

          <span className="min-w-32 text-center text-sm font-semibold">
            {monthName}
          </span>

          <button
            onClick={goToNextMonth}
            aria-label="Next month"
            disabled={
              year === today.getFullYear() &&
              month === today.getMonth()
            }
            className={`rounded-lg p-2 ${colors.future} ${colors.muted} disabled:cursor-not-allowed disabled:opacity-30`}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </div>

      {/* Activity summary */}
      <div className={`mt-5 rounded-xl p-4 ${colors.future}`}>
        <p className="text-2xl font-bold">
          {practicedCount}
          <span className={`ml-2 text-sm font-medium ${colors.muted}`}>
            practice days
          </span>
        </p>
        <p className={`mt-1 text-xs ${colors.muted}`}>
          Days with SQL learning activity this month
        </p>
      </div>

      {/* Calendar */}
      <div className="mt-6 grid grid-cols-7 gap-2">
        {weekdays.map((day) => (
          <div
            key={day}
            className={`py-2 text-center text-xs font-semibold ${colors.muted}`}
          >
            {day}
          </div>
        ))}

        {calendarDays.map((day, index) => {
          if (day === null) {
            return <div key={`empty-${index}`} />;
          }

          const status = getStatus(day);
          const isToday =
            isCurrentMonth && day === today.getDate();

          let dayStyle = colors.empty;
          let textStyle = colors.muted;

          if (status === 'practised') {
            dayStyle = 'bg-[#2F7D78]';
            textStyle = 'text-white';
          } else if (status === 'future') {
            dayStyle = colors.future;
          }

          return (
            <div
              key={day}
              title={`${day} ${monthName}: ${
                status === 'practised'
                  ? 'Practised'
                  : status === 'missed'
                  ? 'No practice'
                  : 'Future date'
              }`}
              className={`flex aspect-square items-center justify-center rounded-lg text-xs font-semibold ${dayStyle} ${textStyle} ${
                isToday ? 'ring-2 ring-[#477DA8] ring-offset-2 ring-offset-transparent' : ''
              }`}
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className={`mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs ${colors.muted}`}>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-[#2F7D78]" />
          Practised
        </div>

        <div className="flex items-center gap-2">
          <span className={`h-3 w-3 rounded-sm ${colors.empty}`} />
          No practice
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-[#477DA8]" />
          Today
        </div>
      </div>
    </section>
  );
}

export default WeeklyMonthlyProgress;
