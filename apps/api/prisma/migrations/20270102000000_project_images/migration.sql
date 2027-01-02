-- A small square picture of a project, as a data URL like a person's photo.
-- Nullable, so code from before this column keeps working.
ALTER TABLE projects ADD COLUMN image text CHECK (length(image) <= 60000);
