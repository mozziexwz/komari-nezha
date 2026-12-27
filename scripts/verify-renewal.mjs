// Run from the project root with node scripts/verify-renewal.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createServer } from "vite"

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true } })
try {
  const { addMonthsClamped, computeDefaultRenewDate, isServerEligibleForRenew, applyLocalDatePreservingTime, getCalendarDayDistance } =
    await vite.ssrLoadModule("/src/lib/renewal.ts")
  const { backendExcludesPingLossFromLatency } = await vite.ssrLoadModule("/src/lib/nezha-api.ts")
  const local = (date) => new Date(date + "T23:45:12.345")
  for (const [from, to] of [
    ["2026-10-31", "2026-11-30"],
    ["2026-01-31", "2026-02-28"],
    ["2028-01-31", "2028-02-29"],
  ]) {
    const date = local(from)
    assert.deepEqual(addMonthsClamped(date, 1), local(to))
    assert.deepEqual(date, local(from))
    assert.equal(applyLocalDatePreservingTime(date.toISOString(), to), local(to).toISOString())
  }
  assert.throws(() => applyLocalDatePreservingTime("2026-01-31T12:00:00Z", "2026-02-29"))
  assert.equal(getCalendarDayDistance(local("2026-03-07"), local("2026-03-09")), 2)
  const now = local("2026-01-31")
  for (const [cycle, expected] of [
    [30, "2026-02-28"], [92, "2026-04-30"], [184, "2026-07-31"], [365, "2027-01-31"],
    [730, "2028-01-31"], [1095, "2029-01-31"], [1825, "2031-01-31"], [14, "2026-02-14"],
  ]) {
    const result = computeDefaultRenewDate(now.toISOString(), cycle, now)
    assert.equal(result.hasBillingCycle, true)
    assert.deepEqual(result.date, local(expected))
  }
  for (const cycle of [undefined, 0, -1]) {
    const result = computeDefaultRenewDate(now.toISOString(), cycle, now)
    assert.equal(result.hasBillingCycle, false)
    assert.deepEqual(result.date, local("2026-02-28"))
  }
  assert.deepEqual(computeDefaultRenewDate(local("2026-01-01").toISOString(), 30, now).date, local("2026-02-01"))
  assert.deepEqual(computeDefaultRenewDate(local("2025-12-31").toISOString(), 30, now).date, local("2026-02-28"))
  assert.deepEqual(computeDefaultRenewDate(local("2026-02-05").toISOString(), 30, now).date, local("2026-03-05"))

  const eligible = (expired_at, lead = 7) =>
    isServerEligibleForRenew({ uuid: "node", auto_renewal: true, online: false, expired_at }, lead, now)
  assert.equal(eligible("2026-02-07T23:59:59"), true)
  assert.equal(eligible("2026-02-08T00:00:00"), false)
  assert.equal(eligible("2026-01-01T12:00:00", 0), true)
  assert.equal(eligible("2026-01-31T23:59:59", 0), true)
  assert.equal(isServerEligibleForRenew({ expired_at: now.toISOString() }, 7, now), false)
  for (const invalid of [undefined, "", "invalid", "0001-01-01T00:00:00Z", "9999-12-31T12:00:00Z"]) {
    assert.equal(eligible(invalid, 9999999), false)
  }

  for (const version of [undefined, "unknown", "1.6.2", "v1.6.99", "Snapshot-2612010000", "Snapshot-2612190242"]) {
    assert.equal(backendExcludesPingLossFromLatency(version), false, version)
  }
  for (const version of ["1.7.0", "v1.7.1", "1.10.0", "2.0.0", "Snapshot-2612190243", "Snapshot-2612241653"]) {
    assert.equal(backendExcludesPingLossFromLatency(version), true, version)
  }
  console.log("Renewal dates, eligibility and backend versions passed")

  const { normalizeSortType, normalizeSortOrder } = await vite.ssrLoadModule("/src/context/sort-context.ts")
  const theme = JSON.parse(readFileSync("komari-theme.json", "utf8"))
  assert.equal(theme.name, "nezha")
  assert.equal(theme.short, "nezha")
  const fields = new Map(theme.configuration.data.map((item) => [item.key, item]))
  assert.equal(fields.has("ForceShowServices"), false)
  assert.equal(fields.has("ForceShowMap"), false)

  function checkOptions(key, labels, values, normalize) {
    const field = fields.get(key)
    assert.equal(field.options, labels.join(","))
    assert.equal(field.default, labels[0])
    values.forEach((value, index) => {
      for (const option of [labels[index], value, value.toUpperCase()]) {
        assert.equal(normalize(option), value)
        assert.equal(normalize(`  ${option}  `), value)
      }
    })
    for (const invalid of [undefined, "", "  ", "unknown", "up total extra", "名称排序", "constructor"]) {
      assert.equal(normalize(invalid), undefined)
    }
  }
  checkOptions(
    "DefaultSortType",
    ["默认", "剩余天数", "名称", "运行时间", "系统", "CPU", "内存", "存储", "上传速率", "下载速率", "总上传", "总下载"],
    ["default", "remaining", "name", "uptime", "system", "cpu", "mem", "disk", "up", "down", "up total", "down total"],
    normalizeSortType,
  )
  checkOptions("DefaultSortOrder", ["降序", "升序"], ["desc", "asc"], normalizeSortOrder)
  console.log("Theme manifest and Chinese / legacy sort options passed")
} finally {
  await vite.close()
}
