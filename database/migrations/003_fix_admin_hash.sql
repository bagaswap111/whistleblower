-- This migration removes the broken admin hash so the backend seed script can fix it on startup
UPDATE government_officials 
SET password_hash = 'NEEDS_RESET' 
WHERE username = 'admin' AND length(password_hash) < 30;
