import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';
import { LoginForm } from './components/LoginForm';
import { ChatList } from './components/ChatList';
import { ChatWindow } from './components/ChatWindow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { API_CONFIG, getFullUrl } from './config/api';
import { useFetch } from './hooks/useFetch';

function App() {
  const { user, accessToken, logout } = useAuthStore();
  const { request } = useFetch();

  useEffect(() => {
    if (accessToken && !user) {
      const fetchUser = async () => {
        try {
          const userData = await request(
            getFullUrl(`${API_CONFIG.ENDPOINTS.USERS}/me`),
            {
              headers: { Authorization: `Bearer ${accessToken}` },
              retries: 2
            }
          );
          useAuthStore.setState({ user: userData as any });
        } catch (error) {
          console.error('Failed to fetch user:', error);
          logout();
        }
      };
      fetchUser();
    }
  }, [accessToken, user, request]);

  if (!user || !accessToken) {
    return <LoginForm />;
  }

  return (
    <ErrorBoundary>
      <div className="h-screen flex flex-col">
        {/* Top Bar */}
        <div className="bg-blue-600 text-white px-6 py-3 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Telegram Clone</h1>
          <button
            onClick={logout}
            className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded"
          >
            Выход
          </button>
        </div>

        {/* Main Chat Area */}
        <div className="flex flex-1 overflow-hidden">
          <ChatList />
          <ChatWindow />
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
