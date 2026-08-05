import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"

import { MOCK_DEVICES } from "@/data/mock-devices"
import type { Device } from "@/types/device"

interface DeviceStoreValue {
  devices: Device[]
  setDevices: React.Dispatch<React.SetStateAction<Device[]>>
  addDevice: (device: Device) => void
}

const DeviceStoreContext = createContext<DeviceStoreValue | null>(null)

export function DeviceStoreProvider({ children }: { children: ReactNode }) {
  const [devices, setDevices] = useState<Device[]>(MOCK_DEVICES)

  const addDevice = useCallback((device: Device) => {
    setDevices((prev) => [device, ...prev])
  }, [])

  const value = useMemo(() => ({ devices, setDevices, addDevice }), [devices, addDevice])

  return <DeviceStoreContext.Provider value={value}>{children}</DeviceStoreContext.Provider>
}

export function useDeviceStore() {
  const ctx = useContext(DeviceStoreContext)
  if (!ctx) throw new Error("useDeviceStore must be used within a DeviceStoreProvider")
  return ctx
}
