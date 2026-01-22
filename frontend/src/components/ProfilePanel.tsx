import React from 'react';
import { User } from '../types';

interface ProfilePanelProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onCall?: (type: 'voice' | 'video') => void;
  onBlock?: () => void;
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  user,
  isOpen,
  onClose,
  onCall,
  onBlock
}) => {
  if (!user) return null;

  const getInitials = (firstName?: string, lastName?: string) => {
    const first = firstName?.charAt(0).toUpperCase() || '';
    const last = lastName?.charAt(0).toUpperCase() || '';
    return first + last || '?';
  };

  return (
    <>
      {/* Overlay for closing */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-30 lg:hidden"
          onClick={onClose}
          style={{ zIndex: 40 }}
        />
      )}

      {/* Profile Panel */}
      <div
        className={`
          fixed lg:relative right-0 top-0 h-full w-full sm:w-96 
          bg-white dark:bg-slate-900 
          transform transition-transform duration-300
          border-l border-gray-200 dark:border-slate-700
          overflow-y-auto
          ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        `}
        style={{ zIndex: 41 }}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 p-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Профиль
          </h2>
          <button
            onClick={onClose}
            className="lg:hidden text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            ✕
          </button>
        </div>

        {/* Profile Content */}
        <div className="p-6 space-y-6">
          {/* Avatar */}
          <div className="text-center">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.username}
                className="w-24 h-24 rounded-full mx-auto object-cover border-4 border-blue-500"
              />
            ) : (
              <div className="w-24 h-24 rounded-full mx-auto bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-2xl font-bold">
                {getInitials(user.firstName, user.lastName)}
              </div>
            )}
          </div>

          {/* Name & Status */}
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {user.firstName} {user.lastName}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              @{user.username}
            </p>
            <div className="mt-2 flex items-center justify-center space-x-2">
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  user.status === 'online'
                    ? 'bg-green-500'
                    : user.status === 'away'
                    ? 'bg-yellow-500'
                    : 'bg-gray-400'
                }`}
              />
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {user.status === 'online'
                  ? 'В сети'
                  : user.status === 'away'
                  ? 'Отошел'
                  : `был ${user.lastSeen ? new Date(user.lastSeen).toLocaleString('ru-RU') : 'давно'}`}
              </span>
            </div>
          </div>

          {/* Bio */}
          {user.bio && (
            <div>
              <p className="text-sm text-gray-700 dark:text-gray-300 italic">
                "{user.bio}"
              </p>
            </div>
          )}

          {/* Contact Info */}
          <div className="space-y-3 py-4 border-y border-gray-200 dark:border-slate-700">
            {user.phone && (
              <div className="flex items-center space-x-3">
                <span className="text-lg">📱</span>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Номер телефона
                  </p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {user.phone}
                  </p>
                </div>
              </div>
            )}

            {user.website && (
              <div className="flex items-center space-x-3">
                <span className="text-lg">🌐</span>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Сайт
                  </p>
                  <p className="text-sm font-medium text-blue-500 hover:underline cursor-pointer">
                    {user.website}
                  </p>
                </div>
              </div>
            )}

            {/* Email */}
            <div className="flex items-center space-x-3">
              <span className="text-lg">✉️</span>
              <div className="flex-1">
                <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {user.email}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <div className="flex gap-3">
              <button
                onClick={() => onCall?.('voice')}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition"
              >
                <span>☎️</span>
                Звонок
              </button>
              <button
                onClick={() => onCall?.('video')}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition"
              >
                <span>📹</span>
                Видео
              </button>
            </div>

            {/* Share & More Options */}
            <div className="flex gap-3">
              <button className="flex-1 bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition">
                <span>📤</span>
                Поделиться
              </button>
              <button className="flex-1 bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition">
                <span>⋮</span>
              </button>
            </div>

            {/* Block Button */}
            <button
              onClick={onBlock}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-lg transition"
            >
              Заблокировать пользователя
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 py-4 border-t border-gray-200 dark:border-slate-700">
            <div className="text-center">
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                197
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Фото</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                15
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Видео</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                1334
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Голос</p>
            </div>
          </div>

          {/* Media Gallery Preview */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              Недавние фото
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="aspect-square bg-gradient-to-br from-gray-200 to-gray-300 dark:from-slate-700 dark:to-slate-800 rounded-lg cursor-pointer hover:opacity-75 transition"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProfilePanel;
