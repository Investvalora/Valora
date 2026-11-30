import { createContext, useContext } from 'react'
import type { TourStepId } from './tourSteps'

export interface FirstAccessTour {
  active: boolean
  stepId: TourStepId | null
  ticker: string
  start: (replay: boolean) => void
  next: () => void
  back: () => void
  finish: () => void
}

const noop = () => {}
export const FirstAccessTourContext = createContext<FirstAccessTour>({
  active: false,
  stepId: null,
  ticker: 'PETR4',
  start: noop,
  next: noop,
  back: noop,
  finish: noop,
})

export function useFirstAccessTour() {
  return useContext(FirstAccessTourContext)
}
