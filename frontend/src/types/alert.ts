export interface CustomAlert {
  id: string
  title: string
  subtitle?: string
  icon: "warning" | "info" | "success"
  createdBy?: string
  createdAt?: string
}
