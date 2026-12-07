import { model, models, Schema } from "mongoose"

const workoutSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: { type: String, required: true },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: ["근력", "유산소", "스트레칭"],
    },
    detail: { type: String, required: true },
    duration: {
      type: Number,
      required: true,
      min: 1,
    },
    sets: { type: Number, min: 1 },
    weightKg: { type: Number, min: 0.1, max: 1000 },
    reps: {
      type: Number,
      min: 1,
      max: 30,
      validate: {
        validator: Number.isInteger,
        message: "반복 횟수는 정수여야 합니다.",
      },
    },
    distance: { type: Number, min: 0.1 },
    note: { type: String, trim: true },
    condition: { type: String, enum: ["좋음", "보통", "피곤함"] },
  },
  { timestamps: true },
)

const Workout = models.Workout || model("Workout", workoutSchema)

export default Workout
