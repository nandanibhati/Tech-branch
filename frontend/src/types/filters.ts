import type { DataWipeStatus, DeviceStatus, GradeLetter, ICloudStatus, SoldToChannel, WarrantyStatus } from "@/types/device"

export interface StockFilters {
  status: DeviceStatus[]
  grade: GradeLetter[]
  manufacturer: string[]
  capacity: string[]
  colour: string[]
  technician: string[]
  warranty: WarrantyStatus[]
  dataWipeStatus: DataWipeStatus[]
  icloudStatus: ICloudStatus[]
  soldTo: SoldToChannel[]
  batteryHealth: [number, number]
  purchaseDateFrom?: string
  purchaseDateTo?: string
  saleDateFrom?: string
  saleDateTo?: string
}

export const EMPTY_FILTERS: StockFilters = {
  status: [],
  grade: [],
  manufacturer: [],
  capacity: [],
  colour: [],
  technician: [],
  warranty: [],
  dataWipeStatus: [],
  icloudStatus: [],
  soldTo: [],
  batteryHealth: [0, 100],
}

export function countActiveFilters(f: StockFilters): number {
  let n =
    f.status.length +
    f.grade.length +
    f.manufacturer.length +
    f.capacity.length +
    f.colour.length +
    f.technician.length +
    f.warranty.length +
    f.dataWipeStatus.length +
    f.icloudStatus.length +
    f.soldTo.length
  if (f.batteryHealth[0] > 0 || f.batteryHealth[1] < 100) n++
  if (f.purchaseDateFrom || f.purchaseDateTo) n++
  if (f.saleDateFrom || f.saleDateTo) n++
  return n
}
