'use client'

import { useCallback, useEffect, useState } from 'react'

const REFRESH_EVENT = 'parking-refresh'

export function useDashboardRefresh() {
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const handler = () => setRefreshKey((k) => k + 1)
    window.addEventListener(REFRESH_EVENT, handler)
    return () => window.removeEventListener(REFRESH_EVENT, handler)
  }, [])

  return refreshKey
}

export function triggerRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REFRESH_EVENT))
  }
}
