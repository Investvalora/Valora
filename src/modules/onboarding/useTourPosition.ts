import { useLayoutEffect, useState, type RefObject } from 'react'

interface Rect {
  top: number
  left: number
  width: number
  height: number
}
interface Position {
  spotlight: Rect | null
  card: { top: number; left: number; width: number; maxHeight: number }
  side: 'above' | 'below' | 'docked'
  arrowLeft: number
  modalOpen: boolean
  editingSearch: boolean
  shortViewport: boolean
}

export function useTourPosition(
  target: string,
  panel: RefObject<HTMLDivElement>,
  stepId: string,
) {
  const [position, setPosition] = useState<Position>({
    spotlight: null,
    card: { top: 80, left: 12, width: 320, maxHeight: 420 },
    side: 'docked',
    arrowLeft: 24,
    modalOpen: false,
    editingSearch: false,
    shortViewport: false,
  })

  useLayoutEffect(() => {
    let frame = 0
    let scrolled = false
    let observed: HTMLElement | undefined
    let scrollArea: HTMLElement | undefined
    let previousRoom = ''
    let alreadyHadRoom = false
    const resize =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(schedule)
    if (panel.current) resize?.observe(panel.current)

    function measure() {
      frame = 0
      const viewport = window.visualViewport
      const top = viewport?.offsetTop ?? 0
      const left = viewport?.offsetLeft ?? 0
      const width = viewport?.width ?? window.innerWidth
      const height = viewport?.height ?? window.innerHeight
      const element = Array.from(
        document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`),
      ).find(
        (item) =>
          item.getBoundingClientRect().width > 0 &&
          !item.closest('[aria-hidden="true"], [inert]'),
      )
      const modalOpen = Boolean(
        document.querySelector('[role="dialog"][aria-modal="true"]'),
      )
      const editingSearch =
        stepId === 'search' &&
        Boolean(
          element?.contains(document.activeElement) ||
            document.getElementById('asset-search-suggestions'),
        )

      if (element !== observed) {
        if (observed) {
          resize?.unobserve(observed)
          observed.classList.remove('guided-tour-nav-target')
        }
        if (element) resize?.observe(element)
        if (target === 'nav-assets' || target === 'nav-performance')
          element?.classList.add('guided-tour-nav-target')
        observed = element
      }

      // Recorta o foco nos limites reais da área de conteúdo, sem iluminar
      // cabeçalhos fixos quando o usuário rola um gráfico ou uma tabela.
      const clip = {
        top: top + 6,
        left: left + 6,
        right: left + width - 6,
        bottom: top + height - 6,
      }
      let ancestor = element?.parentElement
      while (ancestor && ancestor !== document.body) {
        const style = getComputedStyle(ancestor)
        const bounds = ancestor.getBoundingClientRect()
        if (/auto|scroll|hidden|clip/.test(style.overflowY)) {
          clip.top = Math.max(clip.top, bounds.top)
          clip.bottom = Math.min(clip.bottom, bounds.bottom)
        }
        if (/auto|scroll|hidden|clip/.test(style.overflowX)) {
          clip.left = Math.max(clip.left, bounds.left)
          clip.right = Math.min(clip.right, bounds.right)
        }
        if (!scrollArea && /auto|scroll/.test(style.overflowY)) {
          scrollArea = ancestor
          previousRoom = ancestor.style.getPropertyValue('--tour-room')
          alreadyHadRoom = ancestor.classList.contains(
            'guided-tour-scroll-room',
          )
          ancestor.classList.add('guided-tour-scroll-room')
        }
        ancestor = ancestor.parentElement
      }

      const cardWidth = Math.min(344, width - 24)
      const maxHeight = Math.max(120, Math.min(390, height - 32))
      const cardHeight = Math.min(
        panel.current?.getBoundingClientRect().height || 210,
        maxHeight,
      )
      scrollArea?.style.setProperty('--tour-room', `${cardHeight + 32}px`)
      if (element && !modalOpen && !scrolled) {
        scrolled = true
        if (scrollArea) {
          const scrollTarget =
            stepId === 'selected-wallet'
              ? (element.closest('[data-tour="home-intro"]') ?? element)
              : element
          const delta =
            scrollTarget.getBoundingClientRect().top -
            Math.max(top + 12, clip.top + 12)
          scrollArea.scrollTo?.({
            top: Math.max(0, scrollArea.scrollTop + delta),
            behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')
              .matches
              ? 'instant'
              : 'smooth',
          })
        } else
          element.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
      }

      let spotlight: Rect | null = null
      if (element) {
        const rect = element.getBoundingClientRect()
        let bottom = rect.bottom
        if (stepId === 'search') {
          const suggestions = document.getElementById(
            'asset-search-suggestions',
          )
          if (suggestions)
            bottom = Math.max(
              bottom,
              suggestions.getBoundingClientRect().bottom,
            )
        }
        const padding = target.startsWith('nav-') ? 12 : 4
        const x = Math.max(clip.left, rect.left - padding)
        const y = Math.max(clip.top, rect.top - padding)
        const right = Math.min(clip.right, rect.right + padding)
        bottom = Math.min(clip.bottom, bottom + padding)
        if (right > x && bottom > y)
          spotlight = { left: x, top: y, width: right - x, height: bottom - y }
      }

      let cardTop = top + height - cardHeight - 16
      let side: Position['side'] = 'docked'
      if (spotlight) {
        const below = spotlight.top + spotlight.height + 16
        const above = spotlight.top - cardHeight - 16
        if (below + cardHeight <= top + height - 12) {
          cardTop = below
          side = 'below'
        } else if (above >= top + 12) {
          cardTop = above
          side = 'above'
        }
      }
      if (stepId === 'wallets' && width < 768) {
        side = 'docked'
        cardTop = top + height - cardHeight - 16
      }
      cardTop = Math.max(
        top + 12,
        Math.min(cardTop, top + height - cardHeight - 12),
      )
      // Se o conteúdo for maior que a tela, deixa visível a porção acima da
      // dica. A rolagem continua disponível e o foco nunca passa por trás dela.
      if (spotlight && side === 'docked') {
        const visibleBottom = Math.min(
          spotlight.top + spotlight.height,
          cardTop - 10,
        )
        spotlight =
          visibleBottom > spotlight.top
            ? { ...spotlight, height: visibleBottom - spotlight.top }
            : null
      }
      const center = spotlight
        ? spotlight.left + spotlight.width / 2
        : left + width / 2
      const cardLeft = Math.max(
        left + 12,
        Math.min(center - cardWidth / 2, left + width - cardWidth - 12),
      )
      const next: Position = {
        spotlight,
        card: { top: cardTop, left: cardLeft, width: cardWidth, maxHeight },
        side,
        arrowLeft: Math.max(22, Math.min(center - cardLeft, cardWidth - 22)),
        modalOpen,
        editingSearch,
        shortViewport: height < 520,
      }
      setPosition((current) =>
        JSON.stringify(current) === JSON.stringify(next) ? current : next,
      )
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    const observer = new MutationObserver(schedule)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-hidden', 'inert'],
    })
    window.addEventListener('resize', schedule)
    document.addEventListener('focusin', schedule)
    document.addEventListener('focusout', schedule)
    window.addEventListener('scroll', schedule, true)
    document.addEventListener('transitionend', schedule)
    const settle = window.setTimeout(schedule, 800)
    window.visualViewport?.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('scroll', schedule)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(settle)
      if (scrollArea) {
        if (!alreadyHadRoom)
          scrollArea.classList.remove('guided-tour-scroll-room')
        if (previousRoom)
          scrollArea.style.setProperty('--tour-room', previousRoom)
        else scrollArea.style.removeProperty('--tour-room')
      }
      observer.disconnect()
      resize?.disconnect()
      observed?.classList.remove('guided-tour-nav-target')
      window.removeEventListener('resize', schedule)
      document.removeEventListener('focusin', schedule)
      document.removeEventListener('focusout', schedule)
      window.removeEventListener('scroll', schedule, true)
      document.removeEventListener('transitionend', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('scroll', schedule)
    }
  }, [target, panel, stepId])

  return position
}
