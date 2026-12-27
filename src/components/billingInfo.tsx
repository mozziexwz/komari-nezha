import { getCalendarDayDistance } from "@/lib/renewal"
import { PublicNoteData, cn, formatBillingAmount, getDaysBetweenDatesWithAutoRenewal } from "@/lib/utils"
import { Check } from "lucide-react"
import { useTranslation } from "react-i18next"

import RemainPercentBar from "./RemainPercentBar"

interface BillingInfoProps {
  parsedData: PublicNoteData | null
  canRenew?: boolean
  onRenewClick?: () => void
  expiredAt?: string
  horizontal?: boolean
}

export default function BillingInfo({ parsedData, canRenew, onRenewClick, expiredAt, horizontal }: BillingInfoProps) {
  const { t } = useTranslation()
  const renewalDays = canRenew && expiredAt ? getCalendarDayDistance(new Date(), new Date(expiredAt)) : undefined
  const renewButton = canRenew && onRenewClick && (
    <button
      type="button"
      aria-haspopup="dialog"
      title={t("renewDialog.trigger")}
      className={cn(
        "relative inline-flex w-fit items-center gap-0.5 rounded-full border text-[10px] font-semibold leading-none whitespace-nowrap transition-colors motion-safe:active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 after:absolute after:-inset-y-1 after:inset-x-0",
        horizontal ? "mt-0 h-[21px] px-2" : "mt-1 h-[19px] px-1.5",
        renewalDays !== undefined && renewalDays < 0
          ? "border-red-600/30 bg-red-500/10 text-red-600 hover:bg-red-500/20 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-400"
          : "border-amber-600/30 bg-amber-500/15 text-amber-700 hover:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300",
      )}
      onClick={(event) => {
        event.stopPropagation()
        onRenewClick()
      }}
    >
      <Check aria-hidden="true" size={10} strokeWidth={2.5} />
      {t("billingInfo.renewed")}
    </button>
  )
  if (!parsedData || !parsedData.billingDataMod) {
    return renewButton || null
  }

  const billingData = parsedData.billingDataMod
  const billingPrice = `${formatBillingAmount(billingData.amount, billingData.currency)}/${billingData.cycle}`

  let isNeverExpire = false
  let daysLeftObject = {
    days: 0,
    cycleLabel: "",
    remainingPercentage: 0,
  }

  if (billingData.endDate) {
    if (billingData.endDate.startsWith("0000-00-00")) {
      isNeverExpire = true
    } else {
      try {
        // An overdue auto-renewing node must not display a projected future cycle beside the action.
        const useActualExpiry = renewalDays !== undefined && billingData.endDate === expiredAt
        if (!useActualExpiry || renewalDays > 0) daysLeftObject = getDaysBetweenDatesWithAutoRenewal(billingData)
        if (useActualExpiry) daysLeftObject.days = renewalDays
      } catch (error) {
        console.error(error)
        return (
          <div className={cn("text-[10px] text-muted-foreground text-red-600")}>
            {t("billingInfo.remaining")}: {t("billingInfo.error")}
            {renewButton}
          </div>
        )
      }
    }
  }

  return (
    <>
      {billingData.amount && billingData.amount !== "0" && billingData.amount !== "-1" ? (
        <p className={cn("text-[10px] text-muted-foreground ")}>
          {t("billingInfo.price")}: {billingPrice}
        </p>
      ) : billingData.amount === "-1" ? (
        <p className={cn("text-[10px] text-green-600 ")}>{t("billingInfo.free")}</p>
      ) : null}
      {daysLeftObject.days < 0 ? (
        <p className="text-[10px] text-red-600 dark:text-red-400">
          {t("billingInfo.expired")}: {-daysLeftObject.days} {t("billingInfo.days")}
        </p>
      ) : (
        <>
          <div className="text-[10px] text-muted-foreground">
            {t("billingInfo.remaining")}: {isNeverExpire ? t("billingInfo.indefinite") : daysLeftObject.days + " " + t("billingInfo.days")}
          </div>
          {!isNeverExpire && <RemainPercentBar className="mt-0.5" value={daysLeftObject.remainingPercentage * 100} />}
        </>
      )}
      {renewButton}
    </>
  )
}
