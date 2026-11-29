import assert from 'node:assert/strict'
import { addDays, eachDayOfInterval } from 'date-fns'
import {
  estimatedTakeHomeInRange,
  getCurrentPayPeriod,
  incomeForPeriodStarting,
  listPaydayDatesInOpenRange,
} from '../src/lib/payPeriod.ts'
import type { PaySettings } from '../src/types.ts'

function settings(
  days: [number, number],
  first: number | null,
  second: number | null,
): PaySettings {
  return {
    frequency: 'twice_monthly',
    anchorPayDate: '2026-01-15',
    twiceMonthlyDays: days,
    incomePerPaycheck: first,
    incomeSecondPaycheck: second,
  }
}

function incomeOn(iso: string, pay: PaySettings): number | null {
  const [y, m, d] = iso.split('-').map(Number)
  return incomeForPeriodStarting(new Date(y!, m! - 1, d!), pay)
}

const midAndLast = settings([15, 31], 2000, 4000)

assert.equal(incomeOn('2026-01-15', midAndLast), 2000)
assert.equal(incomeOn('2026-01-31', midAndLast), 4000)
assert.equal(incomeOn('2026-02-15', midAndLast), 2000)
assert.equal(incomeOn('2026-02-28', midAndLast), 4000)
assert.equal(incomeOn('2026-04-15', midAndLast), 2000)
assert.equal(incomeOn('2026-04-30', midAndLast), 4000)

const feb = estimatedTakeHomeInRange(
  new Date(2026, 1, 1),
  new Date(2026, 2, 1),
  midAndLast,
  [],
)
assert.deepEqual(
  [...listPaydayDatesInOpenRange(new Date(2026, 1, 1), new Date(2026, 2, 1), midAndLast)].sort(),
  ['2026-02-15', '2026-02-28'],
)
assert.equal(feb?.paydayCount, 2)
assert.equal(feb?.total, 6000)

const year = estimatedTakeHomeInRange(
  new Date(2026, 0, 1),
  new Date(2027, 0, 1),
  midAndLast,
  [],
)
// 12 × $2,000 on the 15th, plus 12 × $4,000 on the 31st (clamped in short months).
assert.equal(year?.paydayCount, 24)
assert.equal(year?.total, 12 * 2000 + 12 * 4000)

const standard = settings([1, 15], 1000, 2500)
const march = estimatedTakeHomeInRange(
  new Date(2026, 2, 1),
  new Date(2026, 3, 1),
  standard,
  [],
)
assert.equal(march?.paydayCount, 2)
assert.equal(march?.total, 3500)
const marchPeriod = getCurrentPayPeriod(new Date(2026, 2, 10), standard)
assert.equal(marchPeriod.intervalStart.getMonth(), 2)
assert.equal(marchPeriod.intervalStart.getDate(), 1)
assert.equal(marchPeriod.intervalEndExclusive.getDate(), 15)

const sameDay = settings([15, 15], 1000, 2500)
assert.equal(incomeOn('2026-03-15', sameDay), 1000)

const collapsed = settings([30, 31], 2000, 3000)
const febCollapsed = getCurrentPayPeriod(new Date(2026, 1, 10), collapsed)
assert.ok(
  febCollapsed.intervalStart < febCollapsed.intervalEndExclusive,
  'collapsed twice-monthly days must not produce an empty pay period',
)
eachDayOfInterval({
  start: febCollapsed.intervalStart,
  end: addDays(febCollapsed.intervalEndExclusive, -1),
})
assert.equal(incomeOn('2026-02-28', collapsed), 5000)
const febOnly = estimatedTakeHomeInRange(
  new Date(2026, 1, 1),
  new Date(2026, 2, 1),
  collapsed,
  [],
)
assert.equal(febOnly?.paydayCount, 1)
assert.equal(febOnly?.total, 5000)

console.log('twice-monthly payday tests passed')
