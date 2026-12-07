import { model, models, Schema } from "mongoose"

const loginAttemptSchema = new Schema(
  {
    ipHash: { type: String, required: true, unique: true },
    failedLoginAttempts: { type: Number, required: true, default: 0 },
    lockUntil: { type: Date },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true },
)

const LoginAttempt =
  models.LoginAttempt || model("LoginAttempt", loginAttemptSchema)

export default LoginAttempt
