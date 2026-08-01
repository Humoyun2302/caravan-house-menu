-- Ensure at most one primary image per dish.
-- Clean up any duplicate primaries first (keep newest).

WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY dish_id
      ORDER BY created_at DESC, id DESC
    ) AS rn
  FROM dish_images
  WHERE is_primary = true
)
UPDATE dish_images
SET is_primary = false
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS one_primary_image_per_dish
ON dish_images (dish_id)
WHERE is_primary = true;
