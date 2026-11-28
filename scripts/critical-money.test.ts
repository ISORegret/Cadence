import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  estimatedTakeHomeInRange,
  listOutflowsInRange,
  listPaydayDatesInOpenRange,
  toISODate,
} from '../src/lib/payPeriod.ts'
import type { Bill, PaySettings } from '../src/types.ts'

const weekly: PaySettings = {
  frequency: 'weekly',
  anchorPayDate: '2026-01-01',
  incomePerPaycheck: 1000,
}

const yearStart = new Date(2026, 0, 1)
const nextYear = new Date(2027, 0, 1)
const weeklyPaydays = listPaydayDatesInOpenRange(yearStart, nextYear, weekly)
assert.equal(
  weeklyPaydays.size,
  53,
  'a weekly schedule has 53 deposits in 2026 (Jan 1 through Dec 31)',
)
const weeklyIncome = estimatedTakeHomeInRange(yearStart, nextYear, weekly, [])
assert.equal(weeklyIncome?.paydayCount, 53)
assert.equal(weeklyIncome?.total, 53000)

const firstWeek = listPaydayDatesInOpenRange(
  yearStart,
  new Date(2026, 0, 8),
  weekly,
)
assert.equal(firstWeek.size, 1)

const biweekly: PaySettings = {
  frequency: 'biweekly',
  anchorPayDate: '2026-01-02',
  incomePerPaycheck: 2000,
}
const biweeklyPaydays = listPaydayDatesInOpenRange(yearStart, nextYear, biweekly)
assert.equal(biweeklyPaydays.size, 26)

const evening = new Date(2026, 10, 28, 21, 0, 0)
const localDay = [
  evening.getFullYear(),
  String(evening.getMonth() + 1).padStart(2, '0'),
  String(evening.getDate()).padStart(2, '0'),
].join('-')
assert.equal(toISODate(evening), '2026-11-28')
assert.equal(toISODate(evening), localDay)

const november = [new Date(2026, 10, 1), new Date(2026, 11, 1)] as const
function rent(startDate: string): Bill {
  return {
    id: 'rent',
    name: 'Rent',
    amount: 1400,
    startDate,
    schedule: { kind: 'monthly', dayOfMonth: 28 },
  }
}
assert.deepEqual(
  listOutflowsInRange([rent('2026-11-29')], november[0], november[1]).map(
    (o) => o.date,
  ),
  [],
)
assert.deepEqual(
  listOutflowsInRange([rent('2026-11-28')], november[0], november[1]).map(
    (o) => o.date,
  ),
  ['2026-11-28'],
)

for (const rel of [
  '../src/pages/BillsPage.tsx',
  '../src/pages/SummaryPage.tsx',
  '../src/pages/SettingsPage.tsx',
]) {
  const src = readFileSync(new URL(rel, import.meta.url), 'utf8')
  assert.equal(
    src.includes('toISOString().slice(0, 10)'),
    false,
    `${rel} must use a local calendar day for "today", not UTC`,
  )
}

console.log('critical-money tests passed')
