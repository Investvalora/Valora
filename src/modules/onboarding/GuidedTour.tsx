import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, BellRing, Search } from 'lucide-react'
import { usePushNotifications } from '../alerts/hooks/usePushNotifications'
import { assetLessons, tourSteps } from './tourSteps'
import { useFirstAccessTour } from './useFirstAccessTour'
import { useTourPosition } from './useTourPosition'
import './GuidedTour.css'
import { useIsMobile } from '../../shared/hooks/useIsMobile'

const focusable =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'

export function GuidedTour() {
  const tour = useFirstAccessTour()
  const currentStep =
    tourSteps.find((item) => item.id === tour.stepId) ?? tourSteps[0]
  const isMobile = useIsMobile()
  const step =
    currentStep.id === 'nav-wallets'
      ? {
          ...currentStep,
          body: isMobile
            ? 'Estes cartões coloridos dão acesso às suas carteiras. Deslize essa área da direita para a esquerda para abrir e gerenciar suas carteiras. Você também pode tocar nela ou avançar.'
            : 'Clique em Carteiras na barra lateral para criar, selecionar e gerenciar suas carteiras. Você também pode continuar com Próximo.',
        }
      : currentStep
  const index = tourSteps.indexOf(currentStep)
  const last = index === tourSteps.length - 1
  const panel = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const id = useId()
  const position = useTourPosition(step.target, panel, step.id)
  const [lesson, setLesson] = useState(0)
  const [expandedChartTip, setExpandedChartTip] = useState(false)
  const compactChartTip =
    step.id === 'chart' && position.shortViewport && !expandedChartTip
  const push = usePushNotifications()
  const blocked = push.supported && Notification.permission === 'denied'
  const canEnable =
    push.supported && push.configured && !blocked && !push.enabled

  useEffect(() => {
    if (!position.modalOpen) heading.current?.focus({ preventScroll: true })
  }, [step.id, position.modalOpen])

  useEffect(() => {
    if (position.modalOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        tour.finish()
        return
      }
      if (event.key !== 'Tab') return
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`),
      )
      const suggestions = document.getElementById('asset-search-suggestions')
      if (step.id === 'search' && suggestions) targets.push(suggestions)
      const roots = [...targets, panel.current].filter(
        (root): root is HTMLElement => Boolean(root),
      )
      const items = Array.from(
        new Set(
          roots.flatMap((root) => [
            root,
            ...root.querySelectorAll<HTMLElement>(focusable),
          ]),
        ),
      ).filter(
        (item) =>
          item.matches(focusable) &&
          item.getClientRects().length > 0 &&
          item.getAttribute('aria-hidden') !== 'true' &&
          item.tabIndex >= 0,
      )
      if (!items.length) return
      const current = items.indexOf(document.activeElement as HTMLElement)
      if (
        current === -1 ||
        (event.shiftKey && current === 0) ||
        (!event.shiftKey && current === items.length - 1)
      ) {
        event.preventDefault()
        items[event.shiftKey ? items.length - 1 : 0].focus({
          preventScroll: true,
        })
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [step.target, step.id, position.modalOpen, tour])

  function interact() {
    const target = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`),
    ).find(
      (item) =>
        item.getBoundingClientRect().width > 0 &&
        !item.closest('[aria-hidden="true"], [inert]'),
    )
    if (step.id === 'search' || step.id === 'compare')
      target
        ?.querySelector<HTMLInputElement>('input')
        ?.focus({ preventScroll: true })
    else target?.click()
  }

  const actions: Record<string, string> = {
    'information-help': 'Ver uma explicação',
    'nav-wallets': 'Abrir carteiras',
    wallets: 'Criar uma carteira',
    search: 'Digitar na busca',
    alert: 'Configurar alerta',
    compare: 'Buscar para comparar',
  }
  const rect = position.spotlight
  const bottom = rect ? rect.top + rect.height : 0
  // Um caminho vazado não depende da interpretação de máscaras SVG pelo Safari.
  const cutout = rect
    ? `M${rect.left + 16} ${rect.top}h${Math.max(0, rect.width - 32)}q16 0 16 16v${Math.max(0, rect.height - 32)}q0 16 -16 16h-${Math.max(0, rect.width - 32)}q-16 0 -16 -16v-${Math.max(0, rect.height - 32)}q0 -16 16 -16Z`
    : ''

  return createPortal(
    <div
      className="guided-tour-layer"
      data-testid="guided-tour"
      hidden={position.modalOpen}
    >
      <svg
        className="guided-tour-shade"
        aria-hidden="true"
        width="100%"
        height="100%"
      >
        <path
          d={`M0 0H100000V100000H0Z ${cutout}`}
          fillRule="evenodd"
          fill="rgb(0 0 0 / 65%)"
        />
      </svg>
      {rect && !(step.id === 'nav-wallets' && isMobile) && (
        <div aria-hidden="true" className="guided-tour-focus" style={rect} />
      )}
      {rect ? (
        <>
          <div
            className="guided-tour-block"
            style={{ top: 0, left: 0, right: 0, height: rect.top }}
          />
          <div
            className="guided-tour-block"
            style={{ top: bottom, left: 0, right: 0, bottom: 0 }}
          />
          <div
            className="guided-tour-block"
            style={{
              top: rect.top,
              left: 0,
              width: rect.left,
              height: rect.height,
            }}
          />
          <div
            className="guided-tour-block"
            style={{
              top: rect.top,
              left: rect.left + rect.width,
              right: 0,
              height: rect.height,
            }}
          />
        </>
      ) : (
        <div className="guided-tour-block" style={{ inset: 0 }} />
      )}

      <div
        ref={panel}
        role="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        className="guided-tour-card"
        style={position.card}
      >
        {position.side !== 'docked' && (
          <span
            aria-hidden="true"
            className={`guided-tour-arrow guided-tour-arrow-${position.side}`}
            style={{ left: position.arrowLeft }}
          />
        )}
        <div className="guided-tour-card-content">
          <header className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#a9d7ec]">
              Conheça o Valora
              <span className="ml-1 text-white/40 tabular-nums">
                {index + 1}/{tourSteps.length}
              </span>
            </div>
            <button
              type="button"
              className="min-h-9 rounded-lg px-1 text-xs text-white/60 hover:text-white"
              onClick={tour.finish}
              disabled={last && push.busy}
            >
              Pular
            </button>
            {step.id === 'chart' && position.shortViewport && (
              <button
                type="button"
                className="min-h-11 rounded-lg px-1 text-xs text-[#9cddff]"
                onClick={() => setExpandedChartTip((value) => !value)}
              >
                {compactChartTip ? 'Ler dica' : 'Recolher'}
              </button>
            )}
          </header>
          {compactChartTip && (
            <p className="text-xs text-white/75">
              Experimente os períodos do gráfico.
            </p>
          )}
          <div
            key={step.id}
            className="guided-tour-reveal"
            hidden={compactChartTip}
          >
            <h2
              ref={heading}
              tabIndex={-1}
              id={`${id}-title`}
              className="text-[17px] font-semibold leading-snug tracking-tight text-white outline-none"
            >
              {step.title}
            </h2>
            <p
              id={`${id}-body`}
              hidden={position.editingSearch || step.id === 'types'}
              className="mt-2 text-xs leading-relaxed text-white/75"
            >
              {step.body}
            </p>
            {step.id === 'types' && (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor={`${id}-lesson`}
                    className="shrink-0 text-xs text-white/65"
                  >
                    Tipo de ativo
                  </label>
                  <select
                    id={`${id}-lesson`}
                    className="min-h-10 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 text-base text-white"
                    value={lesson}
                    onChange={(event) => setLesson(Number(event.target.value))}
                  >
                    {assetLessons.map((item, itemIndex) => (
                      <option key={item.name} value={itemIndex}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <p
                  key={lesson}
                  className="guided-tour-definition text-xs leading-relaxed text-white/75"
                  aria-live="polite"
                >
                  {assetLessons[lesson].text}
                </p>
              </div>
            )}
            {actions[step.id] && rect && !position.editingSearch && (
              <button
                type="button"
                onClick={interact}
                className="mt-1 flex min-h-10 items-center gap-2 rounded-lg text-xs font-medium text-[#9cddff] hover:text-white"
              >
                {step.id === 'search' && (
                  <Search size={16} aria-hidden="true" />
                )}
                {actions[step.id]}
              </button>
            )}
            {last && (
              <div className="mt-4 space-y-2">
                {canEnable && (
                  <button
                    type="button"
                    onClick={() => void push.toggle()}
                    disabled={push.busy || !push.ready}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#3f7dff] px-3 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <BellRing size={16} aria-hidden="true" />
                    {push.busy ? 'Ativando…' : 'Ativar notificações'}
                  </button>
                )}
                {push.enabled && (
                  <p role="status" className="text-sm text-emerald-300">
                    Notificações ativadas neste dispositivo.
                  </p>
                )}
                {blocked && (
                  <p className="text-xs text-white/65">
                    A permissão está bloqueada. Você pode liberá-la nas
                    configurações do navegador.
                  </p>
                )}
                {(!push.supported || !push.configured) && (
                  <p className="text-xs text-white/65">
                    As notificações push estão indisponíveis aqui. Seus alertas
                    podem ser consultados no Valora.
                  </p>
                )}
                {push.error && (
                  <p role="alert" className="text-xs text-rose-300">
                    {push.error}
                  </p>
                )}
              </div>
            )}
          </div>
          <nav
            aria-label="Navegação da apresentação"
            className="mt-2 flex items-center justify-between gap-3 pt-2"
          >
            <button
              type="button"
              onClick={tour.back}
              disabled={index === 0 || (last && push.busy)}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-white/80 disabled:opacity-30"
            >
              <ArrowLeft size={16} aria-hidden="true" /> Voltar
            </button>
            <button
              type="button"
              onClick={() => {
                ;(document.activeElement as HTMLElement)?.blur()
                if (last) tour.finish()
                else tour.next()
              }}
              disabled={last && push.busy}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#3f7dff] px-4 text-sm font-semibold text-white hover:bg-[#528aff] disabled:opacity-50"
            >
              {last ? 'Começar a usar' : 'Próximo'}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </nav>
        </div>
      </div>
    </div>,
    document.body,
  )
}
