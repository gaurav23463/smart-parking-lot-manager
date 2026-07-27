'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('parking-user')
    if (!stored) {
      router.replace('/login')
      return
    }
    setReady(true)
  }, [router])

  if (!ready) return null
  return <>{children}</>
}
