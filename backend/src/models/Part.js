import mongoose from "mongoose"

const { Schema } = mongoose

const PartUsageSchema = new Schema(
  {
    id: { type: String, required: true },
    date: { type: String, required: true },
    quantity: { type: Number, required: true },
    deviceRef: String,
    note: String,
  },
  { _id: false }
)

const PartSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    sku: String,
    category: String,
    quantityInStock: { type: Number, default: 0 },
    reorderLevel: { type: Number, default: 5 },
    unitCost: { type: Number, default: 0 },
    supplier: String,
    notes: String,
    usageLog: [PartUsageSchema],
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

export const Part = mongoose.model("Part", PartSchema)
