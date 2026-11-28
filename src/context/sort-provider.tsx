import { ReactNode, useCallback, useRef, useState } from "react"

import { SORT_ORDERS, SORT_TYPES, SortContext, SortOrder, SortType } from "./sort-context"

export function SortProvider({ children }: { children: ReactNode }) {
  const [sortType, setSortTypeState] = useState<SortType>("default")
  const [sortOrder, setSortOrderState] = useState<SortOrder>("desc")
  const userCustomizedRef = useRef(false)
  const defaultAppliedRef = useRef(false)

  const setSortType = useCallback((nextType: SortType) => {
    userCustomizedRef.current = true
    setSortTypeState(nextType)
  }, [])

  const setSortOrder = useCallback((nextOrder: SortOrder) => {
    userCustomizedRef.current = true
    setSortOrderState(nextOrder)
  }, [])

  const applyDefaultSort = useCallback((defaultType?: string, defaultOrder?: string) => {
    if (userCustomizedRef.current || defaultAppliedRef.current) return
    defaultAppliedRef.current = true
    if (defaultType && SORT_TYPES.includes(defaultType as SortType)) {
      setSortTypeState(defaultType as SortType)
    }
    if (defaultOrder && SORT_ORDERS.includes(defaultOrder as SortOrder)) {
      setSortOrderState(defaultOrder as SortOrder)
    }
  }, [])

  return (
    <SortContext.Provider value={{ sortType, setSortType, sortOrder, setSortOrder, applyDefaultSort }}>
      {children}
    </SortContext.Provider>
  )
}
