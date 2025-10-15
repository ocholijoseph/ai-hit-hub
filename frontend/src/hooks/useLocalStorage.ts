import { useState, useEffect, useCallback } from 'react';

// Types
export type LocalStorageValue<T> = T;
export type LocalStorageSetter<T> = React.Dispatch<React.SetStateAction<T>>;

// Options for localStorage hook
interface UseLocalStorageOptions<T> {
  serializer?: {
    stringify: (value: T) => string;
    parse: (value: string) => T;
  };
  onError?: (error: Error) => void;
}

// Default JSON serializer
const defaultSerializer = {
  stringify: JSON.stringify,
  parse: JSON.parse,
};

/**
 * Custom hook for using localStorage with React state
 * @param key - The localStorage key
 * @param initialValue - The initial value if no value exists in localStorage
 * @param options - Configuration options
 * @returns [value, setValue, removeValue] - Tuple with current value, setter function, and remove function
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options?: UseLocalStorageOptions<T>
): [T, LocalStorageSetter<T>, () => void] {
  const serializer = options?.serializer || defaultSerializer;
  const onError = options?.onError;

  // State to store our value
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      // Get from local storage by key
      if (typeof window === 'undefined') {
        return initialValue;
      }

      const item = window.localStorage.getItem(key);
      if (item === null) {
        return initialValue;
      }

      // Parse stored json or return initialValue
      return serializer.parse(item);
    } catch (error) {
      // If error also return initialValue
      console.error(`Error reading localStorage key "${key}":`, error);
      onError?.(error instanceof Error ? error : new Error(String(error)));
      return initialValue;
    }
  });

  // Return a wrapped version of useState's setter function that persists the new value to localStorage
  const setValue: LocalStorageSetter<T> = useCallback(
    (value) => {
      try {
        // Allow value to be a function so we have same API as useState
        const valueToStore = value instanceof Function ? value(storedValue) : value;

        // Save state
        setStoredValue(valueToStore as T);

        // Save to local storage
        if (typeof window !== 'undefined') {
          if (valueToStore === null || valueToStore === undefined) {
            window.localStorage.removeItem(key);
          } else {
            window.localStorage.setItem(key, serializer.stringify(valueToStore));
          }
        }
      } catch (error) {
        console.error(`Error setting localStorage key "${key}":`, error);
        onError?.(error instanceof Error ? error : new Error(String(error)));
      }
    },
    [key, storedValue, serializer, onError]
  );

  // Function to remove the item from localStorage
  const removeValue = useCallback(() => {
    try {
      setStoredValue(initialValue);
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
      onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }, [key, initialValue, onError]);

  // Listen for changes to localStorage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue !== null) {
        try {
          setStoredValue(serializer.parse(e.newValue));
        } catch (error) {
          console.error(`Error parsing localStorage change for key "${key}":`, error);
          onError?.(error instanceof Error ? error : new Error(String(error)));
        }
      }
    };

    // Add event listener
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageChange);
      return () => {
        window.removeEventListener('storage', handleStorageChange);
      };
    }
  }, [key, serializer, onError]);

  return [storedValue, setValue, removeValue];
}

/**
 * Hook for localStorage with automatic cleanup of expired items
 * @param key - The localStorage key
 * @param initialValue - The initial value
 * @param ttl - Time to live in milliseconds (optional)
 * @param options - Configuration options
 */
export function useLocalStorageWithTTL<T>(
  key: string,
  initialValue: T,
  ttl?: number,
  options?: UseLocalStorageOptions<T>
): [T, LocalStorageSetter<T>, () => void] {
  // Create a wrapper key that includes TTL information
  const ttlKey = `${key}_ttl`;

  // Custom serializer that handles TTL
  const ttlSerializer = {
    stringify: (value: T) => {
      const data = {
        value,
        timestamp: Date.now(),
        ttl: ttl || null,
      };
      return JSON.stringify(data);
    },
    parse: (value: string) => {
      const data = JSON.parse(value);

      // Check if the item has expired
      if (data.ttl && Date.now() - data.timestamp > data.ttl) {
        // Item has expired, remove it and return initial value
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(key);
          window.localStorage.removeItem(ttlKey);
        }
        return initialValue;
      }

      return data.value;
    },
  };

  return useLocalStorage(key, initialValue, {
    ...options,
    serializer: options?.serializer || ttlSerializer,
  });
}

/**
 * Hook for managing localStorage quota and cleanup
 */
export function useLocalStorageQuota() {
  const [quotaUsed, setQuotaUsed] = useState(0);
  const [quotaTotal, setQuotaTotal] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    const calculateQuota = () => {
      try {
        let total = 0;
        for (let key in window.localStorage) {
          if (window.localStorage.hasOwnProperty(key)) {
            total += window.localStorage[key].length + key.length;
          }
        }

        // Estimate total quota (usually 5-10MB for most browsers)
        const estimatedTotal = 5 * 1024 * 1024; // 5MB

        setQuotaUsed(total);
        setQuotaTotal(estimatedTotal);
      } catch (error) {
        console.error('Error calculating localStorage quota:', error);
      }
    };

    calculateQuota();

    // Listen for storage changes
    const handleStorageChange = () => {
      calculateQuota();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const clearExpiredItems = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const keysToRemove: string[] = [];

      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.endsWith('_ttl')) {
          const baseKey = key.replace('_ttl', '');
          try {
            const item = window.localStorage.getItem(baseKey);
            if (item) {
              const data = JSON.parse(item);
              if (data.ttl && Date.now() - data.timestamp > data.ttl) {
                keysToRemove.push(baseKey, key);
              }
            }
          } catch (error) {
            // Invalid data, remove it
            keysToRemove.push(baseKey, key);
          }
        }
      }

      keysToRemove.forEach(key => {
        window.localStorage.removeItem(key);
      });

      return keysToRemove.length / 2; // Return number of items cleaned (pairs)
    } catch (error) {
      console.error('Error clearing expired localStorage items:', error);
      return 0;
    }
  }, []);

  const getUsagePercentage = useCallback(() => {
    if (quotaTotal === 0) return 0;
    return (quotaUsed / quotaTotal) * 100;
  }, [quotaUsed, quotaTotal]);

  return {
    quotaUsed,
    quotaTotal,
    usagePercentage: getUsagePercentage(),
    isNearLimit: getUsagePercentage() > 80,
    clearExpiredItems,
  };
}

/**
 * Hook for localStorage with validation and type safety
 */
export function useValidatedLocalStorage<T>(
  key: string,
  initialValue: T,
  validator: (value: unknown) => value is T,
  options?: UseLocalStorageOptions<T>
): [T, LocalStorageSetter<T>, () => void] {
  const [value, setValue, removeValue] = useLocalStorage(key, initialValue, options);

  const setValidatedValue: LocalStorageSetter<T> = useCallback(
    (newValue) => {
      const valueToStore = newValue instanceof Function ? newValue(value) : newValue;

      // Validate the value before storing
      if (!validator(valueToStore)) {
        throw new Error(`Invalid value for localStorage key "${key}"`);
      }

      setValue(valueToStore);
    },
    [key, value, setValue, validator]
  );

  return [value, setValidatedValue, removeValue];
}