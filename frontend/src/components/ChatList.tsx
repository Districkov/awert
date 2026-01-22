import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { API_CONFIG, getFullUrl } from '../config/api';
import { useFetch } from '../hooks/useFetch';
import { Chat, User } from '../types';
import { UserSearch } from './UserSearch';

export const ChatList = () => {
  const { user, accessToken } = useAuthStore();
  const { chats, setChats, currentChat, setCurrentChat } = useChatStore();
  const { request } = useFetch();
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredChats, setFilteredChats] = useState<Chat[]>([]);
  const [showNewChatModal, setShowNewChatModal] = useState(false);

  const handleStartChat = async (selectedUser: User) => {
    try {
      // Создать или найти чат с этим пользователем
      const response = await request(
        getFullUrl(`${API_CONFIG.ENDPOINTS.CHATS}/or-create`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ userId: selectedUser.id }),
          retries: 1
        }
      );

      const newChat = response as Chat;
      
      // Обновить список чатов
      setChats([...chats.filter(c => c.id !== newChat.id), newChat]);
      
      // Открыть чат
      setCurrentChat(newChat);
      
      // Закрыть модальное окно
      setShowNewChatModal(false);
    } catch (error) {
      console.error('Failed to create/open chat:', error);
    }
  };

  useEffect(() => {
    if (!accessToken) return;

    const fetchChats = async () => {
      try {
        const data = await request(
          getFullUrl(API_CONFIG.ENDPOINTS.CHATS),
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            retries: 2
          }
        );
        setChats(data as Chat[]);
      } catch (error) {
        console.error('Failed to fetch chats:', error);
      }
    };

    fetchChats();
    const interval = setInterval(fetchChats, 5000);
    return () => clearInterval(interval);
  }, [accessToken, setChats, request]);

  // Фильтрация чатов по поисковому запросу
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredChats(chats);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = chats.filter((chat) => {
      const chatName = (chat.name || '').toLowerCase();
      const memberNames = (chat.members || [])
        .map((m) => `${m.firstName} ${m.lastName}`.toLowerCase())
        .join(' ');

      return chatName.includes(query) || memberNames.includes(query);
    });

    setFilteredChats(filtered);
  }, [searchQuery, chats]);

  return (
    <div className="w-72 bg-white dark:bg-slate-900 border-r border-gray-300 dark:border-slate-700 flex flex-col h-screen">
      {/* Header */}
      <div className="bg-gray-50 dark:bg-slate-800 border-b border-gray-300 dark:border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Чаты</h1>
          <button
            onClick={() => setShowNewChatModal(true)}
            className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition"
            title="Новый чат"
          >
            +
          </button>
        </div>
        {user && (
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{user.username}</p>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="border-b border-gray-200 dark:border-slate-700 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Новый чат
              </h2>
              <button
                onClick={() => setShowNewChatModal(false)}
                className="text-2xl text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <UserSearch
                onUserSelect={(selectedUser: User) => {
                  handleStartChat(selectedUser);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="border-b border-gray-300 dark:border-slate-700 px-4 py-3">
        <input
          type="text"
          placeholder="Поиск пользователя или чата..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
        />
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {filteredChats.length === 0 ? (
          <div className="p-6 text-center text-gray-500 dark:text-gray-400">
            {searchQuery ? 'Не найдено' : 'Нет чатов'}
          </div>
        ) : (
          filteredChats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => setCurrentChat(chat)}
              className={`w-full px-6 py-4 text-left border-b border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 transition ${
                currentChat?.id === chat.id ? 'bg-blue-50 dark:bg-slate-700' : ''
              }`}
            >
              <div className="font-semibold text-gray-800 dark:text-white">
                {chat.name || 'Личный чат'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {chat.members?.length || 0} участников
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
