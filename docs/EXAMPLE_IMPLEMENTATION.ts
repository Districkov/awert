// ================================================================
// 📁 ПРИМЕР РЕАЛИЗАЦИИ: Media Upload Service (Frontend)
// ================================================================
// Это полный рабочий пример для Phase 1, который вы можете
// использовать как стартовый шаблон для остальных фич

import { useState, useCallback, useRef } from 'react';
import { useFetch } from './useFetch';
import { API_CONFIG, getFullUrl } from '../config/api';

// ================================================================
// TYPES
// ================================================================

interface UploadTask {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'failed';
  error?: string;
  previewUrl?: string;
}

interface MediaResponse {
  id: string;
  url: string;
  thumbnailUrl?: string;
  size: number;
  mime: string;
  duration?: number;
  width?: number;
  height?: number;
}

// ================================================================
// HOOKS: useMediaUpload
// ================================================================

export const useMediaUpload = () => {
  const [uploads, setUploads] = useState<UploadTask[]>([]);
  const { request } = useFetch();
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());

  // Валидация файла
  const validateFile = useCallback((file: File): string | null => {
    const MAX_SIZES = {
      image: 10 * 1024 * 1024,      // 10MB
      video: 100 * 1024 * 1024,     // 100MB
      audio: 20 * 1024 * 1024,      // 20MB
      document: 50 * 1024 * 1024    // 50MB
    };

    const ALLOWED_TYPES = {
      image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      video: ['video/mp4', 'video/webm'],
      audio: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
      document: ['application/pdf']
    };

    // Определяем тип
    let type: keyof typeof MAX_SIZES = 'document';
    if (file.type.startsWith('image/')) type = 'image';
    else if (file.type.startsWith('video/')) type = 'video';
    else if (file.type.startsWith('audio/')) type = 'audio';

    // Проверяем размер
    if (file.size > MAX_SIZES[type]) {
      return `File too large. Max ${MAX_SIZES[type] / 1024 / 1024}MB`;
    }

    // Проверяем тип
    if (!ALLOWED_TYPES[type]?.includes(file.type)) {
      return `File type not allowed: ${file.type}`;
    }

    return null;
  }, []);

  // Создание превью
  const createPreview = useCallback((file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.readAsDataURL(file);
    });
  }, []);

  // Загрузка файла
  const uploadFile = useCallback(
    async (file: File, chatId?: string) => {
      // Валидация
      const error = validateFile(file);
      if (error) {
        throw new Error(error);
      }

      const taskId = Math.random().toString(36);
      
      // Создаем preview
      let previewUrl: string | undefined;
      if (file.type.startsWith('image/')) {
        previewUrl = await createPreview(file);
      }

      // Добавляем task в список
      setUploads(prev => [...prev, {
        id: taskId,
        file,
        progress: 0,
        status: 'uploading',
        previewUrl
      }]);

      try {
        // Создаем FormData
        const formData = new FormData();
        formData.append('file', file);
        if (chatId) formData.append('chatId', chatId);
        formData.append('type', this.getMediaType(file.type));

        // Создаем AbortController для отмены
        const abortController = new AbortController();
        abortControllersRef.current.set(taskId, abortController);

        // Загружаем с отслеживанием прогресса
        const xhr = new XMLHttpRequest();

        // Отслеживание прогресса
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 100);
            setUploads(prev => prev.map(u =>
              u.id === taskId ? { ...u, progress } : u
            ));
          }
        });

        // Обработка результата
        return new Promise<MediaResponse>((resolve, reject) => {
          xhr.addEventListener('load', () => {
            if (xhr.status === 201) {
              const response = JSON.parse(xhr.responseText);
              setUploads(prev => prev.map(u =>
                u.id === taskId
                  ? { ...u, status: 'completed', progress: 100 }
                  : u
              ));
              abortControllersRef.current.delete(taskId);
              resolve(response);
            } else {
              throw new Error(`Upload failed: ${xhr.status}`);
            }
          });

          xhr.addEventListener('error', () => {
            setUploads(prev => prev.map(u =>
              u.id === taskId
                ? { ...u, status: 'failed', error: 'Upload failed' }
                : u
            ));
            abortControllersRef.current.delete(taskId);
            reject(new Error('Upload failed'));
          });

          xhr.addEventListener('abort', () => {
            setUploads(prev => prev.map(u =>
              u.id === taskId
                ? { ...u, status: 'failed', error: 'Upload cancelled' }
                : u
            ));
            abortControllersRef.current.delete(taskId);
            reject(new Error('Upload cancelled'));
          });

          xhr.open('POST', getFullUrl('/api/media/upload'));
          xhr.setRequestHeader('Authorization', `Bearer ${localStorage.getItem('accessToken')}`);
          xhr.send(formData);
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setUploads(prev => prev.map(u =>
          u.id === taskId ? { ...u, status: 'failed', error: message } : u
        ));
        throw err;
      }
    },
    [validateFile, createPreview]
  );

  // Отмена загрузки
  const cancelUpload = useCallback((taskId: string) => {
    const controller = abortControllersRef.current.get(taskId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(taskId);
    }
  }, []);

  // Удаление файла со списка
  const removeUpload = useCallback((taskId: string) => {
    setUploads(prev => prev.filter(u => u.id !== taskId));
  }, []);

  // Очистка завершенных загрузок
  const clearCompleted = useCallback(() => {
    setUploads(prev => prev.filter(u => u.status !== 'completed'));
  }, []);

  return {
    uploads,
    uploadFile,
    cancelUpload,
    removeUpload,
    clearCompleted
  };
};

