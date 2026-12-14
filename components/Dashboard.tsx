'use client'

import { useEffect, useRef, useState } from 'react'
import { Globe } from './Globe'
import { Booking } from './Booking'
import {
  ACTIONS, AIRCRAFT, ALL, DAYS, ISSUED, LAST, LOCATIONS, NONE, OVERVIEW, PARTS, ROUTES_TOTAL, START,
  byLocation, exposure, inEffect, routesAtRisk, saving, usd, warnings,
  type ActionId, type Applied, type LocId,
} from '@/lib/scenario'

const PEAK = Math.max(...DAYS.map((_, d) => exposure(d, NONE).baseTotal))
const LEVEL = { watch: 'Watch', warning: 'Warning', action: 'Action needed', done: 'Done' } as const
type Selection = { kind: 'warning' | 'location'; id: string } | null

const Mark = () => (
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="19" stroke="currentColor" strokeWidth="4" />
    <path d="M8 45c14-3 34-13 48-27" stroke="var(--sky)" strokeWidth="4" strokeLinecap="round" />
  </svg>
)

export function Dashboard() {
  const [day, setDay] = useState<number>(START)
  const [applied, setApplied] = useState<Applied>(NONE)
  const [sel, setSel] = useState<Selection>(null)
  const [booking, setBooking] = useState(false)
  const [intro, setIntro] = useState(true)
  const [tour, setTour] = useState(false)
  const timers = useRef<number[]>([])

  const e = exposure(day, applied), prev = day > 0 ? exposure(day - 1, applied).total : null
  const on = inEffect(day, applied), anyOn = ACTIONS.some(a => on[a.id]), issued = day >= ISSUED
  const warns = warnings(day, applied), locs = byLocation(day, applied)
  const selWarn = sel?.kind === 'warning' ? warns.find(w => w.id === sel.id) : undefined
  const selLoc = sel?.kind === 'location' ? locs.find(l => l.id === sel.id) : undefined
  const focus: LocId | 'storm' | undefined = selWarn?.focus ?? selLoc?.id
  const view = focus === 'storm' ? 'storm' as const : focus ? LOCATIONS.find(l => l.id === focus)!.view : OVERVIEW

  const go = (d: number) => setDay(Math.max(0, Math.min(LAST, d)))
  const toggle = (id: ActionId) => setApplied(a => ({ ...a, [id]: !a[id] }))

  // the tour only changes the same state the controls change; it can be stopped at any point
  const stopTour = () => { timers.current.forEach(clearTimeout); timers.current = []; setTour(false) }
  const playTour = () => {
    stopTour(); setTour(true); setIntro(false); setSel(null); setApplied(NONE); setDay(0)
    const steps: (() => void)[] = [() => setDay(1), () => setDay(2), () => setDay(3), ...ACTIONS.map(a => () => setApplied(p => ({ ...p, [a.id]: true }))), () => setTour(false)]
    timers.current = steps.map((fn, i) => window.setTimeout(fn, 2400 * (i + 1)))
  }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const act = <T,>(fn: (v: T) => void) => (v: T) => { if (tour) stopTour(); fn(v) } // any manual input ends the tour

  const daysLeft = LAST - day
  return (
    <>
      <header className="top">
        <a className="lockup" href="https://almunakh.com" aria-label="Almunakh, back to almunakh.com"><Mark />Almunakh</a>
        <p className="sample"><span className="pill warn">Sample data</span><span className="sample-note">One fictional airline and an invented storm. Not live data.</span></p>
        <a className="back" href="https://almunakh.com">almunakh.com</a>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setBooking(true)}>Book a call</button>
      </header>

      <main className="dash">
        <h1 className="sr-only">Almunakh sample dashboard: a hurricane approaching an airline’s primary hub</h1>

        {(intro || tour) && (
          <section className="intro" aria-label="Introduction">
            <p>{tour
              ? <><strong>Tour playing.</strong> {DAYS[day].note}{anyOn ? ' Recommended actions are being applied.' : ''}</>
              : <><strong>This is a sample dashboard.</strong> A fictional airline is two days from a hurricane’s forecast landfall at its primary hub. Move through the days, open a warning, or apply the recommended actions to see the estimate change.</>}</p>
            <div className="intro-actions">
              {tour ? <button type="button" className="btn btn-ghost btn-sm" onClick={stopTour}>Stop the tour</button>
                : <><button type="button" className="btn btn-ghost btn-sm" onClick={playTour}>Play the 20-second tour</button>
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => setIntro(false)}>Dismiss</button></>}
            </div>
          </section>
        )}

        <div className="c-left">
        {/* ---- exposure ---- */}
        <section className="card a-exposure" aria-labelledby="h-exp">
          <div className="card-top"><h2 id="h-exp" className="label">Estimated exposure</h2><span className="caption">3-day landfall window</span></div>
          <p className="hero-figure" aria-live="polite">
            <strong>{usd(e.total)}</strong>
            {anyOn && <s aria-label={`was ${usd(e.baseTotal)} if nothing changes`}>{usd(e.baseTotal)}</s>}
          </p>
          <p className="caption">
            {anyOn ? `With the applied actions, as estimated ${DAYS[day].label === 'Landfall' ? 'at landfall' : DAYS[day].label}.`
              : prev === null ? `First estimate, ${DAYS[day].label}.`
              : e.total === prev ? `Unchanged from the day before.`
              : `${e.total > prev ? 'Up' : 'Down'} ${usd(Math.abs(e.total - prev))} from the day before.`}
          </p>
          <dl className="rows">
            {PARTS.map((name, i) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd className="track"><i className="ghost" style={{ width: `${e.base[i] / 31 * 100}%` }} /><i style={{ width: `${e.parts[i] / 31 * 100}%` }} /></dd>
                <dd className="num">{usd(e.parts[i])}</dd>
              </div>
            ))}
          </dl>
          <p className="stat"><strong>{routesAtRisk(day)} of {ROUTES_TOTAL}</strong><span>routes inside the 72-hour forecast cone</span></p>
        </section>

        {/* ---- warnings ---- */}
        <section className="card a-warnings" aria-labelledby="h-warn">
          <div className="card-top"><h2 id="h-warn" className="label">Warnings</h2><span className="caption">{warns.length} raised so far</span></div>
          <ul className="list">
            {warns.map(w => (
              <li key={w.id}>
                <button type="button" className={'row' + (selWarn?.id === w.id ? ' on' : '')} aria-pressed={selWarn?.id === w.id}
                  onClick={() => act(setSel)(selWarn?.id === w.id ? null : { kind: 'warning', id: w.id })}>
                  <span className={'pill ' + w.level}>{LEVEL[w.level]}</span>
                  <span className="row-title">{w.title}</span>
                  <span className="caption">{DAYS[w.day].label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        </div>
        <div className="c-mid">
        {/* ---- globe ---- */}
        <section className="panel a-globe" aria-label="Globe">
          <Globe state={{ day, net: e.total / PEAK, base: e.baseTotal / PEAK, move: on.move, cancel: on.cancel, rebook: on.rebook, view }}>
            <div className="tag l" data-at="storm" data-on="1"><i /><span><b>Hurricane</b>{daysLeft ? `Forecast landfall in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}` : 'Forecast landfall today'}</span></div>
            <div className="tag warn l" data-at="hub" data-on={day < 2 ? '1' : '0'}><i /><span><b>Primary hub</b>Outside the cone</span></div>
            <div className={'tag fig ' + (anyOn ? 'go' : 'warn')} data-at="column" data-on={day >= 2 ? '1' : '0'}><i /><span><b>Primary hub</b><strong>{usd(locs[0].total)}</strong></span></div>
            <div className={'tag l ' + (on.move ? 'go' : 'sky')} data-at="hub2" data-on="1"><i /><span><b>Second hub</b>{on.move ? `Receives ${AIRCRAFT} aircraft` : 'Outside the cone'}</span></div>
          </Globe>
          <div className="globe-note">
            <p className="label">{DAYS[day].label}</p>
            <p>{DAYS[day].note}</p>
          </div>
          {(selWarn || selLoc) && (
            <div className="detail" role="region" aria-label="Detail" aria-live="polite">
              <div className="card-top">
                {selWarn ? <span className={'pill ' + selWarn.level}>{LEVEL[selWarn.level]}</span> : <span className="pill">Location</span>}
                <button type="button" className="icon-btn" onClick={() => setSel(null)} aria-label="Close detail">×</button>
              </div>
              <h3>{selWarn?.title ?? selLoc!.name}</h3>
              <p>{selWarn?.body ?? selLoc!.about}</p>
              {selWarn && <p className="caption">Raised {DAYS[selWarn.day].label === 'Landfall' ? 'at landfall' : DAYS[selWarn.day].label}.</p>}
              {selLoc && (
                <dl className="facts">
                  <div><dt>Exposure, {DAYS[day].label.toLowerCase()}</dt><dd>{usd(selLoc.total)}{selLoc.total !== selLoc.baseTotal && <s>{usd(selLoc.baseTotal)}</s>}</dd></div>
                  <div><dt>Routes inside the cone</dt><dd>{selLoc.routes}</dd></div>
                </dl>
              )}
            </div>
          )}
          <p className="hint" aria-hidden="true">Drag to look around</p>
        </section>

        {/* ---- days: the chart is also the day selector ---- */}
        <section className="card a-days" aria-labelledby="h-days">
          <div className="card-top">
            <h2 id="h-days" className="label">Exposure by day</h2>
            <div className="stepper">
              <button type="button" className="icon-btn" onClick={() => act(go)(day - 1)} disabled={day === 0} aria-label="Previous day">←</button>
              <span aria-live="polite">{DAYS[day].label}</span>
              <button type="button" className="icon-btn" onClick={() => act(go)(day + 1)} disabled={day === LAST} aria-label="Next day">→</button>
            </div>
          </div>
          <div className="chart" role="group" aria-label="Estimated exposure as of each day. Select a day.">
            {DAYS.map((d, i) => {
              const x = exposure(i, applied), cut = x.total !== x.baseTotal
              return (
                <button type="button" key={d.label} className={'col' + (i === day ? ' on' : '')} aria-pressed={i === day} onClick={() => act(go)(i)}
                  aria-label={`${d.label}: ${usd(x.total)}${cut ? `, ${usd(x.baseTotal)} if nothing changes` : ''}`}>
                  <span className="plot">
                    {cut && <span className="ref" style={{ bottom: `${x.baseTotal / PEAK * 100}%` }} />}
                    <span className="bar" style={{ height: `${x.total / PEAK * 100}%` }}>
                      {(i === day || (i === LAST && day !== LAST - 1)) && <span className="val">{usd(x.total)}</span>}
                    </span>
                  </span>
                  <span className="x">{i === LAST ? 'Landfall' : `${LAST - i}d`}</span>
                  <span className="tip" role="presentation"><strong>{usd(x.total)}</strong> {d.label.toLowerCase()}{cut && <><br />{usd(x.baseTotal)} if nothing changes</>}</span>
                </button>
              )
            })}
          </div>
          <p className="legend caption"><span><i className="k-bar" />Estimate as of each day{ACTIONS.some(a => applied[a.id]) ? ', with applied actions' : ''}</span>{ACTIONS.some(a => applied[a.id]) && <span><i className="k-ref" />If nothing changes</span>}</p>
          <table className="sr-only">
            <caption>Estimated exposure by day</caption>
            <thead><tr><th>Day</th><th>Estimate</th><th>If nothing changes</th></tr></thead>
            <tbody>{DAYS.map((d, i) => { const x = exposure(i, applied); return <tr key={d.label}><td>{d.label}</td><td>{usd(x.total)}</td><td>{usd(x.baseTotal)}</td></tr> })}</tbody>
          </table>
        </section>

        </div>
        <div className="c-right">
        {/* ---- recommended actions ---- */}
        <section className="card a-actions" aria-labelledby="h-act">
          <div className="card-top"><h2 id="h-act" className="label">Recommended actions</h2><span className="caption">{issued ? 'Before landfall' : `Issued ${DAYS[ISSUED].label}`}</span></div>
          {!issued && (
            <p className="notice">No actions are recommended yet on this day. <button type="button" className="link" onClick={() => act(go)(ISSUED)}>Go to {DAYS[ISSUED].label}</button></p>
          )}
          <ol className="actions">
            {ACTIONS.map(a => (
              <li key={a.id} className={applied[a.id] && issued ? 'applied' : ''}>
                <div>
                  <h3>{a.title}</h3>
                  <p>{a.body}</p>
                  <p className="effect">Expected effect: <strong>{usd(saving(a.id))} lower</strong></p>
                </div>
                <button type="button" className={'btn btn-sm ' + (applied[a.id] ? 'btn-ghost' : 'btn-go')} aria-pressed={applied[a.id]} disabled={!issued} onClick={() => act(toggle)(a.id)}>
                  {applied[a.id] ? 'Undo' : 'Apply'}
                </button>
              </li>
            ))}
          </ol>
          <div className="card-foot">
            <p><span>Estimate</span><span>{anyOn && <s>{usd(e.baseTotal)}</s>}<strong className={anyOn ? 'go' : ''}>{usd(e.total)}</strong></span></p>
            <button type="button" className="link" disabled={!issued} onClick={() => act(setApplied)(ACTIONS.every(a => applied[a.id]) ? NONE : ALL)}>
              {ACTIONS.every(a => applied[a.id]) ? 'Undo all' : 'Apply all three'}
            </button>
          </div>
        </section>

        {/* ---- locations ---- */}
        <section className="card a-locations" aria-labelledby="h-loc">
          <div className="card-top"><h2 id="h-loc" className="label">Exposure by location</h2><span className="caption">Sums to {usd(e.total)}</span></div>
          <ul className="list">
            {locs.map(l => (
              <li key={l.id}>
                <button type="button" className={'row loc' + (selLoc?.id === l.id ? ' on' : '')} aria-pressed={selLoc?.id === l.id}
                  onClick={() => act(setSel)(selLoc?.id === l.id ? null : { kind: 'location', id: l.id })}>
                  <span className="row-title">{l.name}</span>
                  <span className="track"><i className="ghost" style={{ width: `${l.baseTotal / 31 * 100}%` }} /><i style={{ width: `${l.total / 31 * 100}%` }} /></span>
                  <span className="num">{usd(l.total)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        </div>

        <footer className="foot caption">
          <p>Sample data. The airline, the storm, and every figure on this page are invented to show how the dashboard reads. They are not customer results, and nothing here is live.</p>
          <p><a className="link" href="https://almunakh.com">almunakh.com</a> · <a className="link" href="mailto:contact@almunakh.com">contact@almunakh.com</a> · New York City</p>
        </footer>
      </main>

      <Booking open={booking} onClose={() => setBooking(false)} />
    </>
  )
}
