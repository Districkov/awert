import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import path from 'path';
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

import authRoutes from './routes/auth';
import chatRoutes from './routes/chats';
import userRoutes from './routes/users';
import { mediaRouter } from './routes/media';
import { rateLimitMiddleware } from './middleware/rateLimitMiddleware';
import { logger } from './utils/logger';
import { mediaService } from './services/mediaService';

const app = express();
const server = http.createServer(app);

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const PORT = process.env.PORT || 3000;

const io = new SocketIOServer(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting for auth routes
app.use('/api/auth', rateLimitMiddleware);

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/users', userRoutes);
app.use('/api/media', mediaRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error', { message: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

interface SocketData {
  userId: string;
}

// Socket.IO with JWT verification
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication failed'));
  }

  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET not configured');
    }
    const decoded = jwt.verify(token, jwtSecret) as { id: string };
    (socket.data as SocketData).userId = decoded.id;
    next();
  } catch (error: any) {
    logger.error('Socket auth error', { message: error.message });
    next(new Error('Authentication failed'));
  }
});

io.on('connection', (socket) => {
  logger.info('User connected', { userId: (socket.data as SocketData).userId });

  // Join chat room
  socket.on('chat:join', (chatId: string) => {
    socket.join(`chat:${chatId}`);
    socket.broadcast.to(`chat:${chatId}`).emit('user:joined', {
      userId: (socket.data as SocketData).userId
    });
  });

  // Leave chat room
  socket.on('chat:leave', (chatId: string) => {
    socket.leave(`chat:${chatId}`);
    socket.broadcast.to(`chat:${chatId}`).emit('user:left', {
      userId: (socket.data as SocketData).userId
    });
  });

  // Send message
  socket.on('message:send', (data: { chatId: string; content: string }) => {
    io.to(`chat:${data.chatId}`).emit('message:new', {
      content: data.content,
      senderId: (socket.data as SocketData).userId,
      timestamp: new Date()
    });
  });

  // User typing
  socket.on('user:typing', (chatId: string) => {
    socket.broadcast.to(`chat:${chatId}`).emit('user:typing', {
      userId: (socket.data as SocketData).userId
    });
  });

  socket.on('disconnect', () => {
    logger.info('User disconnected', { userId: (socket.data as SocketData).userId });
  });
});

// Инициализировать медиа-сервис и запустить сервер
async function startServer() {
  try {
    await mediaService.initialize();
    logger.info('Media service initialized');

    server.listen(PORT, () => {
      logger.info(`🚀 Server running on http://localhost:${PORT}`);
      logger.info(`CORS enabled for ${FRONTEND_URL}`);
      logger.info(`Media uploads: http://localhost:${PORT}/uploads`);
    });
  } catch (error) {
    logger.error(`Failed to start server: ${error}`);
    process.exit(1);
  }
}

startServer();
