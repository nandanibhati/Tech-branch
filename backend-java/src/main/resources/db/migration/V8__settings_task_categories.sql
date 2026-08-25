create table settings_task_categories (
  setting_id text not null references settings(id) on delete cascade,
  order_index integer not null,
  value text not null,
  primary key (setting_id, order_index)
);

-- Seed the existing settings row with the categories that were previously hardcoded in
-- the frontend, so switching Tasks over to read this list doesn't leave it empty for
-- data that already exists.
insert into settings_task_categories (setting_id, order_index, value)
select id, ord - 1, category
from settings
cross join (values (1, 'General'), (2, 'Reminders'), (3, 'Deadlines'), (4, 'eBay'), (5, 'Other')) as defaults(ord, category);
