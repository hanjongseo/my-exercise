import bcrypt from "bcryptjs"
import { createHmac } from "node:crypto"
import mongoose from "mongoose"
import { cookies, headers } from "next/headers"
import { SignJWT, jwtVerify } from "jose"
import { connectDB } from "@/lib/mongodb"
import LoginAttempt from "@/models/LoginAttempt"
import User from "@/models/User"

const SESSION_COOKIE = "my_exercise_session"
const LOGIN_ATTEMPT_LIMIT = 5
const LOGIN_LOCK_DURATION_MS = 30_000
const LOGIN_ATTEMPT_TTL_MS = 24 * 60 * 60 * 1000

function getSessionSecret() {
  const secret = process.env.AUTH_SECRET
  if (!secret) throw new Error("AUTH_SECRET가 설정되지 않았습니다.")
  return new TextEncoder().encode(secret)
}

export async function createSession(userId: string) {
  const token = await new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSessionSecret())

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  })
}

export async function getSessionUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, getSessionSecret())
    const userId = String(payload.userId)
    if (!mongoose.isValidObjectId(userId)) return null

    await connectDB()
    return await User.findById(userId).select("name email").lean()
  } catch {
    return null
  }
}

export async function requireSessionUser() {
  const user = await getSessionUser()
  if (!user) throw new Error("로그인이 필요합니다.")
  return user
}

export async function clearSession() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}

export async function registerUser(input: {
  name: string
  email: string
  password: string
}) {
  await connectDB()

  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  if (!name || name.length > 50) throw new Error("이름을 확인해주세요.")
  if (!email.includes("@")) throw new Error("올바른 이메일을 입력해주세요.")
  if (input.password.length < 8) {
    throw new Error("비밀번호는 8자 이상이어야 합니다.")
  }

  const existing = await User.findOne({ email }).lean()
  if (existing) throw new Error("이미 사용 중인 이메일입니다.")

  const passwordHash = await bcrypt.hash(input.password, 12)
  const user = await User.create({ name, email, passwordHash })
  await createSession(String(user._id))
  return { id: String(user._id), name, email }
}

export async function loginUser(input: { email: string; password: string }) {
  await connectDB()

  const requestHeaders = await headers()
  const forwardedIp = requestHeaders.get("x-forwarded-for")?.split(",")[0].trim()
  const clientIp = requestHeaders.get("x-real-ip")?.trim() || forwardedIp
  if (!clientIp) {
    throw new Error("접속 IP를 확인할 수 없어 로그인할 수 없습니다.")
  }

  const authSecret = process.env.AUTH_SECRET
  if (!authSecret) throw new Error("AUTH_SECRET가 설정되지 않았습니다.")
  const ipHash = createHmac("sha256", authSecret).update(clientIp).digest("hex")

  try {
    await LoginAttempt.updateOne(
      { ipHash },
      {
        $set: {
          expiresAt: new Date(Date.now() + LOGIN_ATTEMPT_TTL_MS),
        },
        $setOnInsert: {
          ipHash,
          failedLoginAttempts: 0,
        },
      },
      { upsert: true },
    )
  } catch (error) {
    if (
      !(
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === 11000
      )
    ) {
      throw error
    }
  }

  const now = new Date()
  const currentAttempt = await LoginAttempt.findOne({ ipHash }).select(
    "failedLoginAttempts lockUntil",
  )
  if (currentAttempt?.lockUntil && currentAttempt.lockUntil > now) {
    throw new Error(
      `${Math.ceil((currentAttempt.lockUntil.getTime() - now.getTime()) / 1000)}초 후 다시 시도해주세요.`,
    )
  }

  const email = input.email.trim().toLowerCase()
  const user = await User.findOne({ email }).select("+passwordHash")
  const valid =
    user && (await bcrypt.compare(input.password, user.passwordHash))

  if (!valid || !user) {
    const lockUntil = new Date(Date.now() + LOGIN_LOCK_DURATION_MS)
    const nextAttemptCount = {
      $add: [
        {
          $cond: [
            { $gt: ["$lockUntil", now] },
            0,
            { $ifNull: ["$failedLoginAttempts", 0] },
          ],
        },
        1,
      ],
    }
    const failedAttempt = await LoginAttempt.findOneAndUpdate(
      {
        ipHash,
        $or: [{ lockUntil: { $exists: false } }, { lockUntil: { $lte: now } }],
      },
      [
        {
          $set: {
            failedLoginAttempts: nextAttemptCount,
            lockUntil: {
              $cond: [
                { $gte: [nextAttemptCount, LOGIN_ATTEMPT_LIMIT] },
                lockUntil,
                "$$REMOVE",
              ],
            },
            expiresAt: new Date(Date.now() + LOGIN_ATTEMPT_TTL_MS),
          },
        },
      ],
      { new: true, updatePipeline: true },
    )

    if (failedAttempt?.lockUntil) {
      throw new Error("로그인 5회 실패로 30초 동안 로그인이 제한됩니다.")
    }
    if (failedAttempt) {
      throw new Error("이메일 또는 비밀번호가 올바르지 않습니다.")
    }

    const lockedAttempt = await LoginAttempt.findOne({ ipHash }).select(
      "lockUntil",
    )
    const secondsRemaining = lockedAttempt?.lockUntil
      ? Math.max(
          1,
          Math.ceil(
            (lockedAttempt.lockUntil.getTime() - Date.now()) / 1000,
          ),
        )
      : 30
    throw new Error(
      `로그인 시도가 너무 많습니다. ${secondsRemaining}초 후 다시 시도해주세요.`,
    )
  }

  const authenticatedAttempt = await LoginAttempt.findOneAndUpdate(
    {
      ipHash,
      $or: [{ lockUntil: { $exists: false } }, { lockUntil: { $lte: now } }],
    },
    {
      $set: {
        failedLoginAttempts: 0,
        expiresAt: new Date(Date.now() + LOGIN_ATTEMPT_TTL_MS),
      },
      $unset: { lockUntil: 1 },
    },
  )
  if (!authenticatedAttempt) {
    const lockedAttempt = await LoginAttempt.findOne({ ipHash }).select(
      "lockUntil",
    )
    const secondsRemaining = lockedAttempt?.lockUntil
      ? Math.max(
          1,
          Math.ceil(
            (lockedAttempt.lockUntil.getTime() - Date.now()) / 1000,
          ),
        )
      : 30
    throw new Error(
      `로그인 시도가 너무 많습니다. ${secondsRemaining}초 후 다시 시도해주세요.`,
    )
  }

  await createSession(String(user._id))
  return { id: String(user._id), name: user.name, email: user.email }
}
