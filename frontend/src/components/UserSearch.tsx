import { useState } from 'react';
import { User } from '../types';
import { API_CONFIG, getFullUrl } from '../config/api';
import { useFetch } from '../hooks/useFetch';
import { useAuthStore } from '../store/authStore';

interface UserSearchProps {
  onUserSelect?: (user: User) => void;
}

export const UserSearch: React.FC<UserSearchProps> = ({ onUserSelect }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const { request } = useFetch();
  const { accessToken } = useAuthStore();

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    if (!query.trim() || !accessToken) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await request(
        getFullUrl(`${API_CONFIG.ENDPOINTS.USERS}/search?q=${encodeURIComponent(query)}`),
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          retries: 1
        }
      );
      setSearchResults(Array.isArray(results) ? results : []);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="relative">
      <input
        type="text"
        placeholder="Поиск пользователей..."
        value={searchQuery}
        onChange={(e) => handleSearch(e.target.value)}
        className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
      />

      {/* Search Results Dropdown */}
      {searchQuery && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-lg z-10 max-h-64 overflow-y-auto">
          {isSearching ? (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              Поиск...
            </div>
          ) : searchResults.length === 0 ? (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              Пользователей не найдено
            </div>
          ) : (
            searchResults.map((user) => (
              <button
                key={user.id}
                onClick={() => {
                  onUserSelect?.(user);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-slate-700 border-b border-gray-200 dark:border-slate-700 last:border-b-0 transition flex items-center gap-3"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.username}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-400 flex items-center justify-center text-white font-bold">
                    {user.firstName?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    @{user.username}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
