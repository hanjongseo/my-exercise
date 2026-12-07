import { connectDB } from "@/lib/mongodb"
import Workout from "@/models/Workout"
import type { WorkoutRecord } from "@/types/workout"
import { requireSessionUser } from "@/lib/auth"
import mongoose from "mongoose"

export type NewWorkoutRecord = Omit<WorkoutRecord, "id">

export async function getWorkouts(): Promise<WorkoutRecord[]> {
  await connectDB()
  const user = await requireSessionUser()

  const docs = await Workout.find({ ownerId: user._id })
    .sort({ date: -1, createdAt: -1 })
    .lean()

  return docs.map((doc) => ({
    id: String(doc._id),
    date: doc.date,
    title: doc.title,
    category: doc.category,
    detail: doc.detail,
    duration: doc.duration,
    ...(doc.sets != null ? { sets: doc.sets } : {}),
    ...(doc.weightKg != null ? { weightKg: doc.weightKg } : {}),
    ...(doc.reps != null ? { reps: doc.reps } : {}),
    ...(doc.distance != null ? { distance: doc.distance } : {}),
    ...(doc.note ? { note: doc.note } : {}),
    ...(doc.condition ? { condition: doc.condition } : {}),
  })) as WorkoutRecord[]
}

export async function createWorkout(
  input: NewWorkoutRecord,
): Promise<WorkoutRecord> {
  await connectDB()
  const user = await requireSessionUser()

  const doc = await Workout.create({ ...input, ownerId: user._id })

  return {
    id: String(doc._id),
    date: doc.date,
    title: doc.title,
    category: doc.category,
    detail: doc.detail,
    duration: doc.duration,
    ...(doc.sets != null ? { sets: doc.sets } : {}),
    ...(doc.weightKg != null ? { weightKg: doc.weightKg } : {}),
    ...(doc.reps != null ? { reps: doc.reps } : {}),
    ...(doc.distance != null ? { distance: doc.distance } : {}),
    ...(doc.note ? { note: doc.note } : {}),
    ...(doc.condition ? { condition: doc.condition } : {}),
  } as WorkoutRecord
}

export async function deleteWorkout(id: string): Promise<boolean> {
  await connectDB()
  const user = await requireSessionUser()

  const result = await Workout.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(id),
    ownerId: user._id,
  })

  return result !== null
}

export async function updateWorkout(
  id: string,
  input: NewWorkoutRecord,
): Promise<WorkoutRecord> {
  await connectDB()
  const user = await requireSessionUser()
  const unsetFields: Record<string, 1> = {}

  if (input.weightKg === undefined) unsetFields.weightKg = 1
  if (input.reps === undefined) unsetFields.reps = 1
  if (input.condition === undefined) unsetFields.condition = 1

  const doc = await Workout.findOneAndUpdate(
    { _id: new mongoose.Types.ObjectId(id), ownerId: user._id },
    { $set: input, $unset: unsetFields },
    { new: true, runValidators: true },
  ).lean()

  if (!doc) {
    throw new Error("수정할 운동 기록을 찾을 수 없습니다.")
  }

  return {
    id: String(doc._id),
    date: doc.date,
    title: doc.title,
    category: doc.category,
    detail: doc.detail,
    duration: doc.duration,
    ...(doc.sets != null ? { sets: doc.sets } : {}),
    ...(doc.weightKg != null ? { weightKg: doc.weightKg } : {}),
    ...(doc.reps != null ? { reps: doc.reps } : {}),
    ...(doc.distance != null ? { distance: doc.distance } : {}),
    ...(doc.note ? { note: doc.note } : {}),
    ...(doc.condition ? { condition: doc.condition } : {}),
  } as WorkoutRecord
}
