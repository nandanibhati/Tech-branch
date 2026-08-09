import mongoose from "mongoose"

const { Schema } = mongoose

const EmployeeSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    role: { type: String, default: "Technician" },
    email: String,
    phone: String,
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    dateJoined: String,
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

export const Employee = mongoose.model("Employee", EmployeeSchema)
