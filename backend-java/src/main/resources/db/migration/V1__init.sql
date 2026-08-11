create table users (
  id text primary key,
  full_name text not null,
  email text not null unique,
  phone text,
  password_hash text not null,
  role text not null default 'employee',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table settings (
  id text primary key,
  company_name text default 'Tech Branch',
  support_email text,
  support_phone text,
  address text,
  currency text default 'GBP',
  date_format text default 'DD/MM/YYYY',
  default_warranty text default 'Out of Warranty',
  low_stock_threshold integer default 3,
  data_wipe_deadline_days integer default 3,
  notify_low_stock boolean default true,
  notify_qc_failures boolean default true,
  notify_icloud_locked boolean default true,
  notify_dwf_overdue boolean default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table settings_technicians (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_suppliers (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_sold_to_channels (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_template_categories (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_employee_roles (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_qc_checklist_labels (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_hidden_statuses (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_hidden_grades (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_hidden_data_wipe_statuses (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_hidden_warranty_statuses (setting_id text not null references settings(id) on delete cascade, order_index integer not null, value text not null, primary key (setting_id, order_index));
create table settings_status_labels (setting_id text not null references settings(id) on delete cascade, key text not null, value text not null, primary key (setting_id, key));

create table employees (
  id text primary key,
  name text not null,
  role text default 'Technician',
  email text,
  phone text,
  status text default 'Active',
  date_joined text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table templates (
  id text primary key,
  title text not null,
  content text not null,
  category text default 'General',
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table purchase_orders (
  id text primary key,
  po_number text not null,
  supplier text not null,
  status text not null default 'pending',
  order_date text not null,
  expected_date text,
  received_date text,
  expected_quantity integer default 1,
  expected_cost numeric default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table parts (
  id text primary key,
  name text not null,
  sku text,
  category text,
  quantity_in_stock integer not null default 0,
  reorder_level integer default 5,
  unit_cost numeric default 0,
  supplier text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table part_usage_log (
  part_id text not null references parts(id) on delete cascade,
  order_index integer not null,
  id text not null,
  date text not null,
  quantity integer not null,
  device_ref text,
  note text,
  primary key (part_id, order_index)
);

create table orders (
  id text primary key,
  site text not null,
  order_id text not null,
  sku text,
  product text,
  date text,
  quantity integer default 1,
  cost_price numeric default 0,
  selling_price numeric default 0,
  ebay_fee numeric default 0,
  ad_fee numeric default 0,
  delivery_cost numeric default 0,
  revenue numeric default 0,
  profit numeric default 0,
  margin numeric default 0,
  status text not null default 'Pending',
  courier_scanned text default 'No',
  tracking_no text,
  notes text,
  employee_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_orders_order_id on orders(order_id);

create table devices (
  id text primary key,
  sku text not null,
  imei text not null unique,
  batch_no text,
  purchase_order_id text,
  entered_by text,
  data_wipe_status text not null,
  data_wipe_deadline text,

  manufacturer text not null,
  model text not null,
  capacity text,
  colour text,
  battery_health integer,
  quantity integer default 1,

  purchase_price numeric default 0,
  additional_cost numeric default 0,
  supplier text,
  purchase_date text,

  fault_mentioned text,
  fault_identified text,
  further_notes text,
  action text,

  grade_screen text,
  grade_body text,

  status text not null default 'intake',

  icloud_status text default 'UNLOCKED',
  warranty text default 'Out of Warranty',

  assigned_technician text,
  repair_parts_cost numeric default 0,
  repair_labour_cost numeric default 0,

  qc_result text default 'Pending',

  ebay_listing_id text,
  ebay_listing_url text,
  date_listed text,

  date_sold text,
  sale_price numeric,
  sold_to text,
  customer_name text,
  tracking_number text,
  return_details text,

  image_url text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_devices_sku on devices(sku);
create index idx_devices_purchase_order_id on devices(purchase_order_id);

create table device_parts_used (device_id text not null references devices(id) on delete cascade, order_index integer not null, value text not null, primary key (device_id, order_index));

create table device_repair_timeline (
  device_id text not null references devices(id) on delete cascade,
  order_index integer not null,
  id text not null,
  date text not null,
  label text not null,
  technician text,
  note text,
  cost numeric,
  primary key (device_id, order_index)
);

create table device_qc_checklist (
  device_id text not null references devices(id) on delete cascade,
  order_index integer not null,
  id text not null,
  label text not null,
  passed boolean,
  primary key (device_id, order_index)
);
