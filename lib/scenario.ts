// The sample scenario behind the whole demo: one fictional, unnamed airline and one
// invented hurricane. Every number on screen is derived from this module, and
// `npm run check` (lib/scenario.check.ts) verifies that the numbers reconcile.
// It is the same scenario the landing page tells: $6.8M, $2.9M, 17 of 29 routes,
// 6 aircraft, 42 flights.
//
// Money is held in tenths of a million dollars (68 = $6.8M) so sums are exact.

export type LatLon = [lat: number, lon: number]
export type View = { lat: number; lon: number; d: number; fy?: number }

export const HUB: LatLon = [27.97, -82.53]
export const HUB2: LatLon = [32.9, -97.04]

// Forecast track of the storm, east to west. The last point is inland of the hub.
export const TRACK: LatLon[] = [[14.5, -49], [17, -58], [20.5, -66.5], [23.6, -74.5], [26.2, -79.8], [27.97, -82.53], [30.6, -84.2]]

const D: Record<string, LatLon> = {
  nyc: [40.64, -73.78], bos: [42.36, -71.01], dca: [38.85, -77.04], ord: [41.98, -87.9], yyz: [43.68, -79.63],
  sju: [18.44, -66], sdq: [18.43, -69.67], kin: [17.94, -76.79], cun: [21.04, -86.87], pty: [9.07, -79.38],
  bog: [4.7, -74.15], lim: [-12.02, -77.11], gru: [-23.43, -46.47], lhr: [51.47, -0.45], mad: [40.49, -3.57],
  lax: [33.94, -118.41], sfo: [37.62, -122.38], sea: [47.45, -122.31], den: [39.86, -104.67], phx: [33.43, -112.01],
  mex: [19.44, -99.07], yvr: [49.19, -123.18], msp: [44.88, -93.22], las: [36.08, -115.15], atl: [33.64, -84.43],
}

/* ---- days ---- */
export const DAYS = [
  { label: '5 days out', note: 'A hurricane forms over the Atlantic. The 72-hour forecast cone has not reached the network yet.' },
  { label: '4 days out', note: 'The forecast cone reaches three Caribbean routes.' },
  { label: '3 days out', note: 'The cone reaches the primary hub, which puts every route through it at risk.' },
  { label: '2 days out', note: 'The estimate reaches its peak and the dashboard recommends three actions.' },
  { label: '1 day out', note: 'The forecast holds. This is the last day to act before landfall.' },
  { label: 'Landfall', note: 'The storm makes its forecast landfall at the primary hub.' },
] as const
export const LAST = DAYS.length - 1
export const ISSUED = 3 // the day the recommended actions are issued
export const START = ISSUED // the day the demo opens on

/* ---- network ---- */
export type LocId = 'hub' | 'northeast' | 'caribbean' | 'latin' | 'transatlantic' | 'domestic' | 'hub2'
export type Route = { from: LatLon; to: LatLon; kind: 'safe' | 'risk' | 'trunk' | 'reroute'; since: number; loc?: LocId; cost?: number }

// Every route through the primary hub ends up inside the forecast cone. `since` is the
// day it enters; `cost` (relative) sizes the exposure column drawn at that destination.
const fromHub: [string, LocId, number, number][] = [
  ['nyc', 'northeast', 2, .5], ['bos', 'northeast', 2, .3], ['dca', 'northeast', 2, .34], ['yyz', 'northeast', 2, .22],
  ['sju', 'caribbean', 1, .3], ['sdq', 'caribbean', 1, 0], ['kin', 'caribbean', 1, 0],
  ['cun', 'latin', 2, .26], ['pty', 'latin', 2, 0], ['bog', 'latin', 2, .2], ['lim', 'latin', 2, 0], ['gru', 'latin', 2, .24],
  ['lhr', 'transatlantic', 2, .36], ['mad', 'transatlantic', 2, 0],
  ['ord', 'domestic', 2, .4], ['lax', 'domestic', 2, .3],
]
const fromHub2 = ['lax', 'sfo', 'sea', 'den', 'phx', 'ord', 'nyc', 'mex', 'yvr', 'msp', 'las', 'atl']
const rerouted = ['bos', 'dca', 'yyz', 'cun', 'bog', 'lhr', 'gru']

