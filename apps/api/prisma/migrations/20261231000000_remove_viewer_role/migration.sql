-- The viewer role is gone. Whoever had it becomes a member, so nobody loses
-- their workspace. A role may be a list, such as "admin,viewer".
-- Run before the API that no longer knows the role: it refuses unknown roles.
UPDATE members
SET role = coalesce(
  nullif(array_to_string(array_remove(string_to_array(role, ','), 'viewer'), ','), ''),
  'member'
)
WHERE 'viewer' = ANY (string_to_array(role, ','));

UPDATE invitations
SET role = coalesce(
  nullif(array_to_string(array_remove(string_to_array(role, ','), 'viewer'), ','), ''),
  'member'
)
WHERE 'viewer' = ANY (string_to_array(role, ','));
