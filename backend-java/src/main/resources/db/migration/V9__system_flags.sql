CREATE TABLE system_flags (
  id TEXT PRIMARY KEY,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE
);

INSERT INTO system_flags (id, maintenance_mode) VALUES ('singleton', FALSE);
