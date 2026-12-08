export type Priority = "low" | "medium" | "high";

export type Task = {
  id: string;
  title: string;
  priority: Priority;
  task_date: string;
  start_time: string | null;
  done: boolean;
  repeat?: Repeat;
  remind_before?: number | null;
};

export type Repeat = "none" | "daily" | "weekly" | "monthly";

export type Habit = {
  id: string;
  name: string;
  target: number;
  unit: string | null;
  archived: boolean;
  /** Weekdays the habit is planned for (0 = Sunday … 6 = Saturday); null = every day. */
  days?: number[] | null;
  sort?: number;
};

export type HabitLog = { habit_id: string; log_date: string; value: number };

export type GoalPeriod = "year" | "month" | "week" | "day";

export type Goal = { id: string; title: string; period: GoalPeriod; progress: number };
