import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, announcementSchema } from '../validators.js';
import { buildAnnouncementMessage } from '../utils/message.js';

export const announcementsRouter = Router();

announcementsRouter.use(requireAuth);

announcementsRouter.get('/', requireRole('admin', 'staff'), async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT a.*, u.name AS created_by_name
       FROM announcements a
       LEFT JOIN users u ON u.id = a.created_by
       ORDER BY a.created_at DESC
       LIMIT 200`
    );
    res.json({ announcements: result.rows.map(mapAnnouncement) });
  } catch (error) {
    next(error);
  }
});

announcementsRouter.post('/', requireRole('admin', 'staff'), validate(announcementSchema), async (req, res, next) => {
  try {
    const message = buildAnnouncementMessage(req.body);
    const result = await query(
      `INSERT INTO announcements
       (batch_number, batch_timing, classroom_number, floor_number, message, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        req.body.batchNumber,
        req.body.batchTiming,
        req.body.classroomNumber,
        req.body.floorNumber,
        message,
        req.user.sub
      ]
    );
    res.status(201).json({ announcement: mapAnnouncement(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

function mapAnnouncement(row) {
  return {
    id: row.id,
    batchNumber: row.batch_number,
    batchTiming: row.batch_timing,
    classroomNumber: row.classroom_number,
    floorNumber: row.floor_number,
    message: row.message,
    status: row.status,
    createdByName: row.created_by_name,
    claimedBy: row.claimed_by,
    createdAt: row.created_at,
    processingStartedAt: row.processing_started_at,
    completedAt: row.completed_at,
    failedAt: row.failed_at,
    playbackResult: row.playback_result,
    errorMessage: row.error_message,
    retryCount: row.retry_count
  };
}
