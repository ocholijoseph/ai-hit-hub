import { useCallback } from 'react';

// Types
export interface AnalyticsEvent {
  event: string;
  songId: string;
  userId?: string;
  timestamp: number;
  metadata?: Record<string, any>;
  sessionId: string;
  userAgent: string;
  referrer?: string;
}

export interface LikeAnalyticsData {
  totalLikes: number;
  totalUnlikes: number;
  averageTimeBetweenLikes: number;
  mostLikedGenre?: string;
  peakActivityHour: number;
}

// Configuration
const ANALYTICS_ENDPOINT = '/api/analytics/like-events';
const BATCH_SIZE = 10;
const FLUSH_INTERVAL = 30000; // 30 seconds

// Session management
let sessionId: string;
let eventQueue: AnalyticsEvent[] = [];
let flushTimer: NodeJS.Timeout | null = null;

/**
 * Initialize or get session ID
 */
function getSessionId(): string {
  if (!sessionId) {
    // Try to get from sessionStorage first
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('analytics_session_id');
      if (stored) {
        sessionId = stored;
      } else {
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('analytics_session_id', sessionId);
      }
    } else {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
  }
  return sessionId;
}

/**
 * Get user agent and referrer information
 */
function getBrowserInfo() {
  if (typeof window === 'undefined') {
    return { userAgent: '', referrer: '' };
  }

  return {
    userAgent: navigator.userAgent,
    referrer: document.referrer || undefined,
  };
}

/**
 * Send analytics events to the server
 */
async function sendEvents(events: AnalyticsEvent[]): Promise<void> {
  try {
    const response = await fetch(ANALYTICS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ events }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Failed to send analytics events:', error);
    // Store failed events locally for retry
    storeFailedEvents(events);
  }
}

/**
 * Store failed events locally for retry
 */
function storeFailedEvents(events: AnalyticsEvent[]): void {
  try {
    if (typeof window === 'undefined') return;

    const failedEvents = JSON.parse(localStorage.getItem('failed_analytics_events') || '[]');
    failedEvents.push(...events);

    // Keep only last 50 failed events
    if (failedEvents.length > 50) {
      failedEvents.splice(0, failedEvents.length - 50);
    }

    localStorage.setItem('failed_analytics_events', JSON.stringify(failedEvents));
  } catch (error) {
    console.error('Failed to store failed analytics events:', error);
  }
}

/**
 * Retry failed events
 */
async function retryFailedEvents(): Promise<void> {
  try {
    if (typeof window === 'undefined') return;

    const failedEvents = JSON.parse(localStorage.getItem('failed_analytics_events') || '[]');
    if (failedEvents.length === 0) return;

    await sendEvents(failedEvents);
    localStorage.removeItem('failed_analytics_events');
  } catch (error) {
    console.error('Failed to retry analytics events:', error);
  }
}

/**
 * Flush event queue to server
 */
function flushEventQueue(): void {
  if (eventQueue.length === 0) return;

  const eventsToSend = [...eventQueue];
  eventQueue = [];

  sendEvents(eventsToSend);
}

/**
 * Schedule next flush
 */
function scheduleFlush(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
  }

  flushTimer = setTimeout(flushEventQueue, FLUSH_INTERVAL);
}

/**
 * Add event to queue
 */
function addToQueue(event: AnalyticsEvent): void {
  eventQueue.push(event);

  // Flush immediately if batch size reached
  if (eventQueue.length >= BATCH_SIZE) {
    flushEventQueue();
  } else {
    scheduleFlush();
  }
}

/**
 * Custom hook for tracking like analytics
 */
