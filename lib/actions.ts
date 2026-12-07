"use server"

import mongoose from "mongoose"
import { revalidatePath } from "next/cache"
import {
  getWorkouts,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  type NewWorkoutRecord,
} from "@/lib/workouts"
import type { WorkoutRecord } from "@/types/workout"
import { clearSession, loginUser, registerUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import {
  getWeeklyGoal,
  updateWeeklyGoal,
} from "@/lib/user-preferences"

export async function registerAction(
  _previousState: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string } | undefined> {
  try {
    await registerUser({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    })
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "회원가입에 실패했습니다.",
    }
  }
  redirect("/")
}

export async function loginAction(
  _previousState: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string } | undefined> {
  try {
    await loginUser({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    })
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "로그인에 실패했습니다.",
    }
  }
  redirect("/")
}

export async function logoutAction() {
  await clearSession()
  redirect("/login")
}

export async function getWorkoutsAction(): Promise<WorkoutRecord[]> {
  return getWorkouts()
}

export async function getWeeklyGoalAction(): Promise<number> {
  return getWeeklyGoal()
}

export async function updateWeeklyGoalAction(goal: number): Promise<number> {
  const updatedGoal = await updateWeeklyGoal(goal)
  revalidatePath("/")
  return updatedGoal
}

export async function createWorkoutAction(
  record: NewWorkoutRecord,
): Promise<WorkoutRecord> {
  const saved = await createWorkout(record)

  revalidatePath("/")
  revalidatePath("/workouts")

  return saved
}
export async function updateWorkoutAction(
  id: string,
  record: NewWorkoutRecord,
): Promise<WorkoutRecord> {
  if (!mongoose.isValidObjectId(id)) {
    throw new Error("운동 기록 ID가 올바르지 않습니다.")
  }

  const updated = await updateWorkout(id, record)

  revalidatePath("/")
  revalidatePath("/workouts")

  return updated
}
export async function deleteWorkoutAction(id: string) {
  if (!mongoose.isValidObjectId(id)) {
    throw new Error("운동 기록 ID가 올바르지 않습니다.")
  }

  const deleted = await deleteWorkout(id)

  if (!deleted) {
    throw new Error("운동 기록을 찾을 수 없습니다.")
  }

  revalidatePath("/")
  revalidatePath("/workouts")

  return { success: true }
}
