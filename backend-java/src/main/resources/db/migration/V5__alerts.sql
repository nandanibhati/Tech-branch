create table alerts (
  id text primary key,
  title text not null,
  subtitle text,
  icon text not null default 'info',
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
