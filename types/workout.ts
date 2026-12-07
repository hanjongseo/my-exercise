export type WorkoutCategory = "근력" | "유산소" | "스트레칭";
export type WorkoutCondition = "좋음" | "보통" | "피곤함";
export const MAX_WEEKLY_WORKOUT_GOAL = 7;

export type WorkoutRecord = {
  id: string;
  date: string;
  title: string;
  category: WorkoutCategory;
  detail: string;
  duration: number;
  sets?: number;
  weightKg?: number;
  reps?: number;
  distance?: number;
  note?: string;
  condition?: WorkoutCondition;
};

export type WorkoutStats = {
  totalRecords: number;
  weeklyRecords: number;
  totalMinutes: number;
  averageMinutes: number;
};
