import type { NezhaServer } from "@/types/nezha-api"

export function addMonthsClamped(date: Date, months: number): Date {
  const result = new Date(date)
  result.setMonth(result.getMonth() + months + 1, 0)
  result.setDate(Math.min(date.getDate(), result.getDate()))
  return result
}

// Compare local calendar dates independently of daylight saving transitions.
export function getCalendarDayDistance(from: Date, to: Date): number {
  const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return (day(to) - day(from)) / 86400000
}

export type RenewableServer = NezhaServer & { uuid: string; expired_at: string }

export function isServerEligibleForRenew(server: NezhaServer, leadDays: number, now = new Date()): server is RenewableServer {
  if (!server.uuid || typeof server.expired_at !== "string" || !server.expired_at) return false
  const expiry = new Date(server.expired_at)
  if (!Number.isFinite(expiry.getTime()) || expiry.getFullYear() < 2 || expiry > addMonthsClamped(now, 1200)) return false
  return getCalendarDayDistance(now, expiry) <= leadDays
}

const calendarCycles = [
  [27, 32, 1, "month"],
  [87, 95, 3, "quarter"],
  [175, 185, 6, "halfYear"],
  [360, 370, 12, "year"],
  [720, 750, 24, "twoYears"],
  [1080, 1150, 36, "threeYears"],
  [1800, 1850, 60, "fiveYears"],
] as const

export function getRenewalBase(expiredAt: string, now: Date): Date {
  const expiry = new Date(expiredAt)
  return getCalendarDayDistance(expiry, now) > 30 ? new Date(now) : expiry
}

export function computeDefaultRenewDate(expiredAt: string, billingCycle = 0, now = new Date()) {
  const base = getRenewalBase(expiredAt, now)
  const hasBillingCycle = Number.isInteger(billingCycle) && billingCycle > 0
  const cycle = hasBillingCycle ? calendarCycles.find(([min, max]) => billingCycle >= min && billingCycle <= max) : calendarCycles[0]
  if (cycle) return { date: addMonthsClamped(base, cycle[2]), hasBillingCycle, deltaLabel: cycle[3] }

  base.setDate(base.getDate() + billingCycle)
  return { date: base, hasBillingCycle, deltaLabel: "days" }
}

export function applyLocalDatePreservingTime(originalExpiredAt: string, targetYmd: string): string {
  const date = new Date(originalExpiredAt)
  const [year, month, day] = targetYmd.split("-").map(Number)
  date.setFullYear(year, month - 1, day)
  if (year < 2 || year > 9999 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new RangeError("Invalid renewal date")
  }
  return date.toISOString()
}
