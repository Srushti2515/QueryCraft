const dateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const parseDateKey = (value) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function buildActivitySeries(activityByDate = [], period = 'Week', activityAsOfDate) {
  const records = new Map(activityByDate.map((record) => [record.date, record]))
  const asOfDate = /^\d{4}-\d{2}-\d{2}$/.test(activityAsOfDate || '')
    ? parseDateKey(activityAsOfDate)
    : new Date()
  const start = new Date(asOfDate.getFullYear(), asOfDate.getMonth(), asOfDate.getDate())
  const length = period === 'Week' ? 7 : asOfDate.getDate()
  if (period === 'Week') start.setDate(start.getDate() - 6)
  else start.setDate(1)

  const days = Array.from({ length }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const key = dateKey(date)
    const record = records.get(key)
    return {
      date: key,
      label: period === 'Week'
        ? date.toLocaleDateString(undefined, { weekday: 'short' })
        : String(date.getDate()),
      submissions: Number(record?.submissions) || 0,
      correct: Number(record?.correct) || 0,
    }
  })

  if (period === 'Week') return days

  const firstDayOffset = (start.getDay() + 6) % 7
  const weekCount = Math.ceil((firstDayOffset + days.length) / 7)
  return Array.from({ length: weekCount }, (_, weekIndex) => {
    const weekDays = days.filter(
      (_, index) => Math.floor((firstDayOffset + index) / 7) === weekIndex
    )
    return {
      date: weekDays[0]?.date,
      label: `Week ${weekIndex + 1}`,
      submissions: weekDays.reduce((total, day) => total + day.submissions, 0),
      correct: weekDays.reduce((total, day) => total + day.correct, 0),
    }
  })
}
