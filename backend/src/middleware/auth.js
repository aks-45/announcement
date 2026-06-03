import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

export function createToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export function requireAuth(req, _res, next) {
  const token = req.cookies?.session;
  if (!token) return next(new AppError(401, 'Authentication required'));

  try {
    req.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired session'));
  }
}

export function optionalAuth(req, _res, next) {
  const token = req.cookies?.session;
  if (!token) return next();

  try {
    req.user = jwt.verify(token, config.jwtSecret);
  } catch {
    req.user = null;
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(new AppError(403, 'Insufficient permissions'));
    }
    next();
  };
}

export function requireServiceApiKey(req, _res, next) {
  const header = req.get('x-service-api-key');
  if (!header || header !== config.serviceApiKey) {
    return next(new AppError(401, 'Invalid service API key'));
  }
  next();
}
