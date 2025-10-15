'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';

// Types
export interface BuyButtonProps {
  songId: string;
  price: number;
  currency?: string;
  isSold?: boolean;
  userId?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'premium' | 'minimal';
  disabled?: boolean;
  showPrice?: boolean;
  onPurchaseStart?: () => void;
  onPurchaseComplete?: (purchaseData: any) => void;
  onError?: (error: Error) => void;
}

interface PurchaseState {
  status: 'initial' | 'checking' | 'available' | 'purchased' | 'sold' | 'loading' | 'success' | 'error';
  isLoading: boolean;
  isPurchased: boolean;
  errorMessage: string | null;
  checkoutUrl?: string;
}

interface UserPurchases {
  purchases: Array<{
    id: string;
    songId: string;
    status: string;
    createdAt: string;
    song: {
      id: string;
      title: string;
      artist: string;
      genre: string;
      price: number;
    };
  }>;
}

// API configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';
const CHECKOUT_ENDPOINT = `${API_BASE_URL}/api/purchases/checkout`;
const PURCHASE_CHECK_ENDPOINT = `${API_BASE_URL}/api/purchases/check`;
const USER_PURCHASES_ENDPOINT = `${API_BASE_URL}/api/purchases/user`;

// Animation variants
const buttonVariants = {
  initial: {
    scale: 1,
    rotate: 0,
  },
  hover: {
    scale: 1.05,
    rotate: 1,
  },
  tap: {
    scale: 0.95,
    rotate: -1,
  },
  loading: {
    scale: 1,
    rotate: 0,
  },
  success: {
    scale: 1,
    rotate: 0,
  },
};

const successAnimation = {
  initial: { opacity: 0, scale: 0.8 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3 }
  },
  exit: {
    opacity: 0,
    scale: 0.8,
    transition: { duration: 0.2 }
  }
};

const errorAnimation = {
  initial: { opacity: 0, x: 0 },
  animate: {
    opacity: 1,
    x: [0, -10, 10, 0],
    transition: { duration: 0.3 }
  },
  exit: {
    opacity: 0,
    x: 0,
    transition: { duration: 0.2 }
  }
};

