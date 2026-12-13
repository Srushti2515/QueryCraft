import assert from 'node:assert/strict'
import test from 'node:test'
import { buildActivitySeries } from './progressActivity.js'

test('weekly activity covers the as-of date and six prior dates, including zero days', () => {
  const series = buildActivitySeries([
    { date: '2024-01-26', submissions: 2, correct: 1 },
    { date: '2024-01-31', submissions: 1, correct: 1 },
    { date: '2024-02-02', submissions: 9, correct: 9 },
  ], 'Week', '2024-02-01')

  assert.deepEqual(series.map((day) => day.date), [
    '2024-01-26', '2024-01-27', '2024-01-28', '2024-01-29',
    '2024-01-30', '2024-01-31', '2024-02-01',
  ])
  assert.deepEqual(series.map((day) => day.submissions), [2, 0, 0, 0, 0, 1, 0])
  assert.deepEqual(series.map((day) => day.correct), [1, 0, 0, 0, 0, 1, 0])
  assert.equal(series.some((day) => day.date > '2024-02-01'), false)
})

test('monthly activity starts on day one, groups elapsed dates by calendar week, and excludes future dates', () => {
  const series = buildActivitySeries([
    { date: '2024-02-29', submissions: 5, correct: 5 },
    { date: '2024-03-01', submissions: 2, correct: 1 },
    { date: '2024-03-04', submissions: 3, correct: 2 },
    { date: '2024-03-05', submissions: 100, correct: 100 },
  ], 'Month', '2024-03-04')

  assert.deepEqual(series.map((week) => week.label), ['Week 1', 'Week 2'])
  assert.deepEqual(series.map((week) => [week.submissions, week.correct]), [[2, 1], [3, 2]])
  assert.equal(series.reduce((total, week) => total + week.submissions, 0), 5)
  assert.equal(series.reduce((total, week) => total + week.correct, 0), 3)
})

test('monthly activity on day one has one bucket and no future dates', () => {
  const series = buildActivitySeries([], 'Month', '2024-02-01')

  assert.deepEqual(series, [{ date: '2024-02-01', label: 'Week 1', submissions: 0, correct: 0 }])
})
