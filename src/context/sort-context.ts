import { createContext } from "react"

export type SortType =
  | "default"
  | "remaining"
  | "name"
  | "uptime"
  | "system"
  | "cpu"
  | "mem"
  | "disk"
  | "up"
  | "down"
  | "up total"
  | "down total"

export const SORT_TYPES: SortType[] = [
  "default",
  "remaining",
  "name",
  "uptime",
  "system",
  "cpu",
  "mem",
  "disk",
  "up",
  "down",
  "up total",
  "down total",
]

export type SortOrder = "asc" | "desc"

export const SORT_ORDERS: SortOrder[] = ["desc", "asc"]

// Komari saves the literal option text. Keep these values independent of the visitor's display language.
const managedSortTypes: Record<SortType, string> = {
  default: "默认",
  remaining: "剩余天数",
  name: "名称",
  uptime: "运行时间",
  system: "系统",
  cpu: "CPU",
  mem: "内存",
  disk: "存储",
  up: "上传速率",
  down: "下载速率",
  "up total": "总上传",
  "down total": "总下载",
}

export function normalizeSortType(value?: string): SortType | undefined {
  const label = value?.trim()
  const key = label?.toLowerCase()
  return SORT_TYPES.find((type) => type === key || managedSortTypes[type] === label)
}

export function normalizeSortOrder(value?: string): SortOrder | undefined {
  const option = value?.trim().toLowerCase()
  if (option === "降序" || option === "desc") return "desc"
  if (option === "升序" || option === "asc") return "asc"
}

export interface SortContextType {
  sortType: SortType
  sortOrder: SortOrder
  setSortType: (sortType: SortType) => void
  setSortOrder: (sortOrder: SortOrder) => void
  applyDefaultSort: (sortType?: string, sortOrder?: string) => void
}

export const SortContext = createContext<SortContextType | undefined>(undefined)
