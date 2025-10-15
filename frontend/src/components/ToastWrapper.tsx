'use client';

import React from 'react';
import { useToast } from '@/contexts/ToastContext';
import { ToastContainer } from '@/components/Toast';

export default function ToastWrapper() {
  const { toasts, hideToast } = useToast();

  return <ToastContainer toasts={toasts} onClose={hideToast} />;
}