import mongoose from "mongoose"

const { Schema } = mongoose

const RepairTimelineEventSchema = new Schema(
  {
    id: { type: String, required: true },
    date: { type: String, required: true },
    label: { type: String, required: true },
    technician: String,
    note: String,
    cost: Number,
    returnedDate: String,
  },
  { _id: false }
)

const QcChecklistItemSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    passed: { type: Boolean, default: null },
  },
  { _id: false }
)

const GradeSchema = new Schema(
  {
    screen: { type: String, enum: ["A", "B", "C", "D", "E"], required: true },
    body: { type: String, enum: ["A", "B", "C", "D", "E"], required: true },
  },
  { _id: false }
)

const DeviceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    sku: { type: String, required: true, index: true },
    imei: { type: String, required: true, unique: true, index: true },
    batchNo: String,
    purchaseOrderId: { type: String, index: true },
    enteredBy: String,
    dataWipeStatus: { type: String, enum: ["DWP", "DWF"], required: true },
    dataWipeDeadline: String,
    dataWipeDate: String,
    dataWipeNotes: String,

    manufacturer: { type: String, required: true },
    model: { type: String, required: true },
    capacity: String,
    colour: String,
    batteryHealth: Number,
    quantity: { type: Number, default: 1 },

    purchasePrice: { type: Number, default: 0 },
    additionalCost: { type: Number, default: 0 },
    supplier: String,
    purchaseDate: String,

    faultMentioned: String,
    faultIdentified: String,
    furtherNotes: String,
    action: String,

    grade: GradeSchema,
    status: {
      type: String,
      enum: [
        "intake",
        "testing",
        "awaiting_repair",
        "in_repair",
        "ready_for_data_wipe",
        "ready_for_qc",
        "qc_failed",
        "ready_to_list",
        "ready_to_restock",
        "listed",
        "reserved",
        "sold",
        "returned",
        "parts_only",
        "scrap",
      ],
      default: "intake",
    },

    icloudStatus: { type: String, enum: ["LOCKED", "UNLOCKED"], default: "UNLOCKED" },
    warranty: { type: String, enum: ["In Warranty", "Out of Warranty"], default: "Out of Warranty" },

    assignedTechnician: String,
    repairPartsCost: { type: Number, default: 0 },
    repairLabourCost: { type: Number, default: 0 },
    partsUsed: [String],
    repairTimeline: [RepairTimelineEventSchema],

    qcChecklist: [QcChecklistItemSchema],
    qcResult: { type: String, enum: ["Pass", "Fail", "Pending"], default: "Pending" },
    qcNotes: String,

    ebayListingId: String,
    ebayListingUrl: String,
    dateListed: String,

    dateSold: String,
    salePrice: Number,
    // Not a fixed enum — the list of channels is managed as CMS content via Setting.soldToChannels.
    soldTo: String,
    customerName: String,
    trackingNumber: String,
    returnDetails: String,

    imageUrl: String,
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

export const Device = mongoose.model("Device", DeviceSchema)
