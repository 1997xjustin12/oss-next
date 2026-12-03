'use client'

import { useEffect, useState } from 'react'

/** Coming back sooner than this does not ask again. */
const MIN_AWAY_MS = 60_000

/**
 * A number that goes up when the visitor returns to a tab they had left, so a
 * page left open asks for its price again. Cheap: an unchanged price is answered
 * from the server's saved copy. Put it in the effect's dependencies.
 */
export function usePriceRefresh(): number {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let leftAt = 0
    function onVisibility() {
      if (document.visibilityState === 'hidden') leftAt = Date.now()
      else if (leftAt && Date.now() - leftAt >= MIN_AWAY_MS) setTick((n) => n + 1)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  return tick
}