export const ROUTES: Route[] = [
  ...fromHub.map(([k, loc, since, cost]): Route => ({ from: HUB, to: D[k], kind: 'risk', since, loc, cost })),
  { from: HUB, to: HUB2, kind: 'trunk', since: 2 },
  ...fromHub2.map((k): Route => ({ from: HUB2, to: D[k], kind: 'safe', since: 99 })),
  ...rerouted.map((k): Route => ({ from: HUB2, to: D[k], kind: 'reroute', since: 99 })),
]
const scheduled = ROUTES.filter(r => r.kind !== 'reroute')
export const ROUTES_TOTAL = scheduled.length
export const routesAtRisk = (day: number, loc?: LocId) =>
  scheduled.filter(r => r.since <= day && (!loc || loc === 'hub' || r.loc === loc)).length

/* ---- exposure ---- */
export const PARTS = ['Cancellations', 'Delays and crew', 'Rebooking and passenger care'] as const
type Parts = [number, number, number]
// Estimated exposure over the three-day landfall window if nothing changes, as estimated on each day.
const BASE: Parts[] = [[3, 3, 2], [10, 8, 5], [21, 15, 11], [31, 22, 15], [31, 22, 15], [31, 22, 15]]

export type ActionId = 'move' | 'cancel' | 'rebook'
export const AIRCRAFT = 6, FLIGHTS = 42
export const ACTIONS: { id: ActionId; title: string; body: string; saves: Parts }[] = [
  { id: 'move', title: `Move ${AIRCRAFT} aircraft to the second hub`, saves: [9, 7, 0],
    body: 'Aircraft that leave the primary hub before landfall keep flying from the second hub instead of sitting grounded.' },
  { id: 'cancel', title: `Cancel ${FLIGHTS} flights ahead of time`, saves: [0, 7, 5],
    body: 'Cancelling early lets crews and passengers replan, which costs less than cancelling at the gate.' },
  { id: 'rebook', title: 'Rebook connections through the second hub', saves: [6, 0, 5],
    body: 'Connecting passengers are moved onto routes outside the cone before their original flights are affected.' },
]
export type Applied = Record<ActionId, boolean>
export const NONE: Applied = { move: false, cancel: false, rebook: false }
export const ALL: Applied = { move: true, cancel: true, rebook: true }

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const saving = (id: ActionId) => sum(ACTIONS.find(a => a.id === id)!.saves)
/** Actions only take effect from the day they are issued. */
export const inEffect = (day: number, applied: Applied): Applied =>
  day >= ISSUED ? applied : NONE

export function exposure(day: number, applied: Applied) {
  const on = inEffect(day, applied), base = BASE[day]
  const parts = base.map((v, i) => v - sum(ACTIONS.filter(a => on[a.id]).map(a => a.saves[i]))) as Parts
  return { parts, total: sum(parts), base, baseTotal: sum(base) }
}

/* ---- locations ---- */
// Share of the "if nothing changes" estimate by location, for each day. Each row sums to that day's total.
const LOC_ORDER: LocId[] = ['hub', 'northeast', 'caribbean', 'latin', 'transatlantic', 'domestic']
const LOC_BASE: number[][] = [[3, 0, 5, 0, 0, 0], [8, 0, 13, 2, 0, 0], [22, 9, 7, 4, 3, 2], [31, 14, 8, 7, 5, 3], [31, 14, 8, 7, 5, 3], [31, 14, 8, 7, 5, 3]]
export const LOCATIONS: { id: LocId; name: string; about: string; view: View }[] = [
  { id: 'hub', name: 'Primary hub', about: 'Every route through the primary hub is affected once the cone reaches it.', view: { lat: 4, lon: -84, d: 2.5, fy: .3 } },
  { id: 'northeast', name: 'Northeast stations', about: 'Four routes between the primary hub and the Northeast.', view: { lat: 36, lon: -77, d: 2.3 } },
  { id: 'caribbean', name: 'Caribbean stations', about: 'Three Caribbean routes sit on the storm’s track and are the first to enter the cone.', view: { lat: 19, lon: -71, d: 2.2 } },
  { id: 'latin', name: 'Latin America stations', about: 'Five routes south from the primary hub.', view: { lat: 6, lon: -74, d: 2.7 } },
  { id: 'transatlantic', name: 'Transatlantic stations', about: 'Two long-haul routes from the primary hub.', view: { lat: 42, lon: -42, d: 3.1 } },
  { id: 'domestic', name: 'Other domestic stations', about: 'Two routes from the primary hub to the Midwest and the West Coast.', view: { lat: 36, lon: -100, d: 2.7 } },
  { id: 'hub2', name: 'Second hub', about: 'Outside the forecast cone on every day. The recommended plan moves aircraft and connections here.', view: { lat: 31, lon: -96, d: 2.4 } },
]
export const OVERVIEW: View = { lat: 22, lon: -76, d: 2.55 }

