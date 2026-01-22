import { useCallback, useRef, useState } from 'react';
import { useMediaUpload } from '../hooks/useMediaUpload';

interface FileUploaderProps {
  onUpload?: (files: { id: string; url: string; type: string; name: string }[]) => void;
  maxSize?: number;
  allowedTypes?: string[];
  multipleFiles?: boolean;
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  onUpload,
  maxSize = 50 * 1024 * 1024,
  allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/webm',
    'audio/mpeg',
    'audio/wav',
  ],
  multipleFiles = true,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const uploadedFiles: { id: string; url: string; type: string; name: string }[] = [];

  const { uploadFile, uploadMultiple, uploadingFiles } = useMediaUpload({
    maxSize,
    allowedTypes,
    onSuccess: (file) => {
      if (file) {
        uploadedFiles.push(file);
        if (uploadingFiles.every((f) => f.status !== 'uploading')) {
          onUpload?.(uploadedFiles);
        }
      }
    },
  });

  /**
   * Обработка выбора файлов
   */
  const handleFileSelect = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;

      setShowProgress(true);
      const fileArray = Array.from(files);

      if (multipleFiles) {
        await uploadMultiple(fileArray);
      } else {
        await uploadFile(fileArray[0]);
      }
    },
    [uploadFile, uploadMultiple, multipleFiles]
  );

  /**
   * Клик по инпуту
   */
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  /**
   * Обработка Drag & Drop
   */
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  /**
   * Получить иконку файла
   */
  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return '🖼️';
    if (type.startsWith('video/')) return '🎥';
    if (type.startsWith('audio/')) return '🎵';
    return '📄';
  };

  return (
    <div className="w-full">
      {/* Drag and Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition ${
          isDragOver
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-gray-300 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-500'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multipleFiles}
          accept={allowedTypes.join(',')}
          onChange={(e) => handleFileSelect(e.target.files)}
          title="Выберите файлы для загрузки"
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <div className="text-3xl">📁</div>
          <p className="text-gray-700 dark:text-gray-300 font-medium">
            Перетащи файлы сюда или кликни
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Максимум {(maxSize / 1024 / 1024).toFixed(0)}MB
          </p>
        </div>
      </div>

      {/* Upload Progress */}
      {showProgress && uploadingFiles.length > 0 && (
        <div className="mt-4 space-y-3 max-h-64 overflow-y-auto">
          {uploadingFiles.map((file) => (
            <div
              key={file.fileName}
              className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">{getFileIcon(file.uploadedFile?.type || 'file')}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {file.fileName}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {file.status === 'uploading' && 'Загружается...'}
                        {file.status === 'success' && '✅ Загружен'}
                        {file.status === 'error' && `❌ ${file.error}`}
                      </p>
                    </div>
                  </div>

                  {file.status === 'uploading' && (
                    <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${file.progress}%` }}
                      />
                    </div>
                  )}

                  {file.status === 'uploading' && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {file.progress}%
                    </p>
                  )}
                </div>

                {file.status === 'success' && (
                  <div className="text-green-500 text-xl">✓</div>
                )}
                {file.status === 'error' && (
                  <div className="text-red-500 text-xl">✕</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded Files Preview */}
      {uploadingFiles.some((f) => f.status === 'success') && (
        <div className="mt-4">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Загруженные файлы
          </h3>
          <div className="grid grid-cols-3 gap-3 max-h-40 overflow-y-auto">
            {uploadingFiles
              .filter((f) => f.status === 'success' && f.uploadedFile)
              .map((file) => (
                <div
                  key={file.fileName}
                  className="relative rounded-lg overflow-hidden bg-gray-100 dark:bg-slate-800 aspect-square group"
                >
                  {file.uploadedFile?.type.startsWith('image/') ? (
                    <img
                      src={file.uploadedFile.url}
                      alt={file.fileName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">
                      {getFileIcon(file.uploadedFile?.type || 'file')}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <button
                      onClick={() => {
                        if (file.uploadedFile?.url) {
                          window.open(file.uploadedFile.url, '_blank');
                        }
                      }}
                      className="bg-white/90 hover:bg-white text-gray-900 px-3 py-1 rounded text-xs font-medium transition"
                    >
                      Просмотр
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
