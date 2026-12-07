"use client"

import { useEffect, useState, type FormEvent } from "react"
import { CalendarDays, Save, Target, TrendingUp, Trophy } from "lucide-react"
import { useWorkoutStore } from "@/components/workouts/WorkoutProvider"
import { getTodayString } from "@/lib/date"
import { estimateOneRepMax } from "@/lib/one-rep-max"
import {
  MAX_WEEKLY_WORKOUT_GOAL,
  type WorkoutRecord,
} from "@/types/workout"

function parseDateKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null

  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  )
  return Number.isNaN(date.getTime()) ? null : date
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

function getMonday(date: Date) {
  const monday = new Date(date)
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
  return monday
}

function shortDate(value: string) {
  const date = parseDateKey(value)
  return date ? `${date.getUTCMonth() + 1}/${date.getUTCDate()}` : value
}

function getBestLift(records: WorkoutRecord[]) {
  return records.reduce<{
    record: WorkoutRecord
    estimatedOneRepMax: number
  } | null>((best, record) => {
    if (record.weightKg === undefined || record.reps === undefined) {
      return best
    }

    const estimatedOneRepMax = estimateOneRepMax(record.weightKg, record.reps)
    if (
      estimatedOneRepMax === undefined ||
      (best && estimatedOneRepMax <= best.estimatedOneRepMax)
    ) {
      return best
    }

    return { record, estimatedOneRepMax }
  }, null)
}