const BuyButton: React.FC<BuyButtonProps> = ({
  songId,
  price,
  currency = 'USD',
  isSold = false,
  userId,
  className = '',
  size = 'md',
  variant = 'default',
  disabled = false,
  showPrice = true,
  onPurchaseStart,
  onPurchaseComplete,
  onError,
}) => {
  const router = useRouter();
  const abortControllerRef = useRef<AbortController | null>(null);

  // State management
  const [purchaseState, setPurchaseState] = useState<PurchaseState>({
    status: 'initial',
    isLoading: false,
    isPurchased: false,
    errorMessage: null,
  });

  // Size configurations
  const sizeConfig = {
    sm: {
      button: 'px-3 py-1.5 text-xs',
      icon: 'w-4 h-4',
      text: 'text-xs',
    },
    md: {
      button: 'px-4 py-2 text-sm',
      icon: 'w-5 h-5',
      text: 'text-sm',
    },
    lg: {
      button: 'px-6 py-3 text-base',
      icon: 'w-6 h-6',
      text: 'text-base',
    },
  };

  // Variant configurations
  const variantConfig = {
    default: {
      button: 'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-400 disabled:text-gray-600',
      border: 'border-2 border-blue-600',
      shadow: 'shadow-lg hover:shadow-xl',
    },
    premium: {
      button: 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700 disabled:from-gray-400 disabled:to-gray-500',
      border: 'border-2 border-purple-600',
      shadow: 'shadow-xl hover:shadow-2xl',
    },
    minimal: {
      button: 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400',
      border: 'border border-gray-300',
      shadow: 'shadow-sm hover:shadow-md',
    },
  };

  const currentSize = sizeConfig[size];
  const currentVariant = variantConfig[variant];

  // Check if user has already purchased this song
  const checkPurchaseStatus = useCallback(async () => {
    if (!userId) {
      setPurchaseState(prev => ({ ...prev, status: 'available' }));
      return;
    }

    try {
      setPurchaseState(prev => ({ ...prev, status: 'checking' }));

      const response = await fetch(`${PURCHASE_CHECK_ENDPOINT}?userId=${userId}&songId=${songId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        setPurchaseState(prev => ({
          ...prev,
          status: 'available',
          isPurchased: data.data.hasPurchased,
        }));
      } else {
        throw new Error(data.error || 'Failed to check purchase status');
      }
    } catch (error) {
      console.error('Error checking purchase status:', error);
      setPurchaseState(prev => ({
        ...prev,
        status: 'error',
        errorMessage: 'Failed to check purchase status',
      }));
    }
  }, [songId, userId]);

  // Create checkout session
  const createCheckoutSession = useCallback(async () => {
    if (!userId) {
      // Redirect to checkout page with songId for non-authenticated users
      const checkoutUrl = `/checkout?songId=${songId}`;
      router.push(checkoutUrl);
      return;
    }

    try {
      // Cancel any pending request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      setPurchaseState(prev => ({ ...prev, isLoading: true, errorMessage: null }));
      onPurchaseStart?.();

      const response = await fetch(CHECKOUT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          songId,
          userId,
          successUrl: `${window.location.origin}/purchase/success`,
          cancelUrl: `${window.location.origin}/purchase/canceled`,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && data.data.checkoutUrl) {
        setPurchaseState(prev => ({
          ...prev,
          isLoading: false,
          checkoutUrl: data.data.checkoutUrl,
        }));

        // Redirect to Stripe checkout
        window.location.href = data.data.checkoutUrl;
      } else {
        throw new Error(data.error || 'Failed to create checkout session');
      }
    } catch (error) {
      console.error('Error creating checkout session:', error);

      const errorMessage = error instanceof Error ? error.message : 'Failed to create checkout session';

      setPurchaseState(prev => ({
        ...prev,
        status: 'error',
        isLoading: false,
        errorMessage,
      }));

      onError?.(error instanceof Error ? error : new Error(errorMessage));

      // Show error toast
      toast.error(errorMessage, {
        duration: 4000,
        position: 'bottom-center',
      });
    } finally {
      abortControllerRef.current = null;
      setPurchaseState(prev => ({ ...prev, isLoading: false }));
    }
  }, [songId, userId, router, onPurchaseStart, onError]);

  // Handle button click
  const handleBuyClick = useCallback(() => {
    if (disabled || purchaseState.isLoading || isSold) {
      return;
    }

    createCheckoutSession();
  }, [disabled, isSold, purchaseState.isLoading, createCheckoutSession]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if ((event.key === 'Enter' || event.key === ' ') && !disabled && !isSold) {
      event.preventDefault();
      handleBuyClick();
    }
  }, [disabled, isSold, handleBuyClick]);

  // Check purchase status on mount and when dependencies change
  useEffect(() => {
    if (isSold) {
      setPurchaseState(prev => ({
        ...prev,
        status: 'sold',
        errorMessage: 'This song has been sold',
      }));
    } else {
      checkPurchaseStatus();
    }
  }, [isSold, checkPurchaseStatus]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Format price
  const formatPrice = useCallback((amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  }, [currency]);

  // Determine button text based on state
  const getButtonText = useCallback(() => {
    switch (purchaseState.status) {
      case 'checking':
        return 'Checking...';
      case 'sold':
        return 'Sold Out';
      case 'purchased':
        return 'Purchased';
      case 'loading':
        return 'Processing...';
      case 'success':
        return 'Success!';
      case 'error':
        return 'Try Again';
      default:
        return showPrice ? formatPrice(price) : 'Buy';
    }
  }, [purchaseState.status, showPrice, price, formatPrice]);

  // Determine if button should be disabled
  const isButtonDisabled = useCallback(() => {
    return (
      disabled ||
      purchaseState.isLoading ||
      isSold ||
      purchaseState.status === 'purchased'
    );
  }, [disabled, purchaseState.isLoading, isSold, purchaseState.status]);

  // Determine button style
  const getButtonStyle = useCallback(() => {
    let baseStyle = currentVariant.button;

    if (isButtonDisabled) {
      baseStyle = baseStyle.replace(/hover:\w+/, '');
      baseStyle += ' cursor-not-allowed';
    }

    if (purchaseState.status === 'error') {
      baseStyle = baseStyle.replace(/bg-\w+/, 'bg-red-600');
      baseStyle = baseStyle.replace(/text-\w+/, 'text-white');
    }

    return baseStyle;
  }, [currentVariant.button, isButtonDisabled, purchaseState.status]);

  // Render loading spinner
  const renderLoadingSpinner = () => (
    <motion.div
      className="absolute inset-0 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <svg
        className={`${currentSize.icon} animate-spin text-white`}
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        ></circle>
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
      </svg>
    </motion.div>
  );

  // Render success icon
  const renderSuccessIcon = () => (
    <motion.svg
      className={`${currentSize.icon} text-white`}
      fill="currentColor"
      viewBox="0 0 20 20"
      initial={{ scale: 0 }}
      animate={{ scale: [0, 1.2, 1] }}
      transition={{ duration: 0.3 }}
    >
      <path
        fillRule="evenodd"
        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l-4-4z"
        clipRule="evenodd"
      />
    </motion.svg>
  );

  // Render error icon
  const renderErrorIcon = () => (
    <motion.svg
      className={`${currentSize.icon} text-white`}
      fill="currentColor"
      viewBox="0 0 20 20"
      initial={{ rotate: 0 }}
      animate={{ rotate: [0, -10, 10, 0] }}
      transition={{ duration: 0.3 }}
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 11-2 0 1 1 0 012 0zM8.707 7.293a1 1 0 00-1.414-1.414L8.586 5.586a1 1 0 00-1.414 1.414l.293.293a1 1 0 101.414 1.414l-.293-.293a1 1 0 00-1.414 0z"
        clipRule="evenodd"
      />
    </motion.svg>
  );

  return (
    <div className={`relative ${className}`}>
      <AnimatePresence mode="wait">
        <motion.button
          className={`
            inline-flex items-center gap-2 font-medium rounded-full
            transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-offset-2
            focus:ring-blue-500 focus:ring-opacity-50
            disabled:opacity-50
            ${currentSize.button}
            ${getButtonStyle()}
            ${currentVariant.border}
            ${currentVariant.shadow}
          `}
          onClick={handleBuyClick}
          onKeyDown={handleKeyDown}
          disabled={isButtonDisabled}
          variants={buttonVariants}
          initial="initial"
          whileHover={isButtonDisabled ? {} : 'hover'}
          whileTap={isButtonDisabled ? {} : 'tap'}
          animate={purchaseState.isLoading ? 'loading' : purchaseState.status === 'success' ? 'success' : 'initial'}
          role="button"
          tabIndex={isButtonDisabled ? -1 : 0}
          aria-label={
            purchaseState.status === 'sold'
              ? 'This song is sold out'
              : purchaseState.status === 'purchased'
              ? 'You have purchased this song'
              : `Buy song for ${formatPrice(price)}`
          }
          aria-disabled={isButtonDisabled}
          aria-describedby={purchaseState.errorMessage ? 'buy-error' : undefined}
        >
          {/* Button Content */}
          <div className="flex items-center gap-2">
            {/* Icon */}
            {purchaseState.status === 'loading' && renderLoadingSpinner()}
            {purchaseState.status === 'success' && renderSuccessIcon()}
            {purchaseState.status === 'error' && renderErrorIcon()}

            {(purchaseState.status !== 'loading' &&
              purchaseState.status !== 'success' &&
              purchaseState.status !== 'error') && (
              <svg
                className={`${currentSize.icon}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 3h2l.586 2.586a2 2 0 012.828 0L12 9.172l3.586-3.586a2 2 0 012.828 0L21 3m-6 0a1 1 0 001 1h-6a1 1 0 01-1-1z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 11H8a2 2 0 00-2 2v4a2 2 0 002 2h8a2 2 0 002-2v-4a2 2 0 00-2-2z"
                />
              </svg>
            )}

            {/* Text */}
            <span className={`${currentSize.text} font-medium`}>
              {getButtonText()}
            </span>
          </div>
        </motion.button>
      </AnimatePresence>

      {/* Error Message */}
      <AnimatePresence>
        {purchaseState.errorMessage && (
          <motion.div
            className="absolute top-full left-0 mt-2 text-xs text-red-600 whitespace-nowrap bg-red-50 px-3 py-1 rounded-lg border border-red-200 shadow-lg z-10"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            role="alert"
            aria-live="polite"
          >
            {purchaseState.errorMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BuyButton;