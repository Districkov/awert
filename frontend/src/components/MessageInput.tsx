import { useState } from 'react';
import { Socket } from 'socket.io-client';
import { MediaUploadModal } from './MediaUploadModal';

interface MessageInputProps {
  chatId: string;
  socket: Socket | null;
  onMediaUpload?: (files: { id: string; url: string; type: string; name: string }[]) => void;
}

export const MessageInput = ({ chatId, socket, onMediaUpload }: MessageInputProps) => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showMediaMenu, setShowMediaMenu] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);

    if (!isTyping && socket) {
      setIsTyping(true);
      socket.emit('user:typing', chatId);
      
      setTimeout(() => {
        setIsTyping(false);
      }, 3000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && socket) {
      socket.emit('message:send', { chatId, content: message });
      setMessage('');
      setIsTyping(false);
    }
  };

  const handleMediaClick = (type: 'image' | 'video' | 'audio') => {
    console.log(`Opening ${type} upload`);
    setShowMediaModal(true);
    setShowMediaMenu(false);
  };

  const handleMediaUpload = (files: { id: string; url: string; type: string; name: string }[]) => {
    console.log('Files uploaded:', files);
    onMediaUpload?.(files);
    // TODO: Send media messages to socket
  };

  return (
    <div className="border-t border-gray-200 dark:border-slate-700 px-6 py-4 space-y-2">
      {/* Media Upload Modal */}
      <MediaUploadModal
        isOpen={showMediaModal}
        onClose={() => setShowMediaModal(false)}
        onUpload={handleMediaUpload}
      />

      {/* Media Menu */}
      {showMediaMenu && (
        <div className="flex gap-2 items-center p-3 bg-gray-50 dark:bg-slate-800 rounded-lg">
          <button
            onClick={() => handleMediaClick('image')}
            className="flex-1 flex items-center justify-center gap-2 p-2 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg transition text-sm"
          >
            🖼️ Картина
          </button>
          <button
            onClick={() => handleMediaClick('video')}
            className="flex-1 flex items-center justify-center gap-2 p-2 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg transition text-sm"
          >
            🎥 Видео
          </button>
          <button
            onClick={() => handleMediaClick('audio')}
            className="flex-1 flex items-center justify-center gap-2 p-2 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg transition text-sm"
          >
            🎵 Аудио
          </button>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2 items-end">
        {/* Media Button */}
        <button
          type="button"
          onClick={() => setShowMediaMenu(!showMediaMenu)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition text-gray-600 dark:text-gray-400 text-xl"
          title="Загрузить медиа"
        >
          📎
        </button>

        {/* Message Input */}
        <input
          type="text"
          value={message}
          onChange={handleInput}
          placeholder="Сообщение..."
          className="flex-1 px-4 py-2 border border-gray-200 dark:border-slate-600 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
        />

        {/* Send Button */}
        <button
          type="submit"
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          disabled={!message.trim()}
        >
          ➤
        </button>
      </form>
    </div>
  );
};
