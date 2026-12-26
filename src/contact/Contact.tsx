import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Mail, Phone, Copy, ArrowUpRight, Send } from 'lucide-react'
import { profile } from '../data/profile'
import { Venom } from '../components/Venom'
import { keys, fields, limits, validate, body, type Message } from './message'

const SocialDock = lazy(() => import('../components/SocialDock'))

export function MessageForm({
  api = import.meta.env.VITE_CONTACT_MODE === 'api',
  openDraft = (url: string) => {
    location.href = url
  },
}: {
  api?: boolean
  openDraft?: (url: string) => void
}) {
  const [errors, setErrors] = useState<Partial<Message>>({}),
    [status, setStatus] = useState(''),
    [pending, setPending] = useState(false)
  const submitButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const button = submitButton.current
    if (!button || typeof IntersectionObserver === 'undefined') return
    // Both animated conic gradients otherwise repaint even far outside the viewport.
    const observer = new IntersectionObserver(([entry]) => {
      button.toggleAttribute('data-offscreen', !entry.isIntersecting)
    })
    observer.observe(button)
    return () => observer.disconnect()
  }, [])

  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (active.current) return
    const form = e.currentTarget,
      values = Object.fromEntries(new FormData(form))
    const { data, errors } = validate(values as Message)
    setErrors(errors)
    const invalid = keys.find((k) => errors[k])
    if (invalid) {
      setStatus('Please check the highlighted fields.')
      form.querySelector<HTMLElement>('#' + invalid)?.focus()
      return
    }
    if (values.website) {
      setStatus('Unable to process this request.')
      return
    }
    if (!api) {
      setStatus(
        'Draft requested. Send it in your email app, or copy my address above if the app doesn’t open.',
      )
      openDraft(
        profile.mailto +
          '?subject=' +
          encodeURIComponent(data.subject || 'Portfolio enquiry') +
          '&body=' +
          encodeURIComponent(body(data)),
      )
      return
    }
    const controller = new AbortController()
    active.current = controller
    const timeout = setTimeout(() => controller.abort(), 10000)
    setPending(true)
    setStatus('Submitting…')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, website: values.website }),
        signal: controller.signal,
      })
      if (response.status === 429) {
        setStatus('Too many requests. Please try again in a minute.')
        return
      }
      if (!response.ok || (await response.json()).state !== 'accepted') throw Error()
      setStatus('Message submitted.')
      form.reset()
    } catch {
      setStatus(
        controller.signal.aborted
          ? 'Request timed out. Your text is still here.'
          : 'Submission failed. Try again or email me directly.',
      )
    } finally {
      clearTimeout(timeout)
      active.current = null
      setPending(false)
    }
  }
  return (
    <form noValidate onSubmit={submit} aria-label="Contact form">
      <input hidden name="website" autoComplete="off" tabIndex={-1} />
      {keys.map((k) => {
        const attrs = {
          id: k,
          name: k,
          maxLength: limits[k],
          required: k !== 'subject',
          readOnly: pending,
          'aria-invalid': !!errors[k],
          'aria-describedby': errors[k] ? k + '-error' : undefined,
        }
        return (
          <div key={k}>
            <label htmlFor={k}>
              {fields[k]}
              {k === 'subject' && <span> (optional)</span>}
            </label>
            {k === 'message' ? (
              <textarea {...attrs} rows={4} />
            ) : (
              <input
                {...attrs}
                type={k === 'email' ? 'email' : 'text'}
                autoComplete={k === 'subject' ? 'off' : k}
              />
            )}
            {errors[k] && <small id={k + '-error'}>{errors[k]}</small>}
          </div>
        )
      })}
      <button ref={submitButton} className="metal precise" disabled={pending}>
        <i>
          <Send size={17} />
        </i>
        <span>{api ? (pending ? 'Submitting…' : 'Send message') : 'Open email app'}</span>
      </button>
      <p role="status">{status || (!api ? 'Opens a draft for you to review and send.' : '')}</p>
    </form>
  )
}
const routes = [
  [Mail, 'Email', profile.mailto, profile.email],
  [Phone, 'Phone', profile.tel, profile.phone],
] as const
export function Contact() {
  const [notice, setNotice] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setNotice('Email copied.')
    } catch {
      setNotice('Select the address above to copy it manually.')
    }
  }
  return (
    <section id="contact" className="wrap chapter">
      <h2 tabIndex={-1}>
        Get in <em>touch.</em>
      </h2>
      <p>Have a project in mind or an opportunity to discuss? I’d love to hear from you.</p>
      <div className="contact-grid">
        <div className="routes">
          {routes.map(([Icon, label, href, text], i) => (
            <div className="contact-route" key={label}>
              <a href={href} target={i >= 2 ? '_blank' : undefined} rel="noopener">
                <Icon size={21} strokeWidth={1.5} />
                <span>
                  <small>{label}</small>
                  {text}
                </span>
                {i !== 0 && <ArrowUpRight size={17} />}
              </a>
              {i === 0 && (
                <button aria-label="Copy email" className="icon" onClick={copy}>
                  <Copy size={18} />
                </button>
              )}
            </div>
          ))}
          <p role="status">{notice}</p>
          <Venom />
        </div>
        <MessageForm />
      </div>
      <Suspense fallback={null}>
        <SocialDock />
      </Suspense>
    </section>
  )
}
