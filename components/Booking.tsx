'use client'

import { useEffect, useRef, useState } from 'react'
import { DESTINATION, FIELDS, compose, openRequest, validate, type FieldId, type Request } from '@/lib/booking'

const EMPTY: Request = { name: '', email: '', company: '', industry: '', topic: '', times: '' }

export function Booking({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), heading = useRef<HTMLHeadingElement>(null)
  const [req, setReq] = useState<Request>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<FieldId, string>>>({})
  const [opened, setOpened] = useState(false) // the mail app has been asked to open
  const [copied, setCopied] = useState(false)

  // native <dialog>: focus is trapped, Escape closes, focus returns to the button that opened it
  useEffect(() => { const d = dialog.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  useEffect(() => { if (opened) heading.current?.focus() }, [opened])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validate(req); setErrors(errs)
    const first = FIELDS.find(f => errs[f.id])
    if (first) { document.getElementById(`bk-${first.id}`)?.focus(); return }
    openRequest(req); setOpened(true); setCopied(false)
  }
  const mail = compose(req), text = `To: ${DESTINATION}\nSubject: ${mail.subject}\n\n${mail.body}`
  const copy = () => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false))

  return (
    <dialog ref={dialog} className="booking" aria-labelledby="bk-h" onClose={onClose} onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div className="booking-inner">
        <div className="booking-head">
          <h2 id="bk-h" ref={heading} tabIndex={-1}>{opened ? 'Check your mail app' : 'Book a call'}</h2>
          <button type="button" className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Close">×</button>
        </div>

        {!opened ? (
          <form onSubmit={submit} noValidate>
            <p className="muted">This form opens a prefilled email to {DESTINATION} in your mail app. Nothing is sent or stored by this page; the request goes out when you send that email.</p>
            {FIELDS.map(f => (
              <div className={'field' + (errors[f.id] ? ' invalid' : '')} key={f.id}>
                <label htmlFor={`bk-${f.id}`}>{f.label}{f.required ? '' : <span className="muted"> (optional)</span>}</label>
                {f.type === 'select' ? (
                  <select id={`bk-${f.id}`} value={req[f.id]} onChange={e => setReq({ ...req, [f.id]: e.target.value })}>
                    <option value="">Choose one</option>
                    {f.options.map(o => <option key={o}>{o}</option>)}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea id={`bk-${f.id}`} rows={3} value={req[f.id]} onChange={e => setReq({ ...req, [f.id]: e.target.value })} />
                ) : (
                  <input id={`bk-${f.id}`} type={f.type} autoComplete={f.autoComplete} required={f.required} value={req[f.id]}
                    aria-invalid={!!errors[f.id]} aria-describedby={errors[f.id] ? `bk-${f.id}-err` : undefined}
                    onChange={e => setReq({ ...req, [f.id]: e.target.value })} />
                )}
                {errors[f.id] && <p className="error" id={`bk-${f.id}-err`}>{errors[f.id]}</p>}
              </div>
            ))}
            <div className="booking-actions">
              <button type="submit" className="btn btn-primary">Open the email</button>
              <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="booking-result">
            <p>We asked your mail app to open a draft addressed to <a className="link" href={mail.href}>{DESTINATION}</a>. Your request is not sent until you send that email, and this page cannot tell whether you have.</p>
            <p className="muted">If no draft opened, copy the message below and send it to {DESTINATION} from any email account.</p>
            <label htmlFor="bk-copy" className="sr-only">Message to send</label>
            <textarea id="bk-copy" readOnly rows={12} value={text} onFocus={e => e.currentTarget.select()} />
            <div className="booking-actions">
              <button type="button" className="btn btn-primary" onClick={copy}>{copied ? 'Copied' : 'Copy the message'}</button>
              <a className="btn btn-ghost" href={mail.href}>Open the email again</a>
              <button type="button" className="btn btn-ghost" onClick={() => setOpened(false)}>Edit</button>
            </div>
            <p className="sr-only" role="status">{copied ? 'Message copied.' : ''}</p>
          </div>
        )}
      </div>
    </dialog>
  )
}
