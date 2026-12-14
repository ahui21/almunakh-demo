// The one place that decides where a booking request goes. There is no backend and no
// calendar yet, so a request becomes a prefilled email. To switch to a scheduling link
// later, change DESTINATION and openRequest() here; the form does not need to change.
export const DESTINATION = 'contact@almunakh.com'

export const FIELDS = [
  { id: 'name', label: 'Name', required: true, type: 'text', autoComplete: 'name' },
  { id: 'email', label: 'Work email', required: true, type: 'email', autoComplete: 'email' },
  { id: 'company', label: 'Company', required: true, type: 'text', autoComplete: 'organization' },
  { id: 'industry', label: 'Industry', required: false, type: 'select', options: ['Airlines', 'Retail', 'Tourism', 'Other'] },
  { id: 'topic', label: 'What would you like to see?', required: false, type: 'textarea' },
  { id: 'times', label: 'Preferred times, with your time zone', required: false, type: 'text', autoComplete: 'off' },
] as const
export type FieldId = (typeof FIELDS)[number]['id']
export type Request = Record<FieldId, string>

export function validate(r: Request) {
  const errors: Partial<Record<FieldId, string>> = {}
  if (!r.name.trim()) errors.name = 'Enter your name.'
  if (!r.email.trim()) errors.email = 'Enter your work email.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.email.trim())) errors.email = 'Enter an email address like name@company.com.'
  if (!r.company.trim()) errors.company = 'Enter your company.'
  return errors
}

export function compose(r: Request) {
  const subject = `Call request from ${r.name.trim()} (${r.company.trim()})`
  const body = [
    'Hello Almunakh team,', '', 'I would like to book a call about the dashboard.', '',
    `Name: ${r.name.trim()}`, `Work email: ${r.email.trim()}`, `Company: ${r.company.trim()}`,
    `Industry: ${r.industry || 'Not given'}`, `What I would like to see: ${r.topic.trim() || 'Not given'}`,
    `Preferred times: ${r.times.trim() || 'Not given'}`, '', 'Thanks!',
  ].join('\n')
  return { subject, body, href: `mailto:${DESTINATION}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` }
}

/** Hands the request to the visitor's mail app. Nothing is stored or sent by this site. */
export function openRequest(r: Request) { window.location.href = compose(r).href }
