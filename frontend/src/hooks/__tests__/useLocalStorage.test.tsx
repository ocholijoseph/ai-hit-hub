import { renderHook, act } from '@testing-library/react';
import { useLocalStorage, useLocalStorageWithTTL, useLocalStorageQuota } from '../useLocalStorage';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn((key) => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = value.toString();
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
    key: jest.fn((index) => {
      const keys = Object.keys(store);
      return keys[index] || null;
    }),
    get length() {
      return Object.keys(store).length;
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('useLocalStorage', () => {
  beforeEach(() => {
    localStorageMock.clear();
    jest.clearAllMocks();
  });

  it('returns initial value when localStorage is empty', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'initial-value'));

    expect(result.current[0]).toBe('initial-value');
  });

  it('retrieves stored value from localStorage', () => {
    localStorageMock.setItem('test-key', JSON.stringify('stored-value'));

    const { result } = renderHook(() => useLocalStorage('test-key', 'initial-value'));

    expect(result.current[0]).toBe('stored-value');
  });

  it('updates localStorage when value changes', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'initial-value'));

    act(() => {
      result.current[1]('new-value');
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith('test-key', JSON.stringify('new-value'));
    expect(result.current[0]).toBe('new-value');
  });

  it('accepts function updater', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 0));

    act(() => {
      result.current[1]((prev) => (prev as number) + 1);
    });

    expect(result.current[0]).toBe(1);
  });

  it('removes item when value is null', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'initial-value'));

    act(() => {
      result.current[1](null);
    });

    expect(localStorageMock.removeItem).toHaveBeenCalledWith('test-key');
  });

  it('handles JSON parse errors gracefully', () => {
    localStorageMock.setItem('test-key', 'invalid-json');

    const mockOnError = jest.fn();
    const { result } = renderHook(() =>
      useLocalStorage('test-key', 'initial-value', { onError: mockOnError })
    );

    expect(result.current[0]).toBe('initial-value');
    expect(mockOnError).toHaveBeenCalled();
  });

  it('uses custom serializer', () => {
    const customSerializer = {
      stringify: (value: number) => value.toString(),
      parse: (value: string) => parseInt(value, 10),
    };

    const { result } = renderHook(() =>
      useLocalStorage('test-key', 0, { serializer: customSerializer })
    );

    act(() => {
      result.current[1](42);
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith('test-key', '42');
  });

  it('removes value when removeValue is called', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'initial-value'));

    act(() => {
      result.current[2]();
    });

    expect(localStorageMock.removeItem).toHaveBeenCalledWith('test-key');
    expect(result.current[0]).toBe('initial-value');
  });

  it('handles storage events from other tabs', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'initial-value'));

    // Simulate storage event from another tab
    const storageEvent = new StorageEvent('storage', {
      key: 'test-key',
      newValue: JSON.stringify('updated-from-other-tab'),
    });

    act(() => {
      window.dispatchEvent(storageEvent);
    });

    expect(result.current[0]).toBe('updated-from-other-tab');
  });
});

describe('useLocalStorageWithTTL', () => {
  beforeEach(() => {
    localStorageMock.clear();
    jest.clearAllMocks();
  });

  it('stores value with timestamp and TTL', () => {
    const { result } = renderHook(() =>
      useLocalStorageWithTTL('test-key', 'initial-value', 60000) // 1 minute TTL
    );

    act(() => {
      result.current[1]('new-value');
    });

    const expectedData = JSON.stringify({
      value: 'new-value',
      timestamp: expect.any(Number),
      ttl: 60000,
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith('test-key', expectedData);
  });

  it('returns initial value for expired items', () => {
    const expiredData = JSON.stringify({
      value: 'expired-value',
      timestamp: Date.now() - 120000, // 2 minutes ago
      ttl: 60000, // 1 minute TTL
    });

    localStorageMock.setItem('test-key', expiredData);
    localStorageMock.setItem('test-key_ttl', JSON.stringify({})); // Mock TTL key

    const { result } = renderHook(() =>
      useLocalStorageWithTTL('test-key', 'initial-value', 60000)
    );

    expect(result.current[0]).toBe('initial-value');
  });

  it('works without TTL', () => {
    const { result } = renderHook(() =>
      useLocalStorageWithTTL('test-key', 'initial-value')
    );

    act(() => {
      result.current[1]('new-value');
    });

    const expectedData = JSON.stringify({
      value: 'new-value',
      timestamp: expect.any(Number),
      ttl: null,
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith('test-key', expectedData);
  });
});

describe('useLocalStorageQuota', () => {
  beforeEach(() => {
    localStorageMock.clear();
    jest.clearAllMocks();
  });

  it('calculates quota usage correctly', () => {
    // Mock some localStorage data
    localStorageMock.setItem('key1', 'value1');
    localStorageMock.setItem('key2', 'value2');

    // Mock localStorage.length and key method
    Object.defineProperty(localStorageMock, 'length', { value: 2 });
    localStorageMock.key.mockImplementation((index) => {
      return ['key1', 'key2'][index] || null;
    });

    const { result } = renderHook(() => useLocalStorageQuota());

    expect(result.current.quotaUsed).toBeGreaterThan(0);
    expect(result.current.quotaTotal).toBe(5 * 1024 * 1024); // 5MB
  });

  it('detects when quota is near limit', () => {
    // Mock high quota usage
    Object.defineProperty(localStorageMock, 'length', { value: 1 });
    localStorageMock.key.mockImplementation(() => 'key1');

    // Mock localStorage.getItem to return a large string
    localStorageMock.getItem.mockReturnValue('x'.repeat(4 * 1024 * 1024)); // 4MB

    const { result } = renderHook(() => useLocalStorageQuota());

    expect(result.current.isNearLimit).toBe(true);
    expect(result.current.usagePercentage).toBeGreaterThan(80);
  });

  it('clears expired items', () => {
    const expiredData1 = JSON.stringify({
      value: 'expired1',
      timestamp: Date.now() - 120000,
      ttl: 60000,
    });

    const expiredData2 = JSON.stringify({
      value: 'expired2',
      timestamp: Date.now() - 180000,
      ttl: 60000,
    });

    const validData = JSON.stringify({
      value: 'valid',
      timestamp: Date.now(),
      ttl: 60000,
    });

    localStorageMock.setItem('expired1', expiredData1);
    localStorageMock.setItem('expired1_ttl', '{}');
    localStorageMock.setItem('expired2', expiredData2);
    localStorageMock.setItem('expired2_ttl', '{}');
    localStorageMock.setItem('valid', validData);
    localStorageMock.setItem('valid_ttl', '{}');

    // Mock localStorage methods for cleanup
    let mockStore: Record<string, string> = {
      'expired1': expiredData1,
      'expired1_ttl': '{}',
      'expired2': expiredData2,
      'expired2_ttl': '{}',
      'valid': validData,
      'valid_ttl': '{}',
    };

    localStorageMock.getItem.mockImplementation((key) => mockStore[key] || null);
    localStorageMock.removeItem.mockImplementation((key) => {
      delete mockStore[key];
    });
    localStorageMock.key.mockImplementation((index) => {
      return Object.keys(mockStore)[index] || null;
    });
    Object.defineProperty(localStorageMock, 'length', {
      value: Object.keys(mockStore).length
    });

    const { result } = renderHook(() => useLocalStorageQuota());

    let clearedCount = 0;
    act(() => {
      clearedCount = result.current.clearExpiredItems();
    });

    expect(clearedCount).toBe(2); // Should clear 2 expired items
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('expired1');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('expired1_ttl');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('expired2');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('expired2_ttl');
  });
});