import assert from 'node:assert/strict'
import { parseISO } from 'date-fns'
import { projectedBalanceEndOfDay } from '../src/lib/cashProjection.ts'
import {
  estimatedTakeHomeInRange,
  getCurrentPayPeriod,
  getNextPayday,
  listPaydayDatesInOpenRange,
  toISODate,
} from '../src/lib/payPeriod.ts'
import type { PaySettings } from '../src/types.ts'

const weekly: PaySettings = {
  frequency: 'weekly',
  anchorPayDate: '2026-12-18',
  incomePerPaycheck: 1000,
}

const biweekly: PaySettings = {
  frequency: 'biweekly',
  anchorPayDate: '2026-12-18',
  incomePerPaycheck: 1000,
}

function iso(d: Date): string {
  return toISODate(d)
}

function paydays(start: string, endExclusive: string, settings: PaySettings): string[] {
  return [...listPaydayDatesInOpenRange(parseISO(start), parseISO(endExclusive), settings)].sort()
}

// Dates on or after the anchor keep the previous cadence.
assert.equal(iso(getNextPayday(parseISO('2026-12-18'), weekly)), '2026-12-18')
assert.equal(iso(getNextPayday(parseISO('2026-12-19'), weekly)), '2026-12-25')
assert.equal(iso(getNextPayday(parseISO('2026-12-25'), weekly)), '2026-12-25')

// The same Friday rhythm continues before the saved anchor.
assert.equal(iso(getNextPayday(parseISO('2026-12-04'), weekly)), '2026-12-04')
assert.equal(iso(getNextPayday(parseISO('2026-12-01'), weekly)), '2026-12-04')
assert.equal(iso(getNextPayday(parseISO('2026-11-01'), weekly)), '2026-11-06')
assert.equal(iso(getNextPayday(parseISO('2026-01-01'), weekly)), '2026-01-02')

assert.deepEqual(paydays('2026-11-01', '2026-12-01', weekly), [
  '2026-11-06',
  '2026-11-13',
  '2026-11-20',
  '2026-11-27',
])
assert.deepEqual(paydays('2026-12-01', '2027-01-01', weekly), [
  '2026-12-04',
  '2026-12-11',
  '2026-12-18',
  '2026-12-25',
])

const current = getCurrentPayPeriod(parseISO('2026-12-22'), weekly)
assert.equal(iso(current.intervalStart), '2026-12-18')
assert.equal(iso(current.intervalEndExclusive), '2026-12-25')

// Year income used to stop at the December anchor and report only two deposits.
const year = estimatedTakeHomeInRange(
  parseISO('2026-01-01'),
  parseISO('2027-01-01'),
  weekly,
  [],
)
assert.ok(year)
assert.ok(year.paydayCount >= 48)
assert.ok(year.total >= 48_000)
assert.equal(
  [...listPaydayDatesInOpenRange(parseISO('2026-01-01'), parseISO('2027-01-01'), weekly)].sort()[0],
  '2026-01-02',
)

// Checking projection from Dec 1 must include the Dec 4 and Dec 11 deposits.
assert.equal(
  projectedBalanceEndOfDay('2026-12-01', 2000, '2026-12-22', weekly, [], [], [], [], []),
  5000,
)

// A future weekly anchor still funds the days before it.
const futureWeekly: PaySettings = { ...weekly, anchorPayDate: '2027-01-02' }
assert.equal(iso(getNextPayday(parseISO('2026-12-22'), futureWeekly)), '2026-12-26')
const futurePeriod = getCurrentPayPeriod(parseISO('2026-12-22'), futureWeekly)
assert.equal(iso(futurePeriod.intervalStart), '2026-12-19')
assert.equal(iso(futurePeriod.intervalEndExclusive), '2026-12-26')
assert.ok(parseISO('2026-12-22') >= futurePeriod.intervalStart)
assert.ok(parseISO('2026-12-22') < futurePeriod.intervalEndExclusive)
assert.equal(
  projectedBalanceEndOfDay('2026-12-01', 2000, '2027-01-03', futureWeekly, [], [], [], [], []),
  7000,
)

// Biweekly uses the same reference-anchor rule.
assert.equal(iso(getNextPayday(parseISO('2026-12-18'), biweekly)), '2026-12-18')
assert.equal(iso(getNextPayday(parseISO('2026-12-19'), biweekly)), '2027-01-01')
assert.equal(iso(getNextPayday(parseISO('2026-11-01'), biweekly)), '2026-11-06')
assert.deepEqual(paydays('2026-11-01', '2026-12-01', biweekly), [
  '2026-11-06',
  '2026-11-20',
])
assert.deepEqual(paydays('2026-12-01', '2026-12-23', biweekly), [
  '2026-12-04',
  '2026-12-18',
])
assert.equal(
  projectedBalanceEndOfDay('2026-12-01', 2000, '2026-12-22', biweekly, [], [], [], [], []),
  4000,
)

const biweeklyYear = estimatedTakeHomeInRange(
  parseISO('2026-01-01'),
  parseISO('2027-01-01'),
  biweekly,
  [],
)
assert.ok(biweeklyYear)
assert.equal(biweeklyYear.paydayCount, 26)
assert.equal(biweeklyYear.total, 26_000)

console.log('weekly-biweekly-anchor.test.ts passed')