// ================================================================
// КОМПОНЕНТ: FileUploader
// ================================================================

interface FileUploaderProps {
  onUpload?: (media: MediaResponse) => void;
  onError?: (error: Error) => void;
  chatId?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  onUpload,
  onError,
  chatId,
  accept = 'image/*,video/*,audio/*,.pdf',
  multiple = true,
  disabled = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const { uploadFile, uploads, cancelUpload } = useMediaUpload();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Обработка выбора файла
  const handleFileSelect = useCallback(
    async (files: FileList | null) => {
      if (!files) return;

      setIsUploading(true);

      for (let i = 0; i < files.length; i++) {
        try {
          const media = await uploadFile(files[i], chatId);
          onUpload?.(media);
        } catch (error) {
          onError?.(error as Error);
        }
      }

      setIsUploading(false);
    },
    [uploadFile, chatId, onUpload, onError]
  );

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        ref={dropZoneRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition
          ${isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-gray-50 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onClick={() => !disabled && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          onChange={(e) => handleFileSelect(e.target.files)}
          disabled={disabled}
          className="hidden"
        />

        <div className="space-y-2">
          <svg
            className="mx-auto w-12 h-12 text-gray-400"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20a4 4 0 004 4h24a4 4 0 004-4V20m-14-8v16m0 0l4-4m-4 4l-4-4"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="text-gray-700 font-medium">
            Drag files here or click to select
          </p>
          <p className="text-sm text-gray-500">
            Images (10MB), Videos (100MB), Audio (20MB)
          </p>
        </div>
      </div>

      {/* Upload Progress */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((upload) => (
            <UploadItem
              key={upload.id}
              upload={upload}
              onCancel={() => cancelUpload(upload.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ================================================================
// КОМПОНЕНТ: UploadItem (Progress Bar)
// ================================================================

interface UploadItemProps {
  upload: UploadTask;
  onCancel: () => void;
}

const UploadItem: React.FC<UploadItemProps> = ({ upload, onCancel }) => {
  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-3 flex-1">
          {upload.previewUrl && (
            <img
              src={upload.previewUrl}
              alt=""
              className="w-10 h-10 rounded object-cover"
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {upload.file.name}
            </p>
            <p className="text-xs text-gray-500">
              {(upload.file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        </div>

        {upload.status === 'failed' && (
          <button
            onClick={onCancel}
            className="ml-2 text-red-600 hover:text-red-700"
          >
            ✕
          </button>
        )}
      </div>

      {/* Progress Bar */}
      {upload.status !== 'completed' && upload.status !== 'failed' && (
        <div className="space-y-2">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${upload.progress}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-xs text-gray-500">
            <span>{upload.progress}%</span>
            {upload.status === 'uploading' && (
              <button
                onClick={onCancel}
                className="text-red-600 hover:text-red-700"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Status */}
      {upload.status === 'completed' && (
        <div className="flex items-center space-x-2 text-green-600 text-sm">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          Uploaded successfully
        </div>
      )}

      {upload.status === 'failed' && (
        <div className="flex items-center space-x-2 text-red-600 text-sm">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          {upload.error}
        </div>
      )}
    </div>
  );
};

// ================================================================
// Helper Functions
// ================================================================

function getMediaType(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  return 'document';
}

export default FileUploader;

// ================================================================
// USAGE EXAMPLE
// ================================================================

/*

import { FileUploader } from './components/FileUploader';

function ChatWindow() {
  const handleMediaUpload = (media) => {
    // Send message with media
    socket.emit('message:send', {
      chatId: currentChat.id,
      content: '',
      mediaId: media.id
    });
  };

  return (
    <div>
      <FileUploader 
        chatId={currentChat.id}
        onUpload={handleMediaUpload}
        onError={(error) => console.error(error)}
      />
    </div>
  );
}

*/
