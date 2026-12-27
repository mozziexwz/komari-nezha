import { useWebSocketContext } from "@/hooks/use-websocket-context"
import { renewKomariClient } from "@/lib/nezha-api"
import {
  type RenewableServer,
  addMonthsClamped,
  applyLocalDatePreservingTime,
  computeDefaultRenewDate,
  getCalendarDayDistance,
  getRenewalBase,
} from "@/lib/renewal"
import { cn, formatBillingAmount, parsePublicNote } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"
import dayjs from "dayjs"
import { ArrowRight, LoaderCircle } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import ServerFlag from "./ServerFlag"
import { Button } from "./ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog"

function ymd(date: Date) {
  return dayjs(date).format("YYYY-MM-DD")
}

export default function RenewConfirmDialog({ server, onClose }: { server: RenewableServer; onClose: () => void }) {
  const { t } = useTranslation()
  const { refreshNodes } = useWebSocketContext()
  const queryClient = useQueryClient()
  const [now] = useState(() => new Date())
  const [opener] = useState(() => document.activeElement)
  const [saving, setSaving] = useState(false)
  const [manualDate, setManualDate] = useState<string | null>(null)
  const [selected, setSelected] = useState(0)

  const { expired_at: expiredAt, billing_cycle: cycle } = server
  const original = new Date(expiredAt)
  const base = getRenewalBase(expiredAt, now)
  const { date, hasBillingCycle, deltaLabel } = computeDefaultRenewDate(expiredAt, cycle, now)
  const cycleLabel = t(`renewDialog.${deltaLabel}`, { count: cycle })
  const choices = []
  if (hasBillingCycle) {
    choices.push({ label: t("renewDialog.oneCycle", { cycle: cycleLabel }), delta: "+" + cycleLabel, date })
    // Clamp each cycle separately, e.g. Jan 31 → Feb 28 → Mar 28.
    const second = computeDefaultRenewDate(date.toISOString(), cycle, now)
    const twice = t("renewDialog.twoCycles")
    choices.push({ label: twice, delta: twice, date: second.date })
  }
  for (const [months, unit] of [
    [1, "month"],
    [3, "quarter"],
    [12, "year"],
  ] as const) {
    if (hasBillingCycle && deltaLabel === unit) continue
    const label = "+" + t(`renewDialog.${unit}`)
    choices.push({ label: unit === "month" ? t("renewDialog.addMonth") : label, delta: label, date: addMonthsClamped(base, months) })
  }

  const target = manualDate ?? ymd(choices[selected].date)
  const newDate = /^\d{4}-\d{2}-\d{2}$/.test(target) && target >= "0002-01-01" ? new Date(target + "T12:00:00") : null
  const oldDays = getCalendarDayDistance(now, original)
  const newDays = newDate && getCalendarDayDistance(now, newDate)
  const shift = newDate && getCalendarDayDistance(original, newDate)
  const delta =
    manualDate === null
      ? choices[selected].delta
      : shift === null
        ? t("renewDialog.pending")
        : (shift >= 0 ? "+" : "") + t("renewDialog.days", { count: shift })
  const daysText = (days: number) => t(days < 0 ? "renewDialog.expired" : "renewDialog.remaining", { count: Math.abs(days) })
  const billing = parsePublicNote(server.public_note)?.billingDataMod
  const price = billing?.amount === "-1" ? t("billingInfo.free") : formatBillingAmount(billing?.amount || "", billing?.currency)

  async function confirm() {
    if (saving || !newDate) return
    setSaving(true)
    try {
      await renewKomariClient(server.uuid, applyLocalDatePreservingTime(expiredAt, target))
    } catch (error) {
      toast.error(t("renewDialog.failed"), { description: error instanceof Error ? error.message : undefined, duration: 5000 })
      setSaving(false)
      return
    }

    try {
      await refreshNodes?.()
      void queryClient.invalidateQueries({ queryKey: ["server-group"] })
      toast.success(t("renewDialog.success", { name: server.name, date: target }))
    } catch {
      toast.warning(t("renewDialog.refreshFailed", { date: target }), { duration: 5000 })
    }
    onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose()
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[416px] grid-cols-1 gap-3.5 overflow-y-auto rounded-2xl bg-card p-5 sm:rounded-2xl motion-reduce:animate-none"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (opener instanceof HTMLElement) opener.focus()
        }}
      >
        <div className="min-w-0 pr-6">
          <DialogTitle className="text-base">{t("renewDialog.title")}</DialogTitle>
          <div className="mt-1.5 flex w-fit max-w-full items-center gap-1.5 rounded-full border bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
            <ServerFlag country_code={server.country_code} />
            <span className="truncate" title={server.name}>
              {server.name}
            </span>
            {price && price !== "0" && (
              <span>
                · {price}
                {hasBillingCycle && "/" + cycleLabel}
              </span>
            )}
          </div>
        </div>

        <div
          className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-xl border bg-muted p-2 text-[11px] tabular-nums text-muted-foreground min-[375px]:gap-2.5 min-[375px]:p-3"
          aria-live="polite"
        >
          <div>
            <div>{t("renewDialog.current")}</div>
            <div className="text-xs font-bold tracking-tight text-foreground min-[375px]:text-sm">{ymd(original)}</div>
            <div className={cn(oldDays < 0 && "text-red-600 dark:text-red-400")}>{daysText(oldDays)}</div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="max-w-20 rounded-full border border-emerald-600/30 bg-emerald-500/15 px-1.5 py-0.5 text-center text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              {delta}
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </div>
          <div className="text-right text-emerald-700 dark:text-emerald-400">
            <div className="text-muted-foreground">{t("renewDialog.after")}</div>
            <div className="text-xs font-bold tracking-tight min-[375px]:text-sm">{newDate ? target : t("renewDialog.choose")}</div>
            <div>{newDays === null ? "–" : daysText(newDays)}</div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-xs font-medium">
            {t("renewDialog.quick")}
            <span className="text-[11px] font-normal text-muted-foreground">
              {hasBillingCycle ? t("renewDialog.cycle", { count: cycle }) : t("renewDialog.fallback")}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {choices.map(({ label }, index) => {
              const active = manualDate === null && selected === index
              return (
                <Button
                  key={label}
                  type="button"
                  variant={active ? "default" : "outline"}
                  aria-pressed={active}
                  className="h-7 rounded-lg px-2.5 text-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                  disabled={saving}
                  onClick={() => {
                    setSelected(index)
                    setManualDate(null)
                  }}
                >
                  {label}
                </Button>
              )
            })}
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-xs font-medium">
            <label htmlFor="renew-date">{t("renewDialog.date")}</label>
            <span className="text-[11px] font-normal text-muted-foreground">{t("renewDialog.manual")}</span>
          </div>
          <input
            type="date"
            id="renew-date"
            min="0002-01-01"
            max="9999-12-31"
            required
            className="h-9 w-full min-w-0 rounded-[10px] border bg-background px-2.5 text-[13px] tabular-nums focus-visible:ring-2 focus-visible:ring-ring"
            value={target}
            disabled={saving}
            onChange={(event) => setManualDate(event.target.value)}
          />
        </div>
        <DialogDescription
          className={cn(
            "rounded-[10px] border bg-muted px-2.5 py-2 text-xs leading-normal",
            !hasBillingCycle && "border-amber-600/30 bg-amber-500/15 text-amber-700 dark:border-amber-400/30 dark:text-amber-300",
          )}
        >
          {t(!hasBillingCycle ? "renewDialog.noCycle" : server.auto_renewal ? "renewDialog.auto" : "renewDialog.notice")}
        </DialogDescription>
        <div className="flex flex-wrap justify-end gap-2 [&>button]:rounded-[10px] [&>button]:text-[13px] [&>button]:focus-visible:ring-2 [&>button]:focus-visible:ring-ring [&>button]:focus-visible:ring-offset-1">
          <Button type="button" size="sm" variant="outline" disabled={saving} onClick={onClose}>
            {t("renewDialog.cancel")}
          </Button>
          <Button type="button" size="sm" disabled={saving || !newDate} onClick={confirm}>
            {saving && <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />}
            {t("renewDialog.confirm")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
