// Run with `npm run check` (Node 22.18+ runs TypeScript directly). Fails loudly if the scenario stops reconciling.
import assert from 'node:assert/strict'
import { ACTIONS, ALL, DAYS, ISSUED, NONE, ROUTES_TOTAL, byLocation, exposure, routesAtRisk, usd, type Applied } from './scenario.ts'

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const subsets: Applied[] = Array.from({ length: 8 }, (_, m) => ({ move: !!(m & 1), cancel: !!(m & 2), rebook: !!(m & 4) }))

// the figures the landing page quotes
assert.equal(usd(exposure(ISSUED, NONE).total), '$6.8M')
assert.equal(usd(exposure(ISSUED, ALL).total), '$2.9M')
assert.deepEqual(exposure(ISSUED, NONE).parts, [31, 22, 15]) // $3.1M, $2.2M, $1.5M
assert.equal(`${routesAtRisk(ISSUED)} of ${ROUTES_TOTAL}`, '17 of 29')

DAYS.forEach((_, day) => subsets.forEach(applied => {
  const e = exposure(day, applied)
  assert.equal(sum(e.parts), e.total, 'breakdown sums to the total')
  assert.ok(e.parts.every(p => p >= 0), 'no negative category')
  assert.equal(sum(byLocation(day, applied).map(l => l.total)), e.total, 'locations sum to the total')
  assert.equal(sum(byLocation(day, applied).map(l => l.baseTotal)), e.baseTotal, 'location baselines sum to the baseline')
  if (day < ISSUED) assert.equal(e.total, e.baseTotal, 'actions have no effect before they are issued')
  else assert.equal(e.baseTotal - e.total, sum(ACTIONS.filter(a => applied[a.id]).flatMap(a => a.saves)), 'savings are the sum of applied actions')
}))
console.log('scenario reconciles: $6.8M, $2.9M with every action, 17 of 29 routes, across', DAYS.length, 'days and', subsets.length, 'action combinations')