export function WorkoutInsights({ records }: { records: WorkoutRecord[] }) {
  const { weeklyGoal, updateWeeklyGoal } = useWorkoutStore()
  const [today, setToday] = useState("")
  const [goalError, setGoalError] = useState("")
  const [isSavingGoal, setIsSavingGoal] = useState(false)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setToday(getTodayString())
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [])

  const todayDate = parseDateKey(today)
  const currentWeekStart = todayDate ? getMonday(todayDate) : null
  const currentWeekStartKey = currentWeekStart ? dateKey(currentWeekStart) : ""
  const weekCount = today
    ? records.filter(
        (record) => record.date >= currentWeekStartKey && record.date <= today,
      ).length
    : 0
  const goalProgress = Math.min(100, (weekCount / weeklyGoal) * 100)

  const weeks = currentWeekStart
    ? Array.from({ length: 8 }, (_, index) => {
        const start = new Date(currentWeekStart)
        start.setUTCDate(start.getUTCDate() - (7 - index) * 7)
        const startKey = dateKey(start)
        const end = new Date(start)
        end.setUTCDate(end.getUTCDate() + 7)
        const endKey = dateKey(end)
        const count = records.filter(
          (record) => record.date >= startKey && record.date < endKey,
        ).length

        return { label: shortDate(startKey), count }
      })
    : []
  const maxWeekCount = Math.max(1, ...weeks.map((week) => week.count))

  const monthDate = todayDate
  const monthStart = monthDate
    ? new Date(Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth(), 1))
    : null
  const monthDays = monthDate
    ? new Date(
        Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() + 1, 0),
      ).getUTCDate()
    : 0
  const calendarOffset = monthStart?.getUTCDay() ?? 0
  const monthPrefix = today.slice(0, 7)
  const monthlyCounts = records.reduce<Record<string, number>>(
    (counts, record) => {
      if (record.date.startsWith(`${monthPrefix}-`)) {
        counts[record.date] = (counts[record.date] ?? 0) + 1
      }
      return counts
    },
    {},
  )
  const bestLift = getBestLift(records)

  async function handleGoalSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGoalError("")
    setIsSavingGoal(true)

    try {
      const formData = new FormData(event.currentTarget)
      await updateWeeklyGoal(Number(formData.get("weeklyGoal")))
    } catch (error) {
      setGoalError(
        error instanceof Error
          ? error.message
          : "주간 목표 저장에 실패했습니다.",
      )
    } finally {
      setIsSavingGoal(false)
    }
  }

  return (
    <section
      aria-label="운동 목표와 진행 현황"
      className="mt-5 grid gap-4 lg:grid-cols-2"
    >
      <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-stone-500">
              <Target size={17} /> 이번 주 목표
            </p>
            <p className="mt-4 text-3xl font-black tracking-tight">
              {weekCount}
              <span className="ml-1 text-sm font-bold text-stone-500">
                / {weeklyGoal}회
              </span>
            </p>
          </div>
          <span className="rounded-xl bg-lime-100 px-3 py-2 text-xs font-bold text-green-800">
            {weekCount >= weeklyGoal
              ? "목표 달성"
              : `목표까지 ${weeklyGoal - weekCount}회`}
          </span>
        </div>
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-stone-100"
          role="progressbar"
          aria-label="이번 주 운동 목표 달성률"
          aria-valuenow={Math.round(goalProgress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-lime-400 transition-all"
            style={{ width: `${goalProgress}%` }}
          />
        </div>
        <form onSubmit={handleGoalSubmit} className="mt-4">
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="weekly-goal">
              주간 운동 목표
            </label>
            <select
              key={weeklyGoal}
              name="weeklyGoal"
              defaultValue={String(weeklyGoal)}
              id="weekly-goal"
              className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold"
            >
              {Array.from(
                { length: MAX_WEEKLY_WORKOUT_GOAL },
                (_, index) => index + 1,
              ).map(
                (goal) => (
                  <option key={goal} value={goal}>
                    주 {goal}회 운동 목표
                  </option>
                ),
              )}
            </select>
            <button
              type="submit"
              disabled={isSavingGoal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-green-800 disabled:opacity-60"
            >
              <Save size={14} />
              저장
            </button>
          </div>
          {goalError && (
            <p role="alert" className="mt-2 text-xs text-red-600">
              {goalError}
            </p>
          )}
        </form>
      </article>

      <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-stone-500">
          <TrendingUp size={17} /> 최근 8주 운동 횟수
        </h2>
        <div className="mt-4 flex h-28 items-end gap-2">
          {weeks.map((week) => (
            <div
              key={week.label}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
              title={`${week.label} 주: ${week.count}회`}
            >
              <span className="text-[10px] font-semibold tabular-nums text-stone-500">
                {week.count || ""}
              </span>
              <div className="flex h-16 w-full items-end rounded-t-md bg-stone-50">
                <div
                  className="w-full rounded-t-md bg-lime-400"
                  style={{
                    height: `${week.count ? Math.max(10, (week.count / maxWeekCount) * 100) : 3}%`,
                  }}
                />
              </div>
              <span className="text-[10px] tabular-nums text-stone-400">
                {week.label}
              </span>
            </div>
          ))}
        </div>
      </article>

      <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-stone-500">
          <CalendarDays size={17} /> 이번 달 운동 달력
        </h2>
        <p className="mt-2 text-lg font-black">
          {monthDate
            ? `${monthDate.getUTCFullYear()}년 ${monthDate.getUTCMonth() + 1}월`
            : "달력"}
          <span className="ml-2 text-xs font-medium text-stone-400">
            초록 배경은 운동 기록, 회색 테두리는 오늘이에요
          </span>
        </p>
        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
            <span
              key={day}
              className="pb-1 text-[11px] font-bold text-stone-400"
            >
              {day}
            </span>
          ))}
          {Array.from({ length: calendarOffset }, (_, index) => (
            <span key={`empty-${index}`} aria-hidden="true" />
          ))}
          {Array.from({ length: monthDays }, (_, index) => {
            const day = index + 1
            const key = `${monthPrefix}-${String(day).padStart(2, "0")}`
            const count = monthlyCounts[key] ?? 0
            const isToday = key === today
            const dayLabel = `${day}일${isToday ? " 오늘" : ""}${
              count ? ` 운동 ${count}회` : " 운동 기록 없음"
            }`

            return (
              <span
                key={key}
                title={dayLabel}
                aria-label={dayLabel}
                className={`flex aspect-square items-center justify-center rounded-full text-xs font-semibold ${
                  count ? "bg-lime-200 text-green-900" : "text-stone-500"
                } ${isToday ? "ring-2 ring-stone-400 ring-offset-1" : ""}`}
              >
                {day}
              </span>
            )
          })}
        </div>
      </article>

      <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-stone-500">
          <Trophy size={17} /> 가장 높은 추정 1RM
        </h2>
        {bestLift ? (
          <>
            <p className="mt-4 text-3xl font-black tracking-tight">
              {bestLift.estimatedOneRepMax.toFixed(1)}
              <span className="ml-1 text-sm font-bold text-stone-500">kg</span>
            </p>
            <p className="mt-2 truncate text-sm font-bold">
              {bestLift.record.title}
              <span className="font-medium text-stone-500">
                {" "}
                · {bestLift.record.detail}
              </span>
            </p>
            <p className="mt-1 text-xs text-stone-400">
              {shortDate(bestLift.record.date)} · 입력 중량{" "}
              {bestLift.record.weightKg}kg × {bestLift.record.reps}회
            </p>
          </>
        ) : (
          <p className="mt-4 text-sm leading-6 text-stone-500">
            중량과 반복 횟수를 함께 기록하면 추정 1RM을 확인할 수 있어요.
          </p>
        )}
      </article>
    </section>
  )
}
