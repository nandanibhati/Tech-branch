import mongoose from "mongoose"

const { Schema } = mongoose

const TemplateSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    category: { type: String, default: "General" },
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

export const Template = mongoose.model("Template", TemplateSchema)
