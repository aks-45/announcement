import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { createToken, optionalAuth } from '../middleware/auth.js';
import { validate, loginSchema } from '../validators.js';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

export const authRouter = Router();

authRouter.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await query(
      'SELECT id, name, email, password_hash, role FROM users WHERE email = $1 AND is_active = TRUE',
      [email.toLowerCase()]
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      throw new AppError(401, 'Invalid email or password');
    }

    const token = createToken(user);
    res.cookie('session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.cookieSecure,
      maxAge: 8 * 60 * 60 * 1000
    });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('session');
  res.json({ ok: true });
});

authRouter.get('/me', optionalAuth, (req, res) => {
  res.json({ user: req.user || null });
});
