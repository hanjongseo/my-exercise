export function estimateOneRepMax(weightKg: number, reps: number): number | undefined {
  if (
    !Number.isFinite(weightKg) ||
    weightKg <= 0 ||
    !Number.isInteger(reps) ||
    reps < 1 ||
    reps > 30
  ) {
    return undefined
  }

  return reps === 1 ? weightKg : weightKg * (1 + reps / 30)
}
