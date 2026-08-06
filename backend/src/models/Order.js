import mongoose from "mongoose"

const { Schema } = mongoose

const OrderSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    site: { type: String, required: true },
    orderId: { type: String, required: true, index: true },
    sku: String,
    product: String,
    date: String,

    quantity: { type: Number, default: 1 },
    costPrice: { type: Number, default: 0 },
    sellingPrice: { type: Number, default: 0 },
    ebayFee: { type: Number, default: 0 },
    adFee: { type: Number, default: 0 },
    deliveryCost: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 },
    profit: { type: Number, default: 0 },
    margin: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["Pending", "Hold", "Expecting", "Shipped", "Delivered", "Returned", "Cancelled", "Partial Refund"],
      default: "Pending",
    },
    courierScanned: { type: String, enum: ["Yes", "No"], default: "No" },
    trackingNo: String,
    notes: String,
    employeeName: String,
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

export const Order = mongoose.model("Order", OrderSchema)
