import mongoose from "mongoose"

const { Schema } = mongoose

const TaskSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: String,
    assignedToId: { type: String, required: true, index: true },
    assignedToName: { type: String, required: true },
    assignedByName: { type: String, required: true },
    dueDate: String,
    status: { type: String, enum: ["Pending", "In Progress", "Done"], default: "Pending" },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    category: {
      type: String,
      enum: ["General", "Reminders", "Deadlines", "eBay", "Other"],
      default: "General",
    },
    responseNote: String,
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

export const Task = mongoose.model("Task", TaskSchema)
