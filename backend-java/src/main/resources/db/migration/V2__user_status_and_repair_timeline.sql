alter table users add column status text not null default 'pending';
update users set status = 'active' where role = 'admin';

alter table device_repair_timeline add column returned_date text;

alter table devices add column data_wipe_date text;
