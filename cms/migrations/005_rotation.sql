-- Завъртане на снимка (0/90/180/270°), прилагано върху оригинала при изграждането на публикувания вариант.
ALTER TABLE media_assets ADD COLUMN rotation INTEGER NOT NULL DEFAULT 0 CHECK (rotation IN (0, 90, 180, 270));
