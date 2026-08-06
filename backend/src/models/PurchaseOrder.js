import mongoose from "mongoose"

const { Schema } = mongoose

const PurchaseOrderSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    poNumber: { type: String, required: true },
    supplier: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "in_transit", "received", "cancelled"],
      default: "pending",
    },
    orderDate: { type: String, required: true },
    expectedDate: String,
    receivedDate: String,
    expectedQuantity: { type: Number, default: 1 },
    expectedCost: { type: Number, default: 0 },
    notes: String,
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

export const PurchaseOrder = mongoose.model("PurchaseOrder", PurchaseOrderSchema)
