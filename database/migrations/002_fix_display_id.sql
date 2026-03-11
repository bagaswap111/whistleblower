-- Fix display_id column length (WB-2024-XXXXXX = 14 chars, needs > 12)
ALTER TABLE anonymous_users ALTER COLUMN display_id TYPE VARCHAR(20);
