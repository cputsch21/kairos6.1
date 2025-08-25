"use client";

import React from 'react';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

export default function GlobalShortcuts() {
  useKeyboardShortcuts();
  return null;
}
