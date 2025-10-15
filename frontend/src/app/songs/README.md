# Songs Catalog Page

A comprehensive, server-side rendered catalog page for browsing AI-generated songs with advanced filtering, search, and pagination capabilities.

## Features

### 🎵 Core Functionality
- **Server-Side Rendering**: Next.js 14 App Router with proper SEO optimization
- **Responsive Grid Layout**: 1 column (mobile), 2 columns (tablet), 3 columns (desktop)
- **Advanced Filtering**: Search, genre, price range, and sorting options
- **Pagination**: Smart pagination with ellipsis and mobile-responsive design
- **Real-time Search**: Debounced search input for optimal performance

### 🎨 User Experience
- **Loading Skeletons**: Sophisticated shimmer animation during data fetching
- **Empty States**: User-friendly messages with clear call-to-action
- **Error Handling**: Comprehensive error boundaries with retry functionality
- **Interactive Elements**: Hover effects, smooth transitions, and micro-interactions
- **Accessibility**: Full keyboard navigation, ARIA labels, and semantic HTML

### 🔍 Search & Filter Features
- **Text Search**: Real-time search across song titles, descriptions, and genres
- **Genre Filtering**: Pre-defined genre selection with dynamic filtering
- **Price Range**: Min/max price inputs with currency formatting
- **Sorting Options**: Multiple sort options (newest, price, popularity, title)
- **Active Filter Display**: Visual tags showing currently applied filters

### 🚀 Performance & SEO
- **Optimized Metadata**: Dynamic page titles and descriptions based on filters
- **Structured Data**: JSON-LD for enhanced search engine visibility
- **Image Optimization**: Next.js Image component with lazy loading
- **Code Splitting**: Component-based architecture for optimal loading

## Architecture

### File Structure
```
songs/
├── page.tsx                    # Main server component
├── components/
│   ├── SearchAndFiltersClient.tsx
│   ├── PaginationClient.tsx
│   └── ErrorBoundary.tsx
├── __tests__/
│   └── SearchAndFiltersClient.test.tsx
└── README.md
```

### Component Hierarchy
```
SongsPage (Server Component)
├── ErrorBoundary
├── Suspense
│   └── CatalogContent (Server Component)
│       ├── Header
│       ├── SearchAndFiltersClient (Client Component)
│       ├── SongGrid
│       │   └── SongCard (from @/components)
│       └── PaginationClient (Client Component)
└── LoadingGrid (Fallback)
```

## Data Flow

1. **Server Component** fetches data from API with search parameters
2. **Client Components** handle user interactions and URL updates
3. **API Integration** with `/api/songs` endpoint
4. **URL Synchronization** maintains filter state in query params

## TypeScript Interfaces

### SearchParams
```typescript
interface SearchParams {
  search?: string;
  genre?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: 'title' | 'price' | 'createdAt' | 'likes' | 'reviews';
  sortOrder?: 'asc' | 'desc';
  page?: string;
  limit?: string;
}
```

### Song Response
```typescript
interface SongsResponse {
  success: boolean;
  data: Song[];
  pagination: PaginationInfo;
}
```

## Styling

### Tailwind CSS Classes
- **Grid Layout**: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`
- **Card Design**: `bg-white rounded-2xl shadow-lg hover:shadow-xl`
- **Responsive Padding**: `p-4` (mobile), `sm:px-6 lg:px-8` (desktop)
- **Animations**: `animate-shimmer`, `transition-all duration-300`

### Custom Animations
- **Shimmer Effect**: Loading skeleton with gradient animation
- **Hover States**: Scale and shadow transitions
- **Page Transitions**: Fade and slide animations

## API Integration

### Endpoint: `/api/songs`
- **Method**: GET
- **Query Parameters**: All search params are passed to API
- **Response Format**: Standardized API response with pagination

### Error Handling
- Network errors with retry functionality
- API error responses with user-friendly messages
- Component-level error boundaries

## Testing

### Unit Tests
- Search and filter component testing
- User interaction simulation
- URL parameter handling
- Mock API responses

### Test Coverage
- Component rendering
- User interactions
- State management
- Error scenarios

## Performance Considerations

### Optimization Techniques
- **Debounced Search**: 500ms delay to prevent excessive API calls
- **Image Lazy Loading**: Next.js Image component optimization
- **Code Splitting**: Client components only where necessary
- **Caching Strategy**: Appropriate cache headers for API calls

### Bundle Size
- Tree-shaking for unused imports
- Dynamic imports for large dependencies
- Optimized package dependencies

## Accessibility

### ARIA Labels
- All interactive elements properly labeled
- Screen reader support for navigation
- Focus management for keyboard users

### Keyboard Navigation
- Tab order follows logical sequence
- Enter/Space key support for buttons
- Escape key handling for modals

### Semantic HTML
- Proper heading hierarchy
- Landmark elements for navigation
- Form labels and descriptions

## SEO Optimization

### Meta Tags
- Dynamic titles based on search filters
- Descriptive meta descriptions
- Open Graph and Twitter Card support

### Structured Data
- JSON-LD markup for collection pages
- Schema.org structured data
- Enhanced search result appearance

### Performance Metrics
- Core Web Vitals optimization
- Mobile-first responsive design
- Fast page load times

## Browser Support

### Modern Browsers
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Android Chrome)

### Progressive Enhancement
- Graceful degradation for older browsers
- Essential functionality without JavaScript
- Enhanced experience with modern features

## Development

### Local Development
```bash
npm run dev
```

### Environment Variables
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SITE_URL=http://localhost:5000
```

### Building
```bash
npm run build
npm run start
```

## Deployment

### Environment Setup
- Production API URL configuration
- Environment-specific optimizations
- CDN configuration for static assets

### Performance Monitoring
- Page load time tracking
- User interaction analytics
- Error reporting and monitoring

## Future Enhancements

### Planned Features
- Infinite scroll implementation
- Advanced filter options
- Personalized recommendations
- Social sharing functionality
- Wishlist/favorites system

### Technical Improvements
- GraphQL integration
- Advanced caching strategies
- Real-time updates
- Progressive Web App features