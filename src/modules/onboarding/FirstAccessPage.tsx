import { useEffect } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/hooks/useAuth'
import { RouteLoadingFallback } from '../../shared/components/RouteLoadingFallback'
import { shouldShowFirstAccess } from './firstAccess'
import { useFirstAccessTour } from './useFirstAccessTour'

export function FirstAccessPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const { start } = useFirstAccessTour()
  const replay = params.get('rever') === '1'
  const eligible = Boolean(user && (replay || shouldShowFirstAccess(user)))

  useEffect(() => {
    if (eligible) start(replay)
  }, [eligible, replay, start])

  if (!user) return <Navigate to="/login" replace />
  if (!eligible) return <Navigate to="/inicio" replace />
  return <RouteLoadingFallback />
}
