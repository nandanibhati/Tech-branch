create table notes (
  id text primary key,
  title text not null,
  content text not null,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table tasks (
  id text primary key,
  title text not null,
  description text,
  assigned_to_id text not null,
  assigned_to_name text not null,
  assigned_by_name text not null,
  due_date text,
  status text not null default 'Pending',
  priority text not null default 'Medium',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
