import express, { Request, Response, NextFunction } from 'express';

// Rate limiting in-memory store (for production use Redis)
interface RateLimitStore {
  [key: string]: { count: number; resetTime: number };
}

const store: RateLimitStore = {};
const LIMIT = 5; // 5 requests
const WINDOW = 15 * 60 * 1000; // 15 minutes

export const rateLimitMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  if (!store[ip]) {
    store[ip] = { count: 0, resetTime: now + WINDOW };
  }

  const record = store[ip];

  // Reset if window expired
  if (now > record.resetTime) {
    record.count = 0;
    record.resetTime = now + WINDOW;
  }

  record.count++;

  // Check limit
  if (record.count > LIMIT) {
    return res.status(429).json({
      error: 'Too many requests. Please try again later.',
      retryAfter: Math.ceil((record.resetTime - now) / 1000)
    });
  }

  next();
};

// Cleanup expired entries every 10 minutes
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach(ip => {
    if (now > store[ip].resetTime) {
      delete store[ip];
    }
  });
}, 10 * 60 * 1000);
