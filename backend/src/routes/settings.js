import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth, requireRole, requireServiceApiKey } from '../middleware/auth.js';
import { validate, settingsSchema } from '../validators.js';

export const settingsRouter = Router();

settingsRouter.get('/public', requireServiceApiKey, getSettings);
settingsRouter.get('/', requireAuth, requireRole('admin', 'staff'), getSettings);

settingsRouter.put('/', requireAuth, requireRole('admin'), validate(settingsSchema), async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE announcement_settings
       SET voice = $1, speech_rate = $2, playback_volume = $3, polling_interval_seconds = $4
       WHERE id = 1
       RETURNING *`,
      [req.body.voice, req.body.speechRate, req.body.playbackVolume, req.body.pollingIntervalSeconds]
    );
    res.json({ settings: mapSettings(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

async function getSettings(_req, res, next) {
  try {
    const result = await query('SELECT * FROM announcement_settings WHERE id = 1');
    res.json({ settings: mapSettings(result.rows[0]) });
  } catch (error) {
    next(error);
  }
}

function mapSettings(row) {
  return {
    voice: row.voice,
    speechRate: row.speech_rate,
    playbackVolume: row.playback_volume,
    pollingIntervalSeconds: row.polling_interval_seconds,
    updatedAt: row.updated_at
  };
}
