import { model, models, Schema } from "mongoose"
import { MAX_WEEKLY_WORKOUT_GOAL } from "@/types/workout"

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    weeklyGoal: {
      type: Number,
      default: 3,
      min: 1,
      max: MAX_WEEKLY_WORKOUT_GOAL,
    },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
  },
  { timestamps: true },
)

const User = models.User || model("User", userSchema)

export default User
