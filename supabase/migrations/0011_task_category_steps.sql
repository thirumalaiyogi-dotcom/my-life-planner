-- Task categories (Work, Study, Home, Health, Personal) and steps (subtasks) inside a task.
alter table public.tasks
  add column if not exists category text check (category in ('work', 'study', 'home', 'health', 'personal')),
  add column if not exists subtasks jsonb not null default '[]'::jsonb check (jsonb_typeof(subtasks) = 'array' and jsonb_array_length(subtasks) <= 30);
