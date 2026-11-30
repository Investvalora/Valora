import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/hooks/useAuth'
import { deferPushPrompt } from '../alerts/hooks/usePushNotifications'
import { saveFirstAccess } from './firstAccess'
import { tourPath, tourSteps, type TourStepId } from './tourSteps'
import { FirstAccessTourContext } from './useFirstAccessTour'
import { useIsMobile } from '../../shared/hooks/useIsMobile'

const GuidedTour = lazy(() =>
  import('./GuidedTour').then((module) => ({ default: module.GuidedTour })),
)
const sessionKey = (userId: string) => `valora:guided-tour:${userId}`
interface Session {
  stepId: TourStepId
  ticker: string
}

function readSession(userId: string | undefined): Session | null {
  if (!userId) return null
  try {
    const value = JSON.parse(
      sessionStorage.getItem(sessionKey(userId)) ?? 'null',
    )
    if (
      value &&
      tourSteps.some((step) => step.id === value.stepId) &&
      typeof value.ticker === 'string' &&
      value.ticker.trim().length > 0 &&
      value.ticker.length <= 40
    )
      return { stepId: value.stepId, ticker: value.ticker }
  } catch {
    /* O guia funciona mesmo sem armazenamento na aba. */
  }
  return null
}

export function FirstAccessTourProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return (
    <TourSession key={user?.id ?? 'guest'} userId={user?.id}>
      {children}
    </TourSession>
  )
}

function TourSession({
  userId,
  children,
}: {
  userId?: string
  children: ReactNode
}) {
  const navigate = useNavigate()
  const navigateRef = useRef(navigate)
  const location = useLocation()
  const isMobile = useIsMobile()
  const [session, setSession] = useState<Session | null>(() =>
    readSession(userId),
  )
  const active = Boolean(userId && session)
  const step = session
    ? tourSteps.find((item) => item.id === session.stepId)
    : undefined
  const path = step
    ? (step.id === 'wallets' || step.id === 'navigate-assets') && isMobile
      ? '/inicio'
      : tourPath(step, session?.ticker ?? 'PETR4')
    : null

  useEffect(() => {
    if (!userId) return
    try {
      if (session)
        sessionStorage.setItem(sessionKey(userId), JSON.stringify(session))
      else sessionStorage.removeItem(sessionKey(userId))
    } catch {
      /* Preserva o progresso em memória. */
    }
  }, [userId, session])

  useEffect(() => {
    navigateRef.current = navigate
  }, [navigate])
  // Somente a mudança de dica troca a rota; a navegação interativa continua livre.
  useEffect(() => {
    if (path) navigateRef.current(path, { replace: true })
  }, [path])

  useEffect(() => {
    if (location.pathname.startsWith('/desempenho')) {
      setSession((current) =>
        current?.stepId === 'navigate-performance'
          ? { ...current, stepId: 'returns' }
          : current,
      )
    }
    if (location.pathname.startsWith('/ativos')) {
      setSession((current) =>
        current?.stepId === 'navigate-assets'
          ? { ...current, stepId: 'assets' }
          : current,
      )
    }
    const match = /^\/ativos\/explorar\/([^/]+)\/?$/.exec(location.pathname)
    if (!match) return
    let ticker: string
    try {
      ticker = decodeURIComponent(match[1])
    } catch {
      return
    }
    setSession((current) => {
      if (!current || current.stepId !== 'search') return current
      return { ...current, ticker, stepId: 'detail' }
    })
  }, [location.pathname])

  const start = useCallback(
    (replay: boolean) => {
      if (!userId) return
      if (!replay) saveFirstAccess(userId, 'pending')
      setSession((current) => current ?? { stepId: 'welcome', ticker: 'PETR4' })
    },
    [userId],
  )

  const finish = useCallback(() => {
    if (!userId) return
    saveFirstAccess(userId, 'completed')
    deferPushPrompt(userId)
    try {
      sessionStorage.removeItem(sessionKey(userId))
    } catch {
      /* A escolha já foi preservada em memória. */
    }
    setSession(null)
    navigate('/inicio', { replace: true })
    requestAnimationFrame(() =>
      document
        .querySelector('[data-tour="home-intro"]')
        ?.closest('main')
        ?.scrollTo?.({ top: 0, behavior: 'instant' }),
    )
  }, [userId, navigate])

  const next = useCallback(() => {
    setSession((current) => {
      if (!current) return current
      const index = tourSteps.findIndex((item) => item.id === current.stepId)
      const following = tourSteps[index + 1]
      return following ? { ...current, stepId: following.id } : current
    })
  }, [])

  const back = useCallback(() => {
    setSession((current) => {
      if (!current) return current
      const index = tourSteps.findIndex((item) => item.id === current.stepId)
      return index > 0
        ? { ...current, stepId: tourSteps[index - 1].id }
        : current
    })
  }, [])

  return (
    <FirstAccessTourContext.Provider
      value={{
        active,
        stepId: session?.stepId ?? null,
        ticker: session?.ticker ?? 'PETR4',
        start,
        next,
        back,
        finish,
      }}
    >
      {children}
      {active && (
        <Suspense fallback={null}>
          <GuidedTour />
        </Suspense>
      )}
    </FirstAccessTourContext.Provider>
  )
}
