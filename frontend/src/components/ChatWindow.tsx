import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { MessageInput } from './MessageInput';
import { ProfilePanel } from './ProfilePanel';
import { MediaDisplay, type MessageMedia } from './MediaDisplay';

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderUsername: string;
  createdAt: string;
  media?: MessageMedia;
}

interface ChatUser {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  bio?: string;
  email: string;
  phone?: string;
  website?: string;
  status: 'online' | 'away' | 'offline';
  lastSeen?: Date;
}

export const ChatWindow = () => {
  const { currentChat } = useChatStore();
  const { user } = useAuthStore();
  const { socket } = useWebSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [usersTyping, setUsersTyping] = useState<Set<string>>(new Set());
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [chatUser] = useState<ChatUser | null>(null);

  useEffect(() => {
    if (!socket || !currentChat) return;

    socket.emit('chat:join', currentChat.id);

    const handleNewMessage = (data: any) => {
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          ...data,
        },
      ]);
    };

    const handleUserTyping = (data: any) => {
      setUsersTyping((prev) => new Set([...prev, data.userId]));
      setTimeout(() => {
        setUsersTyping((prev) => {
          const newSet = new Set(prev);
          newSet.delete(data.userId);
          return newSet;
        });
      }, 3000);
    };

    socket.on('message:new', handleNewMessage);
    socket.on('user:typing', handleUserTyping);

    return () => {
      socket.emit('chat:leave', currentChat.id);
      socket.off('message:new', handleNewMessage);
      socket.off('user:typing', handleUserTyping);
    };
  }, [socket, currentChat]);

  if (!currentChat) {
    return (
      <div className="flex-1 bg-gray-100 dark:bg-slate-900 flex items-center justify-center">
        <p className="text-gray-600 dark:text-gray-400 text-lg">Выбери чат</p>
      </div>
    );
  }

  const handleCallClick = (type: 'voice' | 'video') => {
    console.log(`Starting ${type} call with ${currentChat.name}`);
    // TODO: Implement call initiation
  };

  const handleBlockClick = () => {
    console.log(`Blocking ${currentChat.name}`);
    // TODO: Implement blocking
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 h-screen">
      {/* Header with Profile Button */}
      <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {chatUser?.avatar ? (
            <img
              src={chatUser.avatar}
              alt={chatUser.username}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
              {chatUser?.firstName?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {currentChat.name}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {chatUser?.status === 'online' ? '🟢 В сети' : '⚫ Был давно'}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleCallClick('voice')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition text-gray-600 dark:text-gray-400"
            title="Голосовой звонок"
          >
            ☎️
          </button>
          <button
            onClick={() => handleCallClick('video')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition text-gray-600 dark:text-gray-400"
            title="Видео звонок"
          >
            📹
          </button>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition text-gray-600 dark:text-gray-400"
            title="Профиль пользователя"
          >
            ⓘ
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            Нет сообщений. Начни переписку!
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`rounded-lg ${
                  msg.senderId === user?.id
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-200 dark:bg-slate-700 text-gray-900 dark:text-white'
                }`}
              >
                {msg.media ? (
                  <div className="p-2">
                    <MediaDisplay media={msg.media} />
                    {msg.content && <p className="mt-2 px-4 py-1">{msg.content}</p>}
                  </div>
                ) : (
                  <div className="px-4 py-2">{msg.content}</div>
                )}
              </div>
            </div>
          ))
        )}

        {usersTyping.size > 0 && (
          <div className="flex justify-start">
            <div className="text-gray-500 dark:text-gray-400 text-sm italic">
              печатают...
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <MessageInput
        chatId={currentChat.id}
        socket={socket}
        onMediaUpload={(files) => {
          if (files.length > 0) {
            files.forEach((file) => {
              const mediaMsg: Message = {
                id: Math.random().toString(),
                content: `Отправил ${file.type}`,
                senderId: user?.id || '',
                senderUsername: user?.username || 'Unknown',
                createdAt: new Date().toISOString(),
                media: {
                  id: file.id,
                  url: file.url,
                  type: file.type as 'image' | 'video' | 'audio' | 'file',
                  name: file.name,
                },
              };
              setMessages((prev) => [...prev, mediaMsg]);
              socket?.emit('message:send', {
                chatId: currentChat.id,
                content: `Отправил ${file.type}`,
                media: mediaMsg.media,
              });
            });
          }
        }}
      />

      {/* Profile Panel */}
      {chatUser && (
        <ProfilePanel
          user={chatUser as any}
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          onCall={handleCallClick}
          onBlock={handleBlockClick}
        />
      )}
    </div>
  );
};
