import mongoose from "mongoose"

const { Schema } = mongoose

const AlertSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    subtitle: String,
    icon: { type: String, enum: ["warning", "info", "success"], default: "info" },
    createdBy: String,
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

export const Alert = mongoose.model("Alert", AlertSchema)
