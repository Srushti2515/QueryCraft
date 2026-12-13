import { useState } from 'react'
import {
  Award,
  CheckCircle2,
  LockKeyhole,
  Sparkles,
  Trophy,
} from 'lucide-react'
import useDashboardProgress from '../hooks/useDashboardProgress'

const formatDate = (value) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const formatRequirement = (achievement) => {
  if (!achievement.requirementType || !achievement.requirementValue) {
    return 'Unlock requirement not specified'
  }

  const requirement = achievement.requirementType
    .replace(/[_-]+/g, ' ')
    .toLowerCase()

  return `${achievement.requirementValue} ${requirement}`
}

const getCategory = (achievement) => {
  if (!achievement.requirementType) return 'Other'

  return achievement.requirementType
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function Achievements({ isDark = false }) {
  const { progress, loading, error } = useDashboardProgress()

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Achievements</h1>
        <p className="mt-1 text-sm text-current/60">
          Your earned badges and milestones from recorded learning activity.
        </p>
      </header>
      <AchievementBadges
        isDark={isDark}
        achievements={progress?.achievements ?? []}
        loading={loading}
        error={error}
      />
    </div>
  )
}

export function AchievementBadges({
  isDark = false,
  achievements = [],
  loading = false,
  error = '',
  compact = false,
}) {
  const [filter, setFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const unlocked = achievements.filter((item) => item.unlockedAt)
  const categories = [
    'All',
    ...new Set(achievements.map((item) => getCategory(item))),
  ]
  const xpEarned = unlocked.reduce(
    (total, item) => total + (Number(item.xpReward) || 0),
    0
  )
  const filteredAchievements = achievements.filter((item) => {
    const matchesStatus =
      filter === 'All' ||
      (filter === 'Unlocked' && item.unlockedAt) ||
      (filter === 'Locked' && !item.unlockedAt)
    const matchesCategory =
      categoryFilter === 'All' || getCategory(item) === categoryFilter

    return matchesStatus && matchesCategory
  })
  const theme = isDark
    ? {
        card: 'border-[#293846] bg-[#172431]',
        muted: 'text-[#9AAAB8]',
        secondary: 'bg-[#223443]',
      }
    : {
        card: 'border-[#E1E7EC] bg-white',
        muted: 'text-[#718096]',
        secondary: 'bg-[#EDF2F5]',
      }
  const unlockedIds = new Set(unlocked.map((item) => item.id))
  const achievementGroups = [
    {
      title: 'Earned achievements',
      items: filteredAchievements.filter((item) => unlockedIds.has(item.id)),
    },
    {
      title: 'Locked achievements',
      items: filteredAchievements.filter((item) => !unlockedIds.has(item.id)),
    },
  ].filter((group) => group.items.length > 0)

  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${theme.card}`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#D6A65D]/15 p-3 text-[#B58A48]">
            {compact ? <Award size={21} /> : <Trophy size={21} />}
          </div>
          <div>
            <h2 className="font-semibold">
              {compact ? 'Achievements & earned badges' : 'Badge collection'}
            </h2>
            <p className={`mt-1 text-sm ${theme.muted}`}>
              {loading
                ? 'Loading achievement records…'
                : `${unlocked.length} earned of ${achievements.length} available`}
            </p>
          </div>
        </div>
        {!compact && !loading && achievements.length ? (
          <div className="grid grid-cols-3 gap-3 text-center">
            <SummaryValue label="Available" value={achievements.length} theme={theme} />
            <SummaryValue label="Unlocked" value={unlocked.length} theme={theme} />
            <SummaryValue label="XP earned" value={xpEarned} theme={theme} />
          </div>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-600">
          Achievement data is unavailable. {error}
        </p>
      ) : loading ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>Loading badges…</p>
      ) : achievements.length === 0 ? (
        <p className={`mt-5 text-sm ${theme.muted}`}>
          No achievement records are available yet.
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Filter badges">
            {['All', 'Unlocked', 'Locked'].map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7D78] ${
                  filter === item
                    ? 'bg-[#19324D] text-white'
                    : `${theme.secondary} ${theme.muted}`
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <div
            className="mt-2 flex flex-wrap gap-2"
            aria-label="Filter badges by achievement category"
          >
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={categoryFilter === category}
                onClick={() => setCategoryFilter(category)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition ${
                  categoryFilter === category
                    ? 'bg-[#2F7D78] text-white'
                    : `${theme.secondary} ${theme.muted}`
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {unlocked.length === 0 && filter !== 'Locked' && categoryFilter === 'All' ? (
            <p className={`mt-4 rounded-xl p-4 text-sm ${theme.secondary} ${theme.muted}`}>
              No achievements earned yet. Solve a SQL question, join a course, or build a learning streak to unlock your first badge.
            </p>
          ) : null}
          {filteredAchievements.length === 0 ? (
            <p className={`mt-4 text-sm ${theme.muted}`}>No achievements match these filters.</p>
          ) : (
            <div className="mt-5 space-y-6">
              {achievementGroups.map((group) => (
                <section key={group.title}>
                  <h3 className={`mb-3 text-sm font-semibold ${theme.muted}`}>
                    {group.title} <span className="font-normal">({group.items.length})</span>
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {group.items.map((achievement) => {
                      const isUnlocked = unlockedIds.has(achievement.id)
                      const earnedDate = isUnlocked ? formatDate(achievement.unlockedAt) : null
                      const requirementValue = Number(achievement.requirementValue) || 0
                      const currentProgress = Math.min(
                        Number(achievement.currentProgress) || 0,
                        requirementValue
                      )

                      return (
                        <article
                          key={achievement.id}
                          className={`rounded-xl border p-4 ${
                            isUnlocked
                              ? 'border-[#2F7D78]/30 bg-[#2F7D78]/5'
                              : `${theme.secondary} border-transparent`
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <Award
                                size={19}
                                className={isUnlocked ? 'text-[#D6A65D]' : theme.muted}
                              />
                              <h4 className="text-sm font-semibold">{achievement.title}</h4>
                            </div>
                            {isUnlocked ? (
                              <CheckCircle2
                                size={17}
                                className="shrink-0 text-[#2F7D78]"
                                aria-label="Unlocked"
                              />
                            ) : (
                              <LockKeyhole
                                size={16}
                                className={`shrink-0 ${theme.muted}`}
                                aria-label="Locked"
                              />
                            )}
                          </div>
                          {achievement.description ? (
                            <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
                              {achievement.description}
                            </p>
                          ) : null}
                          <p className={`mt-3 text-[10px] font-semibold uppercase tracking-wide ${theme.muted}`}>
                            {getCategory(achievement)}
                          </p>
                          <p className={`mt-3 text-xs ${theme.muted}`}>
                            {isUnlocked
                              ? earnedDate
                                ? `Earned ${earnedDate}`
                                : 'Earned date unavailable'
                              : `Requirement: ${formatRequirement(achievement)}`}
                          </p>
                          {!isUnlocked && requirementValue > 0 ? (
                            <div className="mt-3">
                              <div className={`mb-1 flex justify-between text-[10px] ${theme.muted}`}>
                                <span>Progress</span>
                                <span>{currentProgress} / {requirementValue}</span>
                              </div>
                              <div
                                className={`h-1.5 overflow-hidden rounded-full ${isDark ? 'bg-[#314353]' : 'bg-[#E3E9ED]'}`}
                                role="progressbar"
                                aria-label={`${achievement.title} progress`}
                                aria-valuemin={0}
                                aria-valuemax={requirementValue}
                                aria-valuenow={currentProgress}
                              >
                                <div
                                  className="h-full rounded-full bg-[#2F7D78]"
                                  style={{ width: `${achievement.progressPercent || 0}%` }}
                                />
                              </div>
                            </div>
                          ) : null}
                          {Number(achievement.xpReward) > 0 ? (
                            <p className="mt-3 text-xs font-semibold text-[#B58A48]">
                              {isUnlocked ? '+' : ''}{achievement.xpReward} XP
                            </p>
                          ) : null}
                        </article>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {compact ? null : (
        <p className={`mt-5 flex items-center gap-2 text-xs ${theme.muted}`}>
          <Sparkles size={14} />
          Badge status and earned dates come from your account records.
        </p>
      )}
    </section>
  )
}

function SummaryValue({ label, value, theme }) {
  return (
    <div className={`rounded-lg px-3 py-2 ${theme.secondary}`}>
      <p className={`text-[10px] ${theme.muted}`}>{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  )
}

export default Achievements
