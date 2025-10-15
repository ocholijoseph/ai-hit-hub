# Comprehensive Like System Documentation

A robust, production-ready like system for music applications with optimistic updates, analytics tracking, and comprehensive error handling.

## 🎯 Overview

This like system provides a complete solution for managing user likes on songs with the following key features:

- **Optimistic Updates**: Instant visual feedback with automatic rollback on errors
- **Offline Support**: LocalStorage persistence with sync capabilities
- **Analytics Integration**: Comprehensive tracking of user interactions
- **Accessibility**: Full keyboard navigation and screen reader support
- **Performance**: Efficient state management and API request handling
- **Error Handling**: Graceful degradation with user-friendly error messages

## 🏗️ Architecture

### Backend (Node.js/Express)

#### Database Schema
```prisma
model Like {
  id        String   @id @default(uuid())
  userId    String
  songId    String
  createdAt DateTime @default(now())

  // Relations
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  song Song @relation(fields: [songId], references: [id], onDelete: Cascade)

  @@unique([userId, songId]) // Prevent duplicate likes
  @@map("likes")
}
```

#### API Endpoints
- `POST /api/like` - Toggle like status
- `GET /api/like/status` - Get like status
- `GET /api/like/user/:userId` - Get user's liked songs
- `GET /api/like/stats/:songId` - Get song statistics
- `DELETE /api/like/user/:userId/bulk` - Bulk unlike (admin)

### Frontend (React/Next.js)

#### Core Components
- **LikeButton**: Interactive button with animations
- **useLocalStorage**: Custom hook for persistence
- **useLikeAnalytics**: Custom hook for analytics tracking

## 🚀 Quick Start

### Installation

```bash
# Install dependencies
npm install framer-motion react-hot-toast

# Install TypeScript types
npm install --save-dev @types/lodash
```

### Basic Usage

```tsx
import LikeButton from '@/components/LikeButton';

function SongCard({ song }) {
  return (
    <LikeButton
      songId={song.id}
      initialLikeCount={song.likes}
      isInitiallyLiked={song.isLiked}
      userId={user.id}
      onLikeChange={(liked, count) => {
        console.log('Like changed:', liked, count);
      }}
      onError={(error) => {
        console.error('Like error:', error);
      }}
    />
  );
}
```

## 📋 API Reference

### LikeButton Component

#### Props
```typescript
interface LikeButtonProps {
  songId: string;                    // Required: Song identifier
  initialLikeCount?: number;         // Optional: Initial like count (default: 0)
  isInitiallyLiked?: boolean;        // Optional: Initial liked state (default: false)
  userId?: string;                   // Optional: User identifier
  className?: string;                // Optional: CSS classes
  size?: 'sm' | 'md' | 'lg';         // Optional: Button size (default: 'md')
  showCount?: boolean;               // Optional: Show like count (default: true)
  variant?: 'default' | 'minimal' | 'prominent'; // Optional: Visual variant
  disabled?: boolean;                // Optional: Disable button (default: false)
  onLikeChange?: (liked: boolean, likeCount: number) => void; // Optional: Change callback
  onError?: (error: Error) => void;   // Optional: Error callback
}
```

#### Examples

```tsx
// Default usage
<LikeButton songId="song-123" />

// With custom styling and callbacks
<LikeButton
  songId="song-123"
  initialLikeCount={42}
  userId="user-456"
  size="lg"
  variant="prominent"
  onLikeChange={(liked, count) => {
    // Update parent state
    updateSongLikes(songId, count);
  }}
  onError={(error) => {
    // Handle errors
    showNotification(error.message);
  }}
/>
```

### useLocalStorage Hook

#### Type Signature
```typescript
function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options?: UseLocalStorageOptions<T>
): [T, (value: T | ((prev: T) => T)) => void, () => void];
```

#### Usage
```typescript
const [likedSongs, setLikedSongs] = useLocalStorage<Set<string>>(
  'user_liked_songs',
  new Set()
);
```

### useLikeAnalytics Hook

#### Methods
```typescript
const {
  trackLike,
  trackUnlike,
  trackError,
  trackPreview,
  trackPurchase,
  getUserAnalytics,
  getSongAnalytics,
  flushEvents,
  sessionId,
} = useLikeAnalytics();
```

## 🎨 Customization

### Button Variants

#### Default
```tsx
<LikeButton variant="default" />
```
- Gray background when not liked
- Red background when liked
- Shows like count

#### Minimal
```tsx
<LikeButton variant="minimal" />
```
- Transparent background
- Heart icon only
- No count display

#### Prominent
```tsx
<LikeButton variant="prominent" />
```
- Gradient background
- Larger visual impact
- Enhanced animations

### Button Sizes

- **Small**: Compact size for tight spaces
- **Medium**: Default size for most use cases
- **Large**: Prominent size for featured content

## 🔧 Advanced Configuration

### Custom Error Handling

```tsx
<LikeButton
  songId="song-123"
  onError={(error) => {
    // Custom error handling
    analytics.trackError('like_button_error', error.message);
    showCustomErrorToast(error.message);
  }}
/>
```

### Custom Analytics

