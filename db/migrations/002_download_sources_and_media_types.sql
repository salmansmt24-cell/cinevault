CREATE TABLE IF NOT EXISTS download_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  media_id UUID NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  quality TEXT NOT NULL DEFAULT 'Original',
  format TEXT NOT NULL DEFAULT 'auto',
  file_size TEXT,
  url TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  download_count BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS download_sources_media_active_idx
  ON download_sources(media_id, is_active, priority DESC);

ALTER TABLE media DROP CONSTRAINT IF EXISTS media_media_type_check;
ALTER TABLE media ADD CONSTRAINT media_media_type_check
  CHECK (media_type IN ('movie','drama','series','anime','documentary','tv_show','short_film','reality_show','web_series','other'));
