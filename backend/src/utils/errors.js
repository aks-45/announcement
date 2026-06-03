export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function notFound(_req, _res, next) {
  next(new AppError(404, 'Resource not found'));
}

export function errorHandler(error, _req, res, _next) {
  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : error.message;
  if (statusCode === 500) {
    console.error(error);
  }
  res.status(statusCode).json({ error: message });
}