export function useLikeAnalytics() {
  // Track a like event
  const trackLike = useCallback((songId: string, userId?: string, metadata?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: 'like',
      songId,
      userId,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        action: 'like',
      },
      sessionId: getSessionId(),
      ...getBrowserInfo(),
    };

    addToQueue(event);

    // Also send to console for development
    if (process.env.NODE_ENV === 'development') {
      console.log('Analytics: Like event', event);
    }
  }, []);

  // Track an unlike event
  const trackUnlike = useCallback((songId: string, userId?: string, metadata?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: 'unlike',
      songId,
      userId,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        action: 'unlike',
      },
      sessionId: getSessionId(),
      ...getBrowserInfo(),
    };

    addToQueue(event);

    // Also send to console for development
    if (process.env.NODE_ENV === 'development') {
      console.log('Analytics: Unlike event', event);
    }
  }, []);

  // Track an error event
  const trackError = useCallback((songId: string, errorMessage: string, metadata?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: 'error',
      songId,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        action: 'error',
        errorMessage,
      },
      sessionId: getSessionId(),
      ...getBrowserInfo(),
    };

    addToQueue(event);

    // Also send to console for development
    if (process.env.NODE_ENV === 'development') {
      console.log('Analytics: Error event', event);
    }
  }, []);

  // Track a preview event
  const trackPreview = useCallback((songId: string, userId?: string, metadata?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: 'preview',
      songId,
      userId,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        action: 'preview',
      },
      sessionId: getSessionId(),
      ...getBrowserInfo(),
    };

    addToQueue(event);
  }, []);

  // Track a purchase event
  const trackPurchase = useCallback((songId: string, userId?: string, amount?: number, metadata?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: 'purchase',
      songId,
      userId,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        action: 'purchase',
        amount,
      },
      sessionId: getSessionId(),
      ...getBrowserInfo(),
    };

    addToQueue(event);
  }, []);

  // Track a share event
  const trackShare = useCallback((songId: string, userId?: string, platform?: string, metadata?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: 'share',
      songId,
      userId,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        action: 'share',
        platform,
      },
      sessionId: getSessionId(),
      ...getBrowserInfo(),
    };

    addToQueue(event);
  }, []);

  // Get analytics data for a user
  const getUserAnalytics = useCallback(async (userId: string): Promise<LikeAnalyticsData | null> => {
    try {
      const response = await fetch(`/api/analytics/user/${userId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to get user analytics:', error);
      return null;
    }
  }, []);

  // Get analytics data for a song
  const getSongAnalytics = useCallback(async (songId: string): Promise<LikeAnalyticsData | null> => {
    try {
      const response = await fetch(`/api/analytics/song/${songId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to get song analytics:', error);
      return null;
    }
  }, []);

  // Force flush pending events
  const flushEvents = useCallback(() => {
    flushEventQueue();
  }, []);

  // Initialize analytics on mount
  React.useEffect(() => {
    // Retry failed events
    retryFailedEvents();

    // Flush events on page unload
    const handleUnload = () => {
      flushEventQueue();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', handleUnload);
      window.addEventListener('pagehide', handleUnload);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeunload', handleUnload);
        window.removeEventListener('pagehide', handleUnload);
      }

      // Flush events when component unmounts
      flushEventQueue();
    };
  }, [flushEvents]);

  return {
    trackLike,
    trackUnlike,
    trackError,
    trackPreview,
    trackPurchase,
    trackShare,
    getUserAnalytics,
    getSongAnalytics,
    flushEvents,
    sessionId: getSessionId(),
  };
}

/**
 * Hook for real-time analytics
 */
export function useRealtimeAnalytics() {
  const [isConnected, setIsConnected] = useState(false);
  const [realtimeData, setRealtimeData] = useState<any>(null);

  useEffect(() => {
    // In a real implementation, you would connect to WebSocket or SSE
    // For now, we'll just simulate with polling

    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch('/api/analytics/realtime');
        if (response.ok) {
          const data = await response.json();
          setRealtimeData(data);
          setIsConnected(true);
        }
      } catch (error) {
        console.error('Failed to fetch realtime analytics:', error);
        setIsConnected(false);
      }
    }, 5000); // Poll every 5 seconds

    return () => clearInterval(pollInterval);
  }, []);

  return {
    isConnected,
    realtimeData,
  };
}

// Import React for the real-time hook
import React, { useState, useEffect } from 'react';