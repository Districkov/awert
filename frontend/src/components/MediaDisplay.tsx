import React from 'react';

export interface MessageMedia {
  id: string;
  url: string;
  type: 'image' | 'video' | 'audio' | 'file';
  name: string;
  size?: number;
}

interface MediaDisplayProps {
  media: MessageMedia;
}

export const MediaDisplay: React.FC<MediaDisplayProps> = ({ media }) => {
  if (media.type === 'image') {
    return (
      <img
        src={media.url}
        alt={media.name}
        className="max-w-sm rounded-lg shadow-lg mb-2 cursor-pointer hover:opacity-90 transition"
        onClick={() => window.open(media.url, '_blank')}
      />
    );
  }

  if (media.type === 'video') {
    return (
      <video
        src={media.url}
        controls
        className="max-w-sm rounded-lg shadow-lg mb-2"
        style={{ maxHeight: '400px' }}
      >
        Ваш браузер не поддерживает видео
      </video>
    );
  }

  if (media.type === 'audio') {
    return (
      <audio
        src={media.url}
        controls
        className="w-full max-w-sm mb-2"
      >
        Ваш браузер не поддерживает аудио
      </audio>
    );
  }

  // File
  return (
    <a
      href={media.url}
      download={media.name}
      className="flex items-center gap-2 p-3 bg-gray-100 dark:bg-slate-700 rounded-lg max-w-sm hover:bg-gray-200 dark:hover:bg-slate-600 transition"
    >
      <span className="text-2xl">📄</span>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{media.name}</p>
        {media.size && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {(media.size / 1024).toFixed(1)} KB
          </p>
        )}
      </div>
      <span className="text-xl">⬇️</span>
    </a>
  );
};
