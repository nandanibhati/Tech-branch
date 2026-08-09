import { useMemo } from "react"

import { CATEGORY_COLORS, FALLBACK_COLOR, GRADE_COLORS } from "@/components/dashboard/dashboard-ui"
import type { DonutSlice } from "@/components/dashboard/orders-donut"
import { useDeviceStore } from "@/lib/device-store"
import { usePurchaseOrderStore } from "@/lib/purchase-order-store"
import { useSettingsStore } from "@/lib/settings-store"
import {
  computeLowStockItems,
  computeOrdersByChannel,
  computeRecentAlerts,
  computeRecentEbayOrders,
} from "@/lib/dashboard-metrics"
import { PURCHASE_ORDER_STATUS_META } from "@/types/purchase-order"
import type { GradeLetter } from "@/types/device"

// Shared between the Admin and Employee dashboards — the underlying data and computed
// widgets are identical, only which widgets get rendered (and with how much financial
// detail) differs per page.
export function useDashboardData() {
  const { devices } = useDeviceStore()
  const { purchaseOrders } = usePurchaseOrderStore()
  const { settings } = useSettingsStore()

  const brandSlices: DonutSlice[] = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of devices) counts.set(d.manufacturer, (counts.get(d.manufacturer) ?? 0) + 1)
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], i) => ({ label, value, color: CATEGORY_COLORS[i] ?? FALLBACK_COLOR }))
  }, [devices])

  const gradeSlices: DonutSlice[] = useMemo(() => {
    const counts = new Map<GradeLetter, number>()
    for (const d of devices) counts.set(d.grade.screen, (counts.get(d.grade.screen) ?? 0) + 1)
    return (["A", "B", "C", "D", "E"] as GradeLetter[])
      .filter((g) => counts.has(g))
      .map((g) => ({ label: `Grade ${g}`, value: counts.get(g)!, color: GRADE_COLORS[g] }))
  }, [devices])

  const ordersByChannel = useMemo(() => computeOrdersByChannel(devices), [devices])
  const recentEbayOrders = useMemo(() => computeRecentEbayOrders(devices), [devices])
  const lowStockItems = useMemo(
    () => computeLowStockItems(devices, settings.lowStockThreshold),
    [devices, settings.lowStockThreshold]
  )
  const recentPurchaseOrders = useMemo(
    () =>
      purchaseOrders
        .slice()
        .sort((a, b) => b.orderDate.localeCompare(a.orderDate))
        .slice(0, 5)
        .map((po) => ({
          poId: po.poNumber,
          supplier: po.supplier,
          amount: po.expectedCost,
          status: PURCHASE_ORDER_STATUS_META[po.status].label,
        })),
    [purchaseOrders]
  )
  const recentAlerts = useMemo(
    () =>
      computeRecentAlerts(devices, lowStockItems, recentEbayOrders, {
        lowStock: settings.notifyLowStock,
        qcFailures: settings.notifyQcFailures,
        icloudLocked: settings.notifyIcloudLocked,
        dwfOverdue: settings.notifyDwfOverdue,
      }),
    [
      devices,
      lowStockItems,
      recentEbayOrders,
      settings.notifyLowStock,
      settings.notifyQcFailures,
      settings.notifyIcloudLocked,
      settings.notifyDwfOverdue,
    ]
  )

  return {
    devices,
    purchaseOrders,
    brandSlices,
    gradeSlices,
    ordersByChannel,
    recentEbayOrders,
    lowStockItems,
    recentPurchaseOrders,
    recentAlerts,
  }
}
