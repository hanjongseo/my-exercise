import { connectDB } from "@/lib/mongodb"
import { requireSessionUser } from "@/lib/auth"
import User from "@/models/User"
import { MAX_WEEKLY_WORKOUT_GOAL } from "@/types/workout"

const DEFAULT_WEEKLY_GOAL = 3

export async function getWeeklyGoal(): Promise<number> {
  await connectDB()
  const user = await requireSessionUser()
  const profile = await User.findById(user._id).select("weeklyGoal").lean()

  if (!profile) {
    throw new Error("사용자 정보를 찾을 수 없습니다.")
  }

  const storedGoal = profile.weeklyGoal ?? DEFAULT_WEEKLY_GOAL
  const normalizedGoal = Math.min(
    Math.max(storedGoal, 1),
    MAX_WEEKLY_WORKOUT_GOAL,
  )

  if (normalizedGoal !== storedGoal) {
    const updatedProfile = await User.findByIdAndUpdate(
      user._id,
      { $set: { weeklyGoal: normalizedGoal } },
      { new: true, runValidators: true },
    )
      .select("weeklyGoal")
      .lean()

    if (!updatedProfile) {
      throw new Error("주간 목표를 업데이트하지 못했습니다.")
    }

    return updatedProfile.weeklyGoal ?? normalizedGoal
  }

  return normalizedGoal
}

export async function updateWeeklyGoal(goal: number): Promise<number> {
  if (
    !Number.isInteger(goal) ||
    goal < 1 ||
    goal > MAX_WEEKLY_WORKOUT_GOAL
  ) {
    throw new Error(
      `주간 목표는 1회 이상 ${MAX_WEEKLY_WORKOUT_GOAL}회 이하로 설정해주세요.`,
    )
  }

  await connectDB()
  const user = await requireSessionUser()
  const profile = await User.findByIdAndUpdate(
    user._id,
    { $set: { weeklyGoal: goal } },
    { new: true, runValidators: true },
  )
    .select("weeklyGoal")
    .lean()

  if (!profile) {
    throw new Error("사용자 정보를 찾을 수 없습니다.")
  }

  return profile.weeklyGoal ?? DEFAULT_WEEKLY_GOAL
}
