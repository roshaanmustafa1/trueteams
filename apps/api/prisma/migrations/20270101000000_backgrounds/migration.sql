-- Pictures a person keeps for the background of the app. Like timers they
-- follow the person across workspaces, so they are not tenant-scoped. The API
-- allows three each.
CREATE TABLE backgrounds (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('image/webp', 'image/jpeg')),
  size integer NOT NULL CHECK (size BETWEEN 1 AND 524288),
  data bytea NOT NULL,
  created_at timestamptz(3) NOT NULL
);
CREATE INDEX ix_backgrounds__user ON backgrounds (user_id, created_at);
