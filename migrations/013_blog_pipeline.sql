-- Images and editorial metadata for n8n-generated daily blog posts.

ALTER TABLE daily_blog_posts ADD COLUMN IF NOT EXISTS image_path TEXT;
ALTER TABLE daily_blog_posts ADD COLUMN IF NOT EXISTS image_alt TEXT;
ALTER TABLE daily_blog_posts ADD COLUMN IF NOT EXISTS pipeline TEXT;
ALTER TABLE daily_blog_posts ADD COLUMN IF NOT EXISTS meta_json TEXT NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS daily_blog_posts_pipeline_idx
  ON daily_blog_posts (pipeline, date_key DESC);
