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
  duration_min?: number | null;
  starred?: boolean;
  focus_min?: number;
  category?: TaskCategory | null;
  /** Small steps inside the task (subtasks). */
  subtasks?: Step[];
};

export type TaskCategory = "work" | "study" | "home" | "health" | "personal";
export type Step = { t: string; d: boolean };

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
  time_of_day?: TimeOfDay;
  /** Habit stacking: "after I …". */
  cue?: string | null;
  color?: HabitColor | null;
  emoji?: string | null;
  created_at?: string;
};

export type HabitColor = "violet" | "green" | "blue" | "pink" | "amber" | "teal";

export type ImportantDate = {
  id: string; title: string; kind: "birthday" | "anniversary" | "trip" | "exam" | "event" | "other";
  start_date: string; end_date: string | null; yearly: boolean; remind: boolean;
};

export type TimeOfDay = "any" | "morning" | "afternoon" | "evening";

/** goal = the daily target when the check-in was made (older rows may not have it). */
export type HabitLog = { habit_id: string; log_date: string; value: number; goal?: number | null };

export type GoalPeriod = "year" | "month" | "week" | "day";

/** A goal is a percentage (slider) or, when target is set, a count: done / target unit (e.g. 8 / 24 books). */
export type Goal = { id: string; title: string; period: GoalPeriod; progress: number; target?: number | null; done?: number | null; unit?: string | null };
