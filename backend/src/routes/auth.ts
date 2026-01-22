import express, { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { generateTokens } from '../services/tokenService';
import { validateRegisterData, isValidEmail } from '../utils/validation';
import { logger } from '../utils/logger';

const router = express.Router();
const prisma = new PrismaClient();

// REGISTER
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, username, password, firstName, lastName } = req.body;

    // Валидация входных данных
    const validation = validateRegisterData({ email, username, password });
    if (!validation.isValid) {
      logger.warn('Invalid registration data', { email, errors: validation.errors });
      return res.status(400).json({ error: 'Invalid input', details: validation.errors });
    }

    const existingUser = await prisma.user.findFirst({
      where: { 
        OR: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }] 
      }
    });

    if (existingUser) {
      logger.warn('Registration: user already exists', { email, username });
      return res.status(400).json({ error: 'Email or username already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        password: hashedPassword,
        firstName: firstName || '',
        lastName: lastName || ''
      }
    });

    const { accessToken, refreshToken } = generateTokens(user.id, user.email);
    logger.info('User registered successfully', { userId: user.id, email: user.email });

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName
      },
      accessToken,
      refreshToken
    });
  } catch (error: any) {
    logger.error('Registration error', { message: error.message, stack: error.stack });
    res.status(500).json({ error: 'Registration failed' });
  }
});

// LOGIN
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

    if (!user) {
      logger.warn('Login failed: user not found', { email });
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      logger.warn('Login failed: invalid password', { email });
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user.id, user.email);
    logger.info('User logged in', { userId: user.id, email: user.email });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar
      },
      accessToken,
      refreshToken
    });
  } catch (error: any) {
    logger.error('Login error', { message: error.message });
    res.status(500).json({ error: 'Login failed' });
  }
});

// REFRESH TOKEN
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ error: 'No refresh token' });
    }

    const jwtRefreshSecret = process.env.REFRESH_TOKEN_SECRET || process.env.JWT_REFRESH_SECRET;
    if (!jwtRefreshSecret) {
      throw new Error('JWT_REFRESH_SECRET not configured');
    }

    const decoded = jwt.verify(refreshToken, jwtRefreshSecret) as { id: string; email: string };
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded.id, decoded.email);

    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch (error) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

export default router;
