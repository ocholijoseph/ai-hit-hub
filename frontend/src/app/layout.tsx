import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { CartProvider } from '@/contexts/CartContext';
import { ToastProvider } from '@/contexts/ToastContext';
import Header from '@/components/Header';
import CartSidebar from '@/components/CartSidebar';
import ToastWrapper from '@/components/ToastWrapper';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'AI HitHub - AI-Generated Song Marketplace',
    template: '%s | AI HitHub',
  },
  description: 'Discover and purchase exclusive AI-generated songs. Browse our catalog of high-quality AI music, preview 30-second clips, and download full songs, stems, and lyrics.',
  keywords: [
    'AI music',
    'AI-generated songs',
    'music marketplace',
    'exclusive songs',
    'AI audio',
    'music licensing',
    'digital music',
    'song catalog',
  ],
  authors: [{ name: 'AI HitHub' }],
  creator: 'AI HitHub',
  publisher: 'AI HitHub',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://ai-hithub.com',
    title: 'AI HitHub - AI-Generated Song Marketplace',
    description: 'Discover and purchase exclusive AI-generated songs. Browse our catalog of high-quality AI music.',
    siteName: 'AI HitHub',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'AI HitHub - AI-Generated Song Marketplace',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI HitHub - AI-Generated Song Marketplace',
    description: 'Discover and purchase exclusive AI-generated songs. Browse our catalog of high-quality AI music.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { rel: 'mask-icon', url: '/safari-pinned-tab.svg', color: '#3b82f6' },
    ],
  },
  manifest: '/site.webmanifest',
  other: {
    'msapplication-TileColor': '#3b82f6',
    'theme-color': '#3b82f6',
  },
  category: 'music',
  classification: 'Music Platform',
  referrer: 'origin-when-cross-origin',
};

function ToastProviderWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <CartProvider>
        {children}
      </CartProvider>
    </ToastProvider>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Preconnect to external domains for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* DNS prefetch for likely navigation */}
        <link rel="dns-prefetch" href="//api.ai-hithub.com" />

        {/* Viewport and mobile optimization */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />

        {/* Theme color for mobile browsers */}
        <meta name="theme-color" content="#3b82f6" />

        {/* Apple-specific meta tags */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="AI HitHub" />

        {/* Microsoft-specific meta tags */}
        <meta name="msapplication-TileColor" content="#3b82f6" />
        <meta name="msapplication-config" content="/browserconfig.xml" />

        {/* Security and privacy */}
        <meta name="format-detection" content="telephone=no" />
        <meta httpEquiv="Content-Type" content="text/html; charset=UTF-8" />

        {/* Performance hints */}
        <link rel="preload" href="/fonts/Inter-regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>

      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        {/* Skip to main content for accessibility */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-blue-600 text-white px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Skip to main content
        </a>

        {/* Main content wrapper */}
        <ToastProviderWrapper>
          <div id="root" className="relative min-h-screen">
            {/* Background gradient for visual appeal */}
            <div className="fixed inset-0 -z-10 bg-gradient-to-br from-blue-50 via-white to-purple-50 opacity-50" />

            {/* Header */}
            <Header />

            {/* Main content */}
            <main id="main-content" className="relative">
              {children}
            </main>

            {/* Cart Sidebar */}
            <CartSidebar />

            {/* Toast Notifications */}
            <ToastWrapper />
          </div>
        </ToastProviderWrapper>

        {/* Scripts for analytics or third-party integrations */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Initialize any global JavaScript here
              window.addEventListener('load', function() {
                // Any initialization code
                console.log('AI HitHub loaded successfully');
              });
            `,
          }}
        />

        {/* NoScript fallback for users with JavaScript disabled */}
        <noscript>
          <div className="fixed bottom-4 left-4 bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-2 rounded-md text-sm">
            JavaScript is required for the best experience on AI HitHub.
          </div>
        </noscript>
      </body>
    </html>
  );
}