import { Suspense } from 'react'
import { RouteLoadingFallback } from '../components/RouteLoadingFallback'
import { MotionRegion } from '../components/MotionRegion'
import { PushNotificationsPrompt } from '../../modules/alerts/components/PushNotificationsPrompt'
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useNewAlertsCount } from '../../modules/alerts/hooks/useAlerts'
import { useAuth } from '../../modules/auth/hooks/useAuth'
import { SidebarNovo } from './SidebarNovo'
import { TopBar } from '../components/TopBar'
import { DeferredQuickTransactionModal as QuickTransactionModal } from '../../modules/portfolio/components/DeferredQuickTransactionModal'
import { MobileNav } from './MobileNav'
import { ViewportProbe } from '../components/ViewportProbe'
import { useSidebarPreference } from '../stores/useSidebarPreference'
import { usePriceTargetMonitor } from '../../modules/alerts/hooks/usePriceTargetMonitor'
import { useFirstAccessTour } from '../../modules/onboarding/useFirstAccessTour'

export function AppShellNovo() {
  const tour = useFirstAccessTour()
  const alertMonitor = usePriceTargetMonitor()
  const { data: alertCount = 0 } = useNewAlertsCount()
  const { user } = useAuth()
  const { compact, setCompact } = useSidebarPreference(user?.id)
  const [lancamentoOpen, setLancamentoOpen] = useState(false)

  const fullName = user?.user_metadata?.full_name
  const accountName =
    typeof fullName === 'string' && fullName.trim()
      ? fullName
      : (user?.email?.split('@')[0] ?? 'Samuel')

  return (
    <div className="app-shell-novo flex h-dvh overflow-hidden bg-[#131313] text-white">
      {/* ── Sidebar desktop ── */}
      <SidebarNovo
        accountName={accountName}
        alertCount={alertCount}
        compact={compact}
        onToggle={() => setCompact(!compact)}
      />

      {/* ── Área principal ── */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#131313]">
        {/* A área segura fica fora da rolagem para nunca revelar conteúdo sob a barra de status. */}
        <div aria-hidden="true" className="h-[env(safe-area-inset-top)] shrink-0 md:hidden" />
        <TopBar
          alertCount={alertCount}
          onNovoLancamento={() => setLancamentoOpen(true)}
        />

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto pb-[calc(4rem+env(safe-area-inset-bottom))] md:px-10 md:pb-10">
          {alertMonitor.isError && <div role="status" aria-label="Verificação de alertas" className="m-4 rounded-xl border border-amber-500/30 p-3 text-sm text-amber-200">
            Não foi possível verificar novos alertas. Seus alertas existentes foram mantidos.
            <button type="button" className="ml-3 underline" disabled={alertMonitor.isFetching} onClick={() => void alertMonitor.refetch()}>Tentar novamente</button>
          </div>}
          <MotionRegion className="h-full"><Suspense fallback={<RouteLoadingFallback />}><Outlet /></Suspense></MotionRegion>
        </main>
      </div>

      {!tour.active && <PushNotificationsPrompt />}

      <MobileNav alertCount={alertCount} onNovoLancamento={() => setLancamentoOpen(true)} />
      <ViewportProbe />

      {/* ── Modal de lançamento rápido (global, disponível em todas as rotas) ── */}
      <QuickTransactionModal
        isOpen={lancamentoOpen}
        onClose={() => setLancamentoOpen(false)}
      />
    </div>
  )
}
