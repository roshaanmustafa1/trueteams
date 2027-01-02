-- When its sender last changed a message. Nullable, so code from before this
-- column keeps working.
ALTER TABLE messages ADD COLUMN edited_at timestamptz(3);
