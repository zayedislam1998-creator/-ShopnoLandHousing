'use client'

import SiteLogo from '@/components/common/SiteLogo'
import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react'

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export default function ResetPassword() {
  const token = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => '')
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<{ error: boolean; text: string } | null>(null)

  useEffect(() => {
    document.body.classList.add('authentication-bg')
    return () => document.body.classList.remove('authentication-bg')
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = data.get('password')
    if (token && password !== data.get('confirmPassword')) {
      setResult({ error: true, text: 'The passwords do not match.' })
      return
    }
    setPending(true)
    setResult(null)
    try {
      const response = await fetch('/api/auth/password-reset', {
        method: token ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(token ? { token, password } : { email: data.get('email') }),
      })
      const body = await response.json()
      setResult({
        error: !response.ok,
        text: response.ok
          ? token ? 'Password updated. You can now sign in.' : 'If the email belongs to an active staff account, a reset link will arrive shortly.'
          : body.error ?? 'Could not reset your password.',
      })
    } catch {
      setResult({ error: true, text: 'Could not connect. Please try again.' })
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="container py-5">
      <div className="card auth-card mx-auto" style={{ maxWidth: 430 }}>
        <div className="card-body p-4">
          <div className="text-center mb-4"><SiteLogo maxHeight={36} /></div>
          <h1 className="h4 text-center">Reset password</h1>
          {result && <p role={result.error ? 'alert' : 'status'} className={result.error ? 'text-danger' : 'text-success'}>{result.text}</p>}
          {!(token && result && !result.error) && (
            <form key={token ? 'change' : 'request'} onSubmit={submit}>
              {token ? (
                <>
                  <label className="form-label" htmlFor="password">New password</label>
                  <input className="form-control mb-3" id="password" name="password" type="password" autoComplete="new-password" minLength={12} required />
                  <label className="form-label" htmlFor="confirmPassword">Confirm new password</label>
                  <input className="form-control mb-3" id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required />
                </>
              ) : (
                <>
                  <label className="form-label" htmlFor="email">Staff email</label>
                  <input className="form-control mb-3" id="email" name="email" type="email" autoComplete="email" required />
                </>
              )}
              <button type="submit" className="btn btn-danger w-100" disabled={pending}>
                {pending ? 'Please wait…' : token ? 'Update password' : 'Send reset link'}
              </button>
            </form>
          )}
          <Link href="/account/login" className="d-block text-center mt-3">Back to sign in</Link>
        </div>
      </div>
    </main>
  )
}
