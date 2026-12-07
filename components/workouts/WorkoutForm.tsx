"use client"

import { useState, useEffect, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Save } from "lucide-react"
import { getTodayString } from "@/lib/date"
import { estimateOneRepMax } from "@/lib/one-rep-max"
import { useWorkoutStore } from "@/components/workouts/WorkoutProvider"
import type { WorkoutCategory, WorkoutCondition } from "@/types/workout"

const inputClass =
  "mt-2 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-stone-300 focus:border-green-600 focus:ring-2 focus:ring-green-100"
const labelClass = "text-sm font-bold text-stone-700"
const validCategories: WorkoutCategory[] = ["근력", "유산소", "스트레칭"]
const validConditions: WorkoutCondition[] = ["좋음", "보통", "피곤함"]

export function WorkoutForm() {
  const router = useRouter()
  const { addWorkout } = useWorkoutStore()
  const [error, setError] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [date, setDate] = useState("")
  const [weightKgValue, setWeightKgValue] = useState("")
  const [repsValue, setRepsValue] = useState("")

  // 서버와 브라우저 간의 시차로 인한 Hydration Error 방지
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDate(getTodayString())
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [])

  const estimatedOneRepMax =
    weightKgValue && repsValue
      ? estimateOneRepMax(Number(weightKgValue), Number(repsValue))
      : undefined

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")

    const form = event.currentTarget
    const formData = new FormData(form)
    const dateValue = String(formData.get("date") ?? "").trim()
    const title = String(formData.get("title") ?? "").trim()
    const category = String(
      formData.get("category") ?? "",
    ).trim() as WorkoutCategory
    const detail = String(formData.get("detail") ?? "").trim()
    const duration = Number(formData.get("duration"))
    const setsValue = String(formData.get("sets") ?? "").trim()
    const weightKgValue = String(formData.get("weightKg") ?? "").trim()
    const repsValue = String(formData.get("reps") ?? "").trim()
    const distanceValue = String(formData.get("distance") ?? "").trim()
    const note = String(formData.get("note") ?? "").trim()
    const conditionValue = String(formData.get("condition") ?? "").trim()
    const condition = conditionValue
      ? (conditionValue as WorkoutCondition)
      : undefined
    const weightKg = weightKgValue ? Number(weightKgValue) : undefined
    const reps = repsValue ? Number(repsValue) : undefined

    if (
      !dateValue ||
      !title ||
      !detail ||
      !validCategories.includes(category)
    ) {
      setError("날짜, 운동 이름, 종류, 운동 내용을 입력해주세요.")
      return
    }
    if (condition && !validConditions.includes(condition)) {
      setError("컨디션 선택값을 확인해주세요.")
      return
    }
    if (!Number.isFinite(duration) || duration < 1 || duration > 600) {
      setError("운동 시간은 1분 이상 600분 이하로 입력해주세요.")
      return
    }
    if ((weightKg === undefined) !== (reps === undefined)) {
      setError("1RM을 계산하려면 중량과 반복 횟수를 모두 입력해주세요.")
      return
    }
    if (
      weightKg !== undefined &&
      (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 1000)
    ) {
      setError("중량은 0.1kg 이상 1000kg 이하로 입력해주세요.")
      return
    }
    if (
      reps !== undefined &&
      (!Number.isInteger(reps) || reps < 1 || reps > 30)
    ) {
      setError("반복 횟수는 1~30 사이의 정수로 입력해주세요.")
      return
    }

    setIsSaving(true)

    try {
      await addWorkout({
        date: dateValue,
        title,
        category,
        detail,
        duration,
        ...(setsValue ? { sets: Number(setsValue) } : {}),
        ...(weightKg !== undefined ? { weightKg } : {}),
        ...(reps !== undefined ? { reps } : {}),
        ...(distanceValue ? { distance: Number(distanceValue) } : {}),
        ...(note ? { note } : {}),
        ...(condition ? { condition } : {}),
      })

      router.push("/workouts")
      router.refresh()
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "운동 기록 저장에 실패했습니다.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-7 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7"
    >
      {error && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass}>
          운동 날짜
          <input
            className={inputClass}
            type="date"
            name="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            suppressHydrationWarning
            required
          />
        </label>
        <label className={labelClass}>
          운동 이름
          <input
            className={inputClass}
            name="title"
            placeholder="예: 가슴 · 삼두"
            maxLength={60}
            required
          />
        </label>
        <label className={labelClass}>
          운동 종류
          <select
            className={inputClass}
            name="category"
            defaultValue="근력"
            required
          >
            <option value="근력">근력</option>
            <option value="유산소">유산소</option>
            <option value="스트레칭">스트레칭</option>
          </select>
        </label>
        <label className={labelClass}>
          운동 시간 (분)
          <input
            className={inputClass}
            type="number"
            name="duration"
            min="1"
            max="600"
            placeholder="예: 60"
            required
          />
        </label>
        <label className={labelClass}>
          운동 전 컨디션 (선택)
          <select className={inputClass} name="condition" defaultValue="">
            <option value="">기록 안 함</option>
            <option value="좋음">좋음</option>
            <option value="보통">보통</option>
            <option value="피곤함">피곤함</option>
          </select>
        </label>
        <label className={labelClass}>
          세트 수 (선택)
          <input
            className={inputClass}
            type="number"
            name="sets"
            min="1"
            max="100"
            placeholder="예: 18"
          />
        </label>
        <label className={labelClass}>
          중량 kg (선택)
          <input
            className={inputClass}
            type="number"
            name="weightKg"
            min="0.1"
            max="1000"
            step="0.1"
            placeholder="예: 60"
            value={weightKgValue}
            onChange={(event) => setWeightKgValue(event.target.value)}
          />
        </label>
        <label className={labelClass}>
          반복 횟수 (선택, 최대 30회)
          <input
            className={inputClass}
            type="number"
            name="reps"
            min="1"
            max="30"
            step="1"
            placeholder="예: 8"
            value={repsValue}
            onChange={(event) => setRepsValue(event.target.value)}
          />
        </label>
        {weightKgValue && repsValue && (
          <p className="rounded-xl bg-lime-50 px-4 py-3 text-sm font-semibold text-green-900 sm:col-span-2">
            추정 1RM:{" "}
            {estimatedOneRepMax === undefined
              ? "계산할 수 없습니다."
              : `${estimatedOneRepMax.toFixed(1)} kg`}
            <span className="ml-2 font-normal text-green-800">
              (Epley 공식 기준)
            </span>
          </p>
        )}
        <label className={labelClass}>
          러닝 거리 km (선택)
          <input
            className={inputClass}
            type="number"
            name="distance"
            min="0.1"
            max="300"
            step="0.1"
            placeholder="예: 4.5"
          />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          운동 내용
          <input
            className={inputClass}
            name="detail"
            placeholder="예: 벤치프레스 · 인클라인 덤벨프레스"
            maxLength={160}
            required
          />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          메모 (선택)
          <textarea
            className={`${inputClass} min-h-24 resize-y`}
            name="note"
            placeholder="오늘 컨디션이나 다음 운동 때 기억할 점"
            maxLength={300}
          />
        </label>
      </div>
      <div className="mt-7 flex flex-col-reverse gap-3 border-t border-stone-100 pt-5 sm:flex-row sm:justify-end">
        <Link
          href="/workouts"
          className="inline-flex items-center justify-center rounded-full border border-stone-300 px-5 py-3 text-sm font-bold text-stone-600 transition hover:bg-stone-50"
        >
          취소
        </Link>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-stone-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-800 disabled:cursor-wait disabled:opacity-60"
        >
          <Save size={16} /> 기록 저장
        </button>
      </div>
    </form>
  )
}
