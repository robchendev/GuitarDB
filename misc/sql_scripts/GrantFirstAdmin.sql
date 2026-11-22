INSERT INTO "AspNetUserRoles" (user_id, role_id)
SELECT u.id, r.id
FROM "AspNetUsers" u CROSS JOIN "AspNetRoles" r
WHERE u.user_name = NULL  -- Replace NULL with the exact GuitarDB username in single quotes.
  AND u.email_confirmed
  AND r.name = 'Admin'
  AND NOT EXISTS (
    SELECT 1 FROM "AspNetUserRoles" ur WHERE ur.role_id = r.id
  )
ON CONFLICT DO NOTHING
RETURNING user_id;
