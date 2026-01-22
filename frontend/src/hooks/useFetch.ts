import { useState, useCallback, useRef } from 'react';

interface FetchOptions extends RequestInit {
  timeout?: number;
  retries?: number;
}

export const useFetch = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchWithRetry = useCallback(
    async (
      url: string,
      options: FetchOptions = {},
      retryCount = 0
    ): Promise<Response> => {
      const { timeout = 10000, retries = 3, ...fetchOptions } = options;

      // Create new abort controller for this request
      abortControllerRef.current = new AbortController();
      const timeoutId = setTimeout(() => abortControllerRef.current?.abort(), timeout);

      try {
        const response = await fetch(url, {
          ...fetchOptions,
          signal: abortControllerRef.current.signal
        });

        clearTimeout(timeoutId);
        return response;
      } catch (err: any) {
        clearTimeout(timeoutId);

        // Retry on network error or timeout
        if (retryCount < retries && (err.name === 'AbortError' || !navigator.onLine)) {
          const backoffDelay = Math.min(1000 * Math.pow(2, retryCount), 10000);
          await new Promise(resolve => setTimeout(resolve, backoffDelay));
          return fetchWithRetry(url, options, retryCount + 1);
        }

        throw err;
      }
    },
    []
  );

  const request = useCallback(
    async <T,>(url: string, options: FetchOptions = {}): Promise<T> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetchWithRetry(url, options);

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || `HTTP ${response.status}`);
        }

        return await response.json();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchWithRetry]
  );

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  return { request, isLoading, error, cancel };
};