```typescript
import { useLikeAnalytics } from '@/hooks/useLikeAnalytics';

function CustomLikeButton() {
  const { trackLike, trackUnlike } = useLikeAnalytics();

  const handleLike = async () => {
    // Custom tracking logic
    await customAnalytics.track('song_like', {
      songId,
      userId,
      timestamp: Date.now(),
      source: 'song_card',
    });
  };
}
```

### Performance Optimization

```tsx
// Debounce like actions for rapid clicks
import { useCallback } from 'react';

const handleLike = useCallback(
  debounce(async () => {
    await toggleLike();
  }, 300),
  [songId]
);
```

## 🧪 Testing

### Unit Tests

```bash
# Run component tests
npm test LikeButton.test.tsx

# Run hook tests
npm test useLocalStorage.test.tsx

# Run API tests
npm test likeService.test.ts
```

### Test Coverage

- ✅ Component rendering and props
- ✅ User interactions (click, keyboard)
- ✅ State management and updates
- ✅ Error handling and edge cases
- ✅ Accessibility compliance
- ✅ Performance scenarios

### Testing Examples

```typescript
// Test component rendering
test('renders like button with correct initial state', () => {
  render(<LikeButton songId="test-song" initialLikeCount={5} />);
  expect(screen.getByRole('button')).toBeInTheDocument();
  expect(screen.getByText('5')).toBeInTheDocument();
});

// Test user interaction
test('toggles like when clicked', async () => {
  const onLikeChange = jest.fn();
  render(<LikeButton songId="test-song" onLikeChange={onLikeChange} />);

  await userEvent.click(screen.getByRole('button'));

  expect(onLikeChange).toHaveBeenCalledWith(true, 1);
});

// Test error handling
test('handles API errors gracefully', async () => {
  fetch.mockRejectedValueOnce(new Error('Network error'));

  render(<LikeButton songId="test-song" />);

  await userEvent.click(screen.getByRole('button'));

  expect(screen.getByText('Network error')).toBeInTheDocument();
});
```

## 🔒 Security Considerations

### API Security
- **Input Validation**: Zod schemas for request validation
- **Rate Limiting**: Prevent abuse with rate limits
- **CSRF Protection**: Built-in Express middleware
- **SQL Injection Prevention**: Prisma ORM parameterized queries

### Client Security
- **XSS Protection**: React's built-in sanitization
- **Input Validation**: Client-side validation before API calls
- **Secure Storage**: localStorage with data validation

## 📊 Analytics & Monitoring

### Built-in Events
- **Like Events**: Track when users like songs
- **Unlike Events**: Track when users unlike songs
- **Error Events**: Track failures and errors
- **Performance Metrics**: Monitor response times and success rates

### Custom Analytics
```typescript
// Custom event tracking
const analytics = useLikeAnalytics();

analytics.trackLike(songId, userId, {
  source: 'search_results',
  position: 3,
  device_type: 'mobile',
});
```

### Real-time Monitoring
```typescript
// Real-time analytics
const { isConnected, realtimeData } = useRealtimeAnalytics();

if (isConnected) {
  console.log('Live data:', realtimeData);
}
```

## 🚀 Performance Optimization

### Optimistic Updates
- Instant visual feedback
- Automatic rollback on errors
- Smooth animations and transitions

### Request Optimization
- Request deduplication
- Automatic retry logic
- Connection pooling

### Memory Management
- Efficient state management
- Component cleanup on unmount
- localStorage quota management

## 🌐 Browser Compatibility

### Supported Browsers
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile Safari/iOS 14+
- ✅ Chrome Mobile 90+

### Progressive Enhancement
- Works without JavaScript (basic functionality)
- Enhanced experience with modern browsers
- Graceful degradation for older browsers

## 🔧 Troubleshooting

### Common Issues

#### Like button not working
```typescript
// Check if songId is provided
if (!songId) {
  console.error('songId is required');
}

// Check API connectivity
fetch('/api/like', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ songId, userId }),
})
.then(response => {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
});
```

#### localStorage errors
```typescript
// Check localStorage availability
if (typeof window !== 'undefined' && window.localStorage) {
  // Safe to use localStorage
} else {
  // Fallback to memory state
}
```

#### Animation performance issues
```typescript
// Use reduced motion for better performance
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (prefersReducedMotion.matches) {
  // Disable animations
}
```

## 📚 Best Practices

### Component Design
- Keep components small and focused
- Use TypeScript for type safety
- Implement proper error boundaries
- Follow React hooks best practices

### State Management
- Use optimistic updates for better UX
- Implement proper error handling
- Persist important state locally
- Clean up side effects on unmount

### API Design
- Validate all inputs
- Use consistent error responses
- Implement proper HTTP status codes
- Rate limit API endpoints

### Testing
- Test all user interactions
- Mock external dependencies
- Test error scenarios
- Maintain high test coverage

## 🚀 Future Enhancements

### Planned Features
- **WebSocket Integration**: Real-time updates
- **Batch Operations**: Like multiple songs at once
- **Social Features**: Friend likes and recommendations
- **Gamification**: Like streaks and achievements
- **Advanced Analytics**: Machine learning insights

### Technical Improvements
- **Service Workers**: Offline support
- **Web Workers**: Background processing
- **GraphQL Integration**: More efficient data fetching
- **Microservices**: Scalable architecture

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

For questions and support:
- Create an issue on GitHub
- Check the documentation
- Review existing issues for similar problems