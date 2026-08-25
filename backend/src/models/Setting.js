import mongoose from "mongoose"

const { Schema } = mongoose

const SettingSchema = new Schema(
  {
    companyName: { type: String, default: "Tech Branch" },
    supportEmail: String,
    supportPhone: String,
    address: String,

    currency: { type: String, enum: ["GBP", "USD", "EUR"], default: "GBP" },
    dateFormat: { type: String, enum: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"], default: "DD/MM/YYYY" },
    defaultWarranty: { type: String, enum: ["In Warranty", "Out of Warranty"], default: "Out of Warranty" },
    lowStockThreshold: { type: Number, default: 3 },
    dataWipeDeadlineDays: { type: Number, default: 3 },

    notifyLowStock: { type: Boolean, default: true },
    notifyQcFailures: { type: Boolean, default: true },
    notifyIcloudLocked: { type: Boolean, default: true },
    notifyDwfOverdue: { type: Boolean, default: true },

    technicians: {
      type: [String],
      default: ["Adam Kowalski", "Callum Reed", "Priya Shah", "Dan Whitfield"],
    },
    suppliers: {
      type: [String],
      default: [
        "CellXchange Wholesale Ltd",
        "Mobile Traders UK Ltd",
        "Recommerce Partners Ltd",
        "PhoneCycle Bulk Imports",
        "Nationwide Handset Auctions",
      ],
    },
    soldToChannels: {
      type: [String],
      default: ["eBay", "Back Market", "Facebook Marketplace", "Trade Shopkeeper", "Private Customer"],
    },
    templateCategories: {
      type: [String],
      default: ["General", "Customer Reply", "Refund", "Listing"],
    },
    employeeRoles: {
      type: [String],
      default: ["Technician", "Sales", "Warehouse", "Admin"],
    },
    taskCategories: {
      type: [String],
      default: ["General", "Reminders", "Deadlines", "eBay", "Other"],
    },
    qcChecklistLabels: {
      type: [String],
      default: [
        "Powers on & boots to home screen",
        "Screen / digitiser fully functional",
        "Battery health above 80%",
        "Cameras (front & rear) functional",
        "Speaker, mic & earpiece functional",
        "Charging port & wireless charging test",
        "Buttons & biometrics (Face/Touch ID)",
        "iCloud / Google account fully removed",
        "Factory reset & data wipe confirmed",
        "Cosmetic grading matches listing",
      ],
    },

    // Status/Grade/Data Wipe/Warranty are workflow enums that other logic (the QC queue,
    // dashboard alerts, low-stock counts) matches by exact value — so clients can hide
    // values they don't use and relabel statuses, but can't rename/remove the underlying
    // keys, which would silently break that logic.
    hiddenStatuses: { type: [String], default: [] },
    statusLabels: { type: Object, default: {} },
    hiddenGrades: { type: [String], default: [] },
    hiddenDataWipeStatuses: { type: [String], default: [] },
    hiddenWarrantyStatuses: { type: [String], default: [] },
  },
  {
    timestamps: true,
    id: false,
    toJSON: {
      transform(doc, ret) {
        delete ret._id
        delete ret.__v
        return ret
      },
    },
  }
)

export const Setting = mongoose.model("Setting", SettingSchema)
