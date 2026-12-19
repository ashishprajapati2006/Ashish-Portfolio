CREATE TABLE IF NOT EXISTS ap_site (id integer PRIMARY KEY, version integer NOT NULL, body text NOT NULL);
CREATE TABLE IF NOT EXISTS ap_messages (id text PRIMARY KEY, created text NOT NULL, body text NOT NULL, delivery text NOT NULL);
CREATE TABLE IF NOT EXISTS ap_media (id text PRIMARY KEY, mime text NOT NULL, bytes bytea NOT NULL);
CREATE TABLE IF NOT EXISTS ap_limits (id text PRIMARY KEY, until_ms bigint NOT NULL, hits integer NOT NULL);
CREATE TABLE IF NOT EXISTS ap_views (path text PRIMARY KEY, hits integer NOT NULL);
CREATE TABLE IF NOT EXISTS ap_sessions (id text PRIMARY KEY, until_ms bigint NOT NULL);
