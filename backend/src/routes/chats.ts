import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest } from '../middleware/authMiddleware';

const router = express.Router();
const prisma = new PrismaClient();

// GET ALL CHATS
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const chats = await prisma.chat.findMany({
      where: {
        members: {
          some: { userId: req.user!.id }
        }
      },
      include: {
        members: true,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    res.json(chats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch chats' });
  }
});

// CREATE CHAT
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { name, isGroup, memberIds } = req.body;

    const chat = await prisma.chat.create({
      data: {
        name: isGroup ? name : null,
        isGroup,
        members: {
          create: [
            { userId: req.user!.id, role: 'admin' },
            ...memberIds.map((id: string) => ({ userId: id, role: 'member' }))
          ]
        }
      },
      include: { members: true }
    });

    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create chat' });
  }
});

// CREATE OR FIND PRIVATE CHAT WITH USER
router.post('/or-create', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.body;
    const currentUserId = req.user!.id;

    if (userId === currentUserId) {
      return res.status(400).json({ error: 'Cannot chat with yourself' });
    }

    // Проверить существует ли уже чат между пользователями
    const existingChat = await prisma.chat.findFirst({
      where: {
        isGroup: false,
        members: {
          every: {
            userId: {
              in: [currentUserId, userId]
            }
          }
        }
      },
      include: {
        members: {
          include: {
            user: true
          }
        }
      }
    });

    if (existingChat) {
      return res.json(existingChat);
    }

    // Создать новый приватный чат
    const newChat = await prisma.chat.create({
      data: {
        isGroup: false,
        members: {
          create: [
            { userId: currentUserId, role: 'member' },
            { userId: userId, role: 'member' }
          ]
        }
      },
      include: {
        members: {
          include: {
            user: true
          }
        }
      }
    });

    res.status(201).json(newChat);
  } catch (error) {
    console.error('Error creating/finding chat:', error);
    res.status(500).json({ error: 'Failed to create or find chat' });
  }
});

// GET CHAT MESSAGES
router.get('/:chatId/messages', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { chatId } = req.params;

    const messages = await prisma.message.findMany({
      where: { chatId },
      include: {
        sender: {
          select: { id: true, username: true, avatar: true }
        },
        media: true
      },
      orderBy: { createdAt: 'asc' }
    });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

export default router;
