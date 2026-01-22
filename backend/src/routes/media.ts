import express, { Router, Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import path from 'path';
import { mediaService } from '../services/mediaService';
import { logger } from '../utils/logger';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

/**
 * Конфигурация multer для загрузки файлов
 */
const storage = multer.memoryStorage(); // Сохранять файлы в памяти для обработки

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
  fileFilter: (req: any, file: any, cb: any) => {
    // Валидация на уровне multer
    const allowedMimes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/webm',
      'audio/mpeg',
      'audio/wav',
      'audio/ogg',
      'audio/webm',
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Тип файла ${file.mimetype} не поддерживается`));
    }
  },
});

/**
 * Middleware для обработки ошибок multer
 */
const handleMulterError = (
  err: Error | MulterError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res
        .status(400)
        .json({ error: 'Файл слишком большой (максимум 50MB)' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Слишком много файлов' });
    }
  }

  if (err) {
    return res.status(400).json({ error: err.message });
  }

  next();
};

/**
 * POST /api/media/upload
 * Загрузить один файл
 * Authentication: Required
 */
router.post(
  '/upload',
  authMiddleware,
  upload.single('file'),
  handleMulterError,
  async (req: any, res: Response) => {
    try {
      // Проверка, что файл был загружен
      if (!req.file) {
        return res.status(400).json({ error: 'Файл не был загружен' });
      }

      const userId = (req as any).userId; // добавляется authMiddleware
      logger.info(`User ${userId} uploading file: ${req.file.originalname}`);

      // Валидировать файл
      const validation = mediaService.validateFile(
        req.file.originalname,
        req.file.mimetype,
        req.file.size
      );

      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      // Сохранить файл
      const media = await mediaService.saveFile(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      // Если это изображение - получить размеры (TODO)
      if (req.file.mimetype.startsWith('image/')) {
        // const dimensions = await mediaService.getImageDimensions(media.path);
        // media.width = dimensions.width;
        // media.height = dimensions.height;
      }

      // Если это видео - получить длительность и создать превью (TODO)
      if (req.file.mimetype.startsWith('video/')) {
        // const duration = await mediaService.getMediaDuration(media.path);
        // media.duration = duration;
      }

      // Если это аудио - получить длительность (TODO)
      if (req.file.mimetype.startsWith('audio/')) {
        // const duration = await mediaService.getMediaDuration(media.path);
        // media.duration = duration;
      }

      logger.info(`File uploaded successfully: ${media.id}`);

      res.status(201).json({
        id: media.id,
        url: media.url,
        name: media.originalName,
        type: media.mimeType,
        size: media.size,
        createdAt: media.createdAt,
      });
    } catch (error) {
      logger.error(`File upload error: ${error}`);
      res.status(500).json({
        error: 'Ошибка при загрузке файла',
        details: error instanceof Error ? error.message : 'Неизвестная ошибка',
      });
    }
  }
);

/**
 * POST /api/media/upload-multiple
 * Загрузить несколько файлов
 * Authentication: Required
 */
router.post(
  '/upload-multiple',
  authMiddleware,
  upload.array('files', 10), // максимум 10 файлов за раз
  handleMulterError,
  async (req: any, res: Response) => {
    try {
      // Проверка, что файлы были загружены
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        return res.status(400).json({ error: 'Файлы не были загружены' });
      }

      const userId = (req as any).userId;
      logger.info(`User ${userId} uploading ${req.files.length} files`);

      const uploadedFiles = [];

      // Загрузить каждый файл
      for (const file of req.files) {
        try {
          // Валидировать файл
          const validation = mediaService.validateFile(
            file.originalname,
            file.mimetype,
            file.size
          );

          if (!validation.valid) {
            logger.warn(
              `File validation failed: ${file.originalname} - ${validation.error}`
            );
            continue;
          }

          // Сохранить файл
          const media = await mediaService.saveFile(
            file.buffer,
            file.originalname,
            file.mimetype
          );

          uploadedFiles.push({
            id: media.id,
            url: media.url,
            name: media.originalName,
            type: media.mimeType,
            size: media.size,
          });
        } catch (fileError) {
          logger.error(
            `Failed to upload file ${file.originalname}: ${fileError}`
          );
          // продолжить со следующего файла
          continue;
        }
      }

      if (uploadedFiles.length === 0) {
        return res.status(400).json({
          error: 'Не удалось загрузить ни один файл',
        });
      }

      logger.info(`${uploadedFiles.length} files uploaded successfully`);

      res.status(201).json({
        files: uploadedFiles,
        count: uploadedFiles.length,
      });
    } catch (error) {
      logger.error(`Batch file upload error: ${error}`);
      res.status(500).json({
        error: 'Ошибка при загрузке файлов',
        details: error instanceof Error ? error.message : 'Неизвестная ошибка',
      });
    }
  }
);

/**
 * DELETE /api/media/:fileId
 * Удалить файл
 * Authentication: Required
 */
router.delete('/:fileId', authMiddleware, async (req: any, res: Response) => {
  try {
    const { fileId } = req.params;

    // TODO: Проверить, что пользователь может удалить этот файл

    logger.info(`User deleting file: ${fileId}`);

    // TODO: Получить имя файла из БД и удалить

    res.status(200).json({ message: 'Файл удален' });
  } catch (error) {
    logger.error(`File deletion error: ${error}`);
    res.status(500).json({
      error: 'Ошибка при удалении файла',
      details: error instanceof Error ? error.message : 'Неизвестная ошибка',
    });
  }
});

/**
 * GET /api/media/info/:fileId
 * Получить информацию о файле
 * Authentication: Optional
 */
router.get('/info/:fileId', async (req: any, res: Response) => {
  try {
    const { fileId } = req.params;

    // TODO: Получить информацию о файле из БД

    logger.info(`Getting file info: ${fileId}`);

    res.status(200).json({
      error: 'Получение информации о файле не реализовано',
    });
  } catch (error) {
    logger.error(`Get file info error: ${error}`);
    res.status(500).json({
      error: 'Ошибка при получении информации о файле',
      details: error instanceof Error ? error.message : 'Неизвестная ошибка',
    });
  }
});

export const mediaRouter = router;
