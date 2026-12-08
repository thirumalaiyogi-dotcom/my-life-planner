-- Time blocking (duration), top-3 star, focus minutes on tasks; time of day and cue on habits.
alter table public.tasks
  add column duration_min smallint check (duration_min between 5 and 720),
  add column starred boolean not null default false,
  add column focus_min integer not null default 0 check (focus_min >= 0);

alter table public.habits
  add column time_of_day text not null default 'any' check (time_of_day in ('any', 'morning', 'afternoon', 'evening')),
  add column cue text check (char_length(cue) <= 120);
