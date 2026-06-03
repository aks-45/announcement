import { Router } from 'express';
import { withTransaction, query } from '../db.js';
import { requireServiceApiKey } from '../middleware/auth.js';
import { validate, completeSchema, failSchema } from '../validators.js';

export const serviceRouter = Router();

serviceRouter.use(requireServiceApiKey);

serviceRouter.post('/announcements/claim', async (req, res, next) => {
  try {
    const serviceName = req.body?.serviceName || 'windows-announcer';
    const row = await withTransaction(async (client) => {
      const result = await client.query(
        `UPDATE announcements
         SET status = 'processing',
             processing_started_at = NOW(),
             claimed_by = $1,
             error_message = NULL
         WHERE id = (
           SELECT id
           FROM announcements
           WHERE status = 'pending'
           ORDER BY created_at ASC
           FOR UPDATE SKIP LOCKED
           LIMIT 1
         )
         RETURNING *`,
        [serviceName]
      );
      return result.rows[0] || null;
    });

    res.json({ announcement: row ? mapAnnouncement(row) : null });
  } catch (error) {
    next(error);
  }
});

serviceRouter.post('/announcements/:id/complete', validate(completeSchema), async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE announcements
       SET status = 'completed', completed_at = NOW(), playback_result = $2
       WHERE id = $1 AND status = 'processing'
       RETURNING *`,
      [req.params.id, req.body.playbackResult]
    );
    res.json({ announcement: result.rows[0] ? mapAnnouncement(result.rows[0]) : null });
  } catch (error) {
    next(error);
  }
});

serviceRouter.post('/announcements/:id/fail', validate(failSchema), async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE announcements
       SET status = 'failed', failed_at = NOW(), error_message = $2, retry_count = retry_count + 1
       WHERE id = $1 AND status = 'processing'
       RETURNING *`,
      [req.params.id, req.body.errorMessage]
    );
    res.json({ announcement: result.rows[0] ? mapAnnouncement(result.rows[0]) : null });
  } catch (error) {
    next(error);
  }
});

function mapAnnouncement(row) {
  return {
    id: row.id,
    message: row.message,
    status: row.status,
    batchNumber: row.batch_number,
    batchTiming: row.batch_timing,
    classroomNumber: row.classroom_number,
    floorNumber: row.floor_number
  };
}
