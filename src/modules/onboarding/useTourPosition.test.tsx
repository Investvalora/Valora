import { renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useTourPosition } from './useTourPosition'

afterEach(() => vi.restoreAllMocks())

it('recorta o foco no conteúdo rolável e restaura o espaço temporário ao encerrar', () => {
  const container = document.createElement('div')
  container.style.overflowY = 'auto'
  const target = document.createElement('section')
  target.dataset.tour = 'chart-test'
  container.append(target)
  document.body.append(container)
  const rect = (top: number, height: number) => ({
    top,
    bottom: top + height,
    left: 12,
    right: 312,
    width: 300,
    height,
    x: 12,
    y: top,
    toJSON: () => ({}),
  })
  vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(rect(180, 400))
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(rect(80, 600))
  const { result, unmount } = renderHook(() =>
    useTourPosition('chart-test', { current: null }, 'chart'),
  )
  expect(result.current.spotlight?.top).toBe(180)
  expect(
    result.current.spotlight!.top + result.current.spotlight!.height,
  ).toBeLessThanOrEqual(580)
  expect(container.classList.contains('guided-tour-scroll-room')).toBe(true)
  unmount()
  expect(container.classList.contains('guided-tour-scroll-room')).toBe(false)
  expect(container.style.getPropertyValue('--tour-room')).toBe('')
  container.remove()
})
