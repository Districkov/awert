import { useState, useCallback } from 'react';
import { useAuthStore } from '../store/authStore';

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: 'idle' | 'uploading' | 'success' | 'error';
  error?: string;
  uploadedFile?: {
    id: string;
    url: string;
    type: string;
    name: string;
  };
}

interface UseMediaUploadOptions {
  maxSize?: number; // in bytes
  allowedTypes?: string[];
  onProgress?: (progress: UploadProgress) => void;
  onSuccess?: (file: UploadProgress['uploadedFile']) => void;
  onError?: (error: string) => void;
}

const DEFAULT_MAX_SIZE = 50 * 1024 * 1024; // 50MB
const DEFAULT_ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
];

export const useMediaUpload = (options: UseMediaUploadOptions = {}) => {
  const {
    maxSize = DEFAULT_MAX_SIZE,
    allowedTypes = DEFAULT_ALLOWED_TYPES,
    onProgress,
    onSuccess,
    onError,
  } = options;

  const { token } = useAuthStore();
  const [uploadingFiles, setUploadingFiles] = useState<UploadProgress[]>([]);

  /**
   * Валидация файла перед загрузкой
   */
  const validateFile = useCallback(
    (file: File): { valid: boolean; error?: string } => {
      if (!token) {
        return { valid: false, error: 'Не авторизирован' };
      }

      if (file.size > maxSize) {
        return {
          valid: false,
          error: `Файл больше ${(maxSize / 1024 / 1024).toFixed(0)}MB`,
        };
      }

      if (!allowedTypes.includes(file.type)) {
        return {
          valid: false,
          error: `Тип файла ${file.type} не поддерживается`,
        };
      }

      return { valid: true };
    },
    [maxSize, allowedTypes, token]
  );

  /**
   * Загрузить один файл
   */
  const uploadFile = useCallback(
    async (file: File): Promise<UploadProgress['uploadedFile'] | null> => {
      const validation = validateFile(file);
      if (!validation.valid) {
        const error = validation.error || 'Ошибка валидации';
        onError?.(error);
        return null;
      }

      const progress: UploadProgress = {
        fileName: file.name,
        progress: 0,
        status: 'uploading',
      };

      setUploadingFiles((prev) => [...prev, progress]);
      onProgress?.(progress);

      try {
        const formData = new FormData();
        formData.append('file', file);

        const xhr = new XMLHttpRequest();

        // Отслеживание прогресса
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progressPercent = (e.loaded / e.total) * 100;
            const updatedProgress: UploadProgress = {
              ...progress,
              progress: Math.round(progressPercent),
            };
            setUploadingFiles((prev) =>
              prev.map((p) =>
                p.fileName === file.name ? updatedProgress : p
              )
            );
            onProgress?.(updatedProgress);
          }
        });

        // Обработка завершения
        const uploadPromise = new Promise<UploadProgress['uploadedFile']>(
          (resolve, reject) => {
            xhr.addEventListener('load', () => {
              if (xhr.status === 200 || xhr.status === 201) {
                try {
                  const response = JSON.parse(xhr.responseText);
                  const uploadedFile: UploadProgress['uploadedFile'] = {
                    id: response.id,
                    url: response.url,
                    type: file.type,
                    name: file.name,
                  };

                  const successProgress: UploadProgress = {
                    fileName: file.name,
                    progress: 100,
                    status: 'success',
                    uploadedFile,
                  };

                  setUploadingFiles((prev) =>
                    prev.map((p) =>
                      p.fileName === file.name ? successProgress : p
                    )
                  );
                  onProgress?.(successProgress);
                  onSuccess?.(uploadedFile);
                  resolve(uploadedFile);
                } catch (err) {
                  reject(new Error('Ошибка парсинга ответа'));
                }
              } else {
                reject(
                  new Error(
                    `Ошибка загрузки: ${xhr.status} ${xhr.statusText}`
                  )
                );
              }
            });

            xhr.addEventListener('error', () => {
              reject(new Error('Ошибка сети при загрузке'));
            });

            xhr.addEventListener('abort', () => {
              reject(new Error('Загрузка отменена'));
            });

            // Отправка файла
            xhr.open('POST', `${import.meta.env.VITE_API_URL}/api/media/upload`);
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            xhr.send(formData);
          }
        );

        return await uploadPromise;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Ошибка загрузки';
        const errorProgress: UploadProgress = {
          fileName: file.name,
          progress: 0,
          status: 'error',
          error: errorMessage,
        };

        setUploadingFiles((prev) =>
          prev.map((p) =>
            p.fileName === file.name ? errorProgress : p
          )
        );
        onProgress?.(errorProgress);
        onError?.(errorMessage);
        return null;
      }
    },
    [validateFile, onProgress, onSuccess, onError]
  );

  /**
   * Загрузить несколько файлов
   */
  const uploadMultiple = useCallback(
    async (files: File[]): Promise<UploadProgress['uploadedFile'][]> => {
      const results: UploadProgress['uploadedFile'][] = [];

      for (const file of files) {
        const result = await uploadFile(file);
        if (result) {
          results.push(result);
        }
      }

      return results;
    },
    [uploadFile]
  );

  /**
   * Очистить файл из очереди загрузки
   */
  const removeUploadingFile = useCallback((fileName: string) => {
    setUploadingFiles((prev) => prev.filter((f) => f.fileName !== fileName));
  }, []);

  /**
   * Получить информацию о загружаемых файлах
   */
  const getUploadStatus = useCallback(
    (fileName: string): UploadProgress | undefined => {
      return uploadingFiles.find((f) => f.fileName === fileName);
    },
    [uploadingFiles]
  );

  /**
   * Очистить все загруженные файлы
   */
  const clearCompleted = useCallback(() => {
    setUploadingFiles((prev) =>
      prev.filter(
        (f) => f.status === 'uploading' || f.status === 'error'
      )
    );
  }, []);

  return {
    uploadFile,
    uploadMultiple,
    uploadingFiles,
    removeUploadingFile,
    getUploadStatus,
    clearCompleted,
    validateFile,
  };
};
