'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { registerUser } from '@/lib/user-api'

export default function SignupPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await registerUser(username, password, fullName)
      localStorage.setItem('parking-user', JSON.stringify(result.user))
      router.push('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">ParkOS</p>
          <h1 className="mt-2 text-2xl font-bold">Create a new user</h1>
          <p className="mt-2 text-sm text-muted-foreground">New users are saved in the local database.</p>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1 block text-sm font-medium">Full name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11 w-full rounded-xl border border-input bg-secondary/50 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} className="h-11 w-full rounded-xl border border-input bg-secondary/50 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 w-full rounded-xl border border-input bg-secondary/50 px-3 text-sm" />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <button type="submit" disabled={loading} className="flex h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
            {loading ? 'Creating account...' : 'Create account'}
          </button>
          <a href="/login" className="block text-center text-sm text-primary">Already have an account? Sign in</a>
        </form>
      </div>
    </div>
  )
}
