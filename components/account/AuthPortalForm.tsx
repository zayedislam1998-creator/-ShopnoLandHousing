'use client'

import { ArrowLeft, Building2, Eye, EyeOff, Home, LogIn, UserPlus } from 'lucide-react'
import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { useId, useState } from 'react'
import { signInDestination } from '@/app/(site)/account/sign-in-destination'
import { authLink } from '@/lib/auth-destination'
import { notifyAdminNotificationsUpdated } from '@/components/common/ContentUpdateListener'
import SiteLogo from '@/components/common/SiteLogo'
import RegistrationLocation from './RegistrationLocation'

type AuthPortalFormProps = {
  mode: 'login' | 'register'
  redirectTo: string
}

type SubmitStage = 'idle' | 'creating' | 'signing_in' | 'redirecting'

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = window.setTimeout(() => reject(new Error(message)), ms)
    promise.then(
      (value) => {
        window.clearTimeout(id)
        resolve(value)
      },
      (err) => {
        window.clearTimeout(id)
        reject(err)
      },
    )
  })
}

export default function AuthPortalForm({ mode, redirectTo }: AuthPortalFormProps) {
  const isRegister = mode === 'register'
  const formHeadingId = useId()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [accountType, setAccountType] = useState<'CUSTOMER' | 'VENDOR'>('CUSTOMER')
  const [showPassword, setShowPassword] = useState(false)
  const [stage, setStage] = useState<SubmitStage>('idle')
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  const [registered, setRegistered] = useState(false)
  const submitting = stage !== 'idle'

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (submitting || registered) return
    const form = new FormData(e.currentTarget)
    if (isRegister && (!firstName.trim() || !lastName.trim())) {
      setFeedback({ type: 'error', text: 'Enter your first and last name.' })
      return
    }
    if (isRegister && !form.get('thanaId')) {
      setFeedback({ type: 'error', text: 'Select your division, district and thana.' })
      return
    }
    let created = false
    setFeedback(null)
    setStage(isRegister ? 'creating' : 'signing_in')

    try {
      const normalizedEmail = email.trim().toLowerCase()

      if (isRegister) {
        const controller = new AbortController()
        const timer = window.setTimeout(() => controller.abort(), 20000)
        try {
          const res = await fetch('/api/account/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              firstName: firstName.trim(),
              lastName: lastName.trim(),
              email: normalizedEmail,
              phone: phone.trim(),
              password,
              accountType,
              divisionId: form.get('divisionId'),
              districtId: form.get('districtId'),
              thanaId: form.get('thanaId'),
            }),
          })
          const data = await res.json()
          if (!res.ok) {
            throw new Error(data.error || 'Could not create your account.')
          }
        } catch (fetchErr) {
          if (fetchErr instanceof Error && fetchErr.name === 'AbortError') {
            throw new Error('Registration request timed out. Please try again.')
          }
          throw fetchErr
        } finally {
          window.clearTimeout(timer)
        }
        created = true
        notifyAdminNotificationsUpdated()
        setRegistered(true)
        setStage('signing_in')
      }

      const signInRes = await withTimeout(
        signIn('credentials', {
          email: normalizedEmail,
          password,
          redirect: false,
        }),
        15000,
        created
          ? 'Account created, but auto sign-in timed out. Please sign in using the link below.'
          : 'Sign in request timed out. Please try again.',
      )

      if (!signInRes?.ok || signInRes.error) {
        throw new Error('Invalid email address or password. Please check and try again.')
      }

      const target = isRegister
        ? '/account'
        : await withTimeout(
            signInDestination(redirectTo),
            10000,
            'Destination lookup timed out.',
          ).catch(() => '/account')
      if (!target) throw new Error('Unable to verify your session. Please sign in again.')

      setStage('redirecting')
      setFeedback({
        type: 'success',
        text: isRegister ? 'Account created! Opening your dashboard...' : 'Signed in! Redirecting...',
      })
      window.location.assign(target)
    } catch (err) {
      setStage('idle')
      setFeedback({
        type: 'error',
        text: created ? 'Account created. Please sign in using the link below.'
          : err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      })
    }
  }

  return (
    <main className="member-auth">
      <section className="member-auth-card" aria-labelledby={formHeadingId}>
        <div className="member-auth-top">
          <Link href="/" aria-label="Home"><SiteLogo maxHeight={52} /></Link>
          <Link href="/" className="member-auth-back"><ArrowLeft size={16} /> Back to home</Link>
        </div>
        <h1 id={formHeadingId}>{isRegister ? 'Create an account' : 'Sign In'}</h1>
        <p className="member-auth-intro">
          {isRegister ? 'Choose how you plan to use your account.' : 'Enter your details to open your dashboard.'}
        </p>
        {feedback && (
          <div role="alert" className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-danger'} py-2`}>
            {feedback.text}
          </div>
        )}
        <form hidden={registered && !submitting} onSubmit={handleSubmit} aria-labelledby={formHeadingId}>
          <fieldset disabled={submitting} className="member-auth-fields">
            {isRegister && <>
              <div className="member-purpose" role="group" aria-label="Account type">
                <button type="button" aria-pressed={accountType === 'CUSTOMER'} onClick={() => setAccountType('CUSTOMER')}>
                  <Home size={17} /> Buyer / Customer
                </button>
                <button type="button" aria-pressed={accountType === 'VENDOR'} onClick={() => setAccountType('VENDOR')}>
                  <Building2 size={17} /> Owner / Vendor
                </button>
              </div>
              <div className="portal-form-field">
                <label htmlFor="first-name">First Name</label>
                <input id="first-name" name="firstName" autoComplete="given-name" required className="portal-input"
                  value={firstName} onChange={e => setFirstName(e.target.value)} />
              </div>
              <div className="portal-form-field">
                <label htmlFor="last-name">Last Name</label>
                <input id="last-name" name="lastName" autoComplete="family-name" required className="portal-input"
                  value={lastName} onChange={e => setLastName(e.target.value)} />
              </div>
            </>}
            <div className="portal-form-field">
              <label htmlFor="email">Email Address</label>
              <input id="email" name="email" type="email" autoComplete="username" spellCheck={false} required
                placeholder="you@example.com" className="portal-input" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            {isRegister && <>
              <div className="portal-form-field">
                <label htmlFor="phone">Phone <span>(optional)</span></label>
                <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+880 1XXX-XXXXXX"
                  className="portal-input" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <RegistrationLocation />
            </>}
            <div className="portal-form-field">
              <label htmlFor="password">Password</label>
              <div className="portal-password-wrap">
                <input id="password" name="password" type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'} className="portal-input"
                  placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                  minLength={isRegister ? 6 : undefined} required value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" className="portal-password-toggle" aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button type="submit" className="member-auth-submit" disabled={submitting} aria-busy={submitting}>
              {isRegister ? <UserPlus size={19} /> : <LogIn size={19} />}
              {stage === 'creating'
                ? 'Creating account...'
                : stage === 'signing_in'
                  ? 'Signing you in...'
                  : stage === 'redirecting'
                    ? 'Opening dashboard...'
                    : (isRegister ? 'Create Account' : 'Sign In')}
            </button>
          </fieldset>
        </form>
        <div className="member-auth-links">
          {isRegister ? <span>Already have an account? <Link href={authLink('login', registered ? '' : redirectTo)} prefetch={false}>Sign In</Link></span>
            : <span>Don&apos;t have an account? <Link href={authLink('register', redirectTo)} prefetch={false}>Create an account</Link></span>}
          {!isRegister && <Link href="/admin/auth/reset-password" prefetch={false}>Staff password recovery</Link>}
        </div>
      </section>
    </main>
  )
}
