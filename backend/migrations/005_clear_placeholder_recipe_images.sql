-- Migration 005: Convert legacy placeholder SVG paths to NULL so text placeholder renders

UPDATE recipes
SET image_url = NULL
WHERE image_url = '/recipes/placeholder.svg';