/** Split `total` across `weights` in whole units (largest remainder), so the parts always sum to the total. */
export function allocate(total: number, weights: number[]) {
  const w = sum(weights) || 1, raw = weights.map(x => x * total / w), out = raw.map(Math.floor)
  raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, total - sum(out)).forEach(([, i]) => out[i]++)
  return out
}
/** Exposure by location for a day. Rows sum to exposure(day, applied).total. */
export function byLocation(day: number, applied: Applied) {
  const e = exposure(day, applied), net = e.total === e.baseTotal ? LOC_BASE[day] : allocate(e.total, LOC_BASE[day])
  return LOCATIONS.map(l => { const i = LOC_ORDER.indexOf(l.id); return { ...l, total: i < 0 ? 0 : net[i], baseTotal: i < 0 ? 0 : LOC_BASE[day][i], routes: l.id === 'hub2' ? 0 : routesAtRisk(day, l.id) } })
}

/* ---- warnings ---- */
export type Warning = { id: string; day: number; level: 'watch' | 'warning' | 'action' | 'done'; title: string; body: string; focus: LocId | 'storm' }
/** Warnings raised up to and including `day`, newest first. */
export function warnings(day: number, applied: Applied): Warning[] {
  const moved = applied.move, all = ACTIONS.every(a => applied[a.id])
  const list: Warning[] = [
    { id: 'formed', day: 0, level: 'watch', focus: 'storm', title: 'Hurricane forming over the Atlantic',
      body: 'Satellite and weather data show a storm strengthening east of the Caribbean. Forecast landfall is five days away and the track runs towards the primary hub.' },
    { id: 'caribbean', day: 1, level: 'warning', focus: 'caribbean', title: 'Forecast cone reaches three Caribbean routes',
      body: 'Three routes between the primary hub and the Caribbean are now inside the 72-hour forecast cone. These are the first flights likely to be disrupted.' },
    { id: 'hub', day: 2, level: 'warning', focus: 'hub', title: 'Primary hub is inside the forecast cone',
      body: `The cone now covers the primary hub, so ${routesAtRisk(2)} of ${ROUTES_TOTAL} routes are at risk. The second hub stays outside the cone.` },
    { id: 'plan', day: ISSUED, level: all ? 'done' : 'action', focus: 'hub', title: all ? 'Recommended plan applied' : 'Three actions recommended',
      body: all
        ? `All three recommended actions are applied. The estimate for the landfall window is ${usd(exposure(ISSUED, ALL).total)} instead of ${usd(exposure(ISSUED, NONE).total)}.`
        : `The estimate for the landfall window is ${usd(exposure(ISSUED, NONE).total)} if nothing changes. Applying all three recommended actions brings it to ${usd(exposure(ISSUED, ALL).total)}.` },
    { id: 'deadline', day: 4, level: moved ? 'done' : 'action', focus: 'hub2', title: moved ? 'Aircraft are moving to the second hub' : 'Last day to move aircraft',
      body: moved
        ? `${AIRCRAFT} aircraft leave the primary hub for the second hub ahead of landfall.`
        : `Aircraft still at the primary hub tomorrow will be grounded through landfall. Moving ${AIRCRAFT} of them today lowers the estimate by ${usd(saving('move'))}.` },
    { id: 'landfall', day: 5, level: 'warning', focus: 'storm', title: 'Forecast landfall at the primary hub',
      body: 'The storm reaches the primary hub. From here the estimate is the cost the airline carries through the landfall window.' },
  ]
  return list.filter(w => w.day <= day).reverse()
}

/** 68 -> "$6.8M" */
export function usd(tenths: number) { return tenths ? `$${(tenths / 10).toFixed(1)}M` : '$0' }
