import path from 'path';
import fs from 'fs/promises';
import { logger } from '../utils/logger';

/**
 * Интерфейс для загруженного медиа-файла
 */
export interface UploadedMedia {
  id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  path: string;
  url: string;
  width?: number;
  height?: number;
  duration?: number;
  createdAt: Date;
}

/**
 * Опции для сервиса медиа
 */
interface MediaServiceOptions {
  uploadDir?: string;
  maxFileSize?: number; // in bytes
  allowedMimeTypes?: string[];
}

/**
 * Сервис для работы с загрузкой и обработкой медиа-файлов
 */
class MediaService {
  private uploadDir: string;
  private maxFileSize: number;
  private allowedMimeTypes: string[];

  constructor(options: MediaServiceOptions = {}) {
    this.uploadDir = options.uploadDir || path.join(process.cwd(), 'uploads');
    this.maxFileSize = options.maxFileSize || 50 * 1024 * 1024; // 50MB
    this.allowedMimeTypes = options.allowedMimeTypes || [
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
  }

  /**
   * Инициализировать директории для загрузки
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      logger.info(`Media directory initialized: ${this.uploadDir}`);
    } catch (error) {
      logger.error(`Failed to initialize media directory: ${error}`);
      throw error;
    }
  }

  /**
   * Валидировать загружаемый файл
   */
  validateFile(
    fileName: string,
    mimeType: string,
    fileSize: number
  ): { valid: boolean; error?: string } {
    // Проверка MIME type
    if (!this.allowedMimeTypes.includes(mimeType)) {
      return {
        valid: false,
        error: `Тип файла ${mimeType} не поддерживается`,
      };
    }

    // Проверка размера
    if (fileSize > this.maxFileSize) {
      return {
        valid: false,
        error: `Файл больше ${(this.maxFileSize / 1024 / 1024).toFixed(0)}MB`,
      };
    }

    // Проверка расширения файла
    const ext = path.extname(fileName).toLowerCase();
    const validExtensions = [
      '.jpg',
      '.jpeg',
      '.png',
      '.gif',
      '.webp',
      '.mp4',
      '.webm',
      '.mpeg',
      '.mp3',
      '.wav',
      '.ogg',
    ];

    if (!validExtensions.includes(ext)) {
      return {
        valid: false,
        error: `Расширение файла ${ext} не поддерживается`,
      };
    }

    return { valid: true };
  }

  /**
   * Сохранить загруженный файл
   */
  async saveFile(
    buffer: Buffer,
    originalFileName: string,
    mimeType: string
  ): Promise<UploadedMedia> {
    try {
      // Генерировать уникальное имя файла
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 8);
      const ext = path.extname(originalFileName);
      const fileName = `${timestamp}-${random}${ext}`;
      const filePath = path.join(this.uploadDir, fileName);

      // Сохранить файл
      await fs.writeFile(filePath, buffer);

      // Создать объект медиа
      const media: UploadedMedia = {
        id: `media-${timestamp}-${random}`,
        originalName: originalFileName,
        fileName: fileName,
        mimeType: mimeType,
        size: buffer.length,
        path: filePath,
        url: `/uploads/${fileName}`, // TODO: изменить на полный URL в production
        createdAt: new Date(),
      };

      logger.info(`File saved: ${fileName} (${(buffer.length / 1024).toFixed(2)}KB)`);
      return media;
    } catch (error) {
      logger.error(`Failed to save file: ${error}`);
      throw error;
    }
  }

  /**
   * Удалить файл
   */
  async deleteFile(fileName: string): Promise<void> {
    try {
      const filePath = path.join(this.uploadDir, fileName);
      await fs.unlink(filePath);
      logger.info(`File deleted: ${fileName}`);
    } catch (error) {
      logger.error(`Failed to delete file: ${error}`);
      throw error;
    }
  }

  /**
   * Получить информацию о файле
   */
  async getFileInfo(fileName: string): Promise<UploadedMedia | null> {
    try {
      const filePath = path.join(this.uploadDir, fileName);
      const stats = await fs.stat(filePath);

      return {
        id: `media-${fileName}`,
        originalName: fileName,
        fileName: fileName,
        mimeType: 'unknown',
        size: stats.size,
        path: filePath,
        url: `/uploads/${fileName}`,
        createdAt: stats.birthtime,
      };
    } catch (error) {
      logger.error(`Failed to get file info: ${error}`);
      return null;
    }
  }

  /**
   * Получить детекты изображения (для картинок)
   * TODO: реализовать с использованием Sharp library
   */
  async getImageDimensions(
    filePath: string
  ): Promise<{ width?: number; height?: number }> {
    // TODO: implement with sharp
    return {};
  }

  /**
   * Получить длительность видео/аудио
   * TODO: реализовать с использованием ffprobe
   */
  async getMediaDuration(filePath: string): Promise<number | undefined> {
    // TODO: implement with ffprobe
    return undefined;
  }

  /**
   * Сжать изображение
   * TODO: реализовать с использованием Sharp library
   */
  async compressImage(
    inputPath: string,
    outputPath: string,
    options?: { quality?: number; maxWidth?: number; maxHeight?: number }
  ): Promise<void> {
    // TODO: implement with sharp
    logger.info(`Image compression not yet implemented: ${inputPath}`);
  }

  /**
   * Создать превью для видео
   * TODO: реализовать с использованием ffmpeg
   */
  async generateVideoThumbnail(
    inputPath: string,
    outputPath: string,
    timeInSeconds?: number
  ): Promise<void> {
    // TODO: implement with ffmpeg
    logger.info(`Video thumbnail generation not yet implemented: ${inputPath}`);
  }
}

// Экспортировать singleton
export const mediaService = new MediaService();
