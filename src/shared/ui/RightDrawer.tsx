"use client";

import React, { PropsWithChildren } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface RightDrawerProps {
  isOpen: boolean;
  width?: number; // px
  onClose?: () => void;
}

export const DrawerPushWidth = 340; // how much the editor is pushed when open

export default function RightDrawer({ isOpen, width = 360, onClose, children }: PropsWithChildren<RightDrawerProps>) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.aside
          role="dialog"
          aria-modal="true"
          initial={{ x: width, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: width, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          className="fixed top-0 right-0 h-full bg-white shadow-2xl border-l border-gray-200 z-50"
          style={{ width }}
        >
          <div className="h-full overflow-auto">
            {children}
          </div>
        </motion.aside>
      )}
      {/* Backdrop for small screens (click to close) */}
      {isOpen && onClose && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.0 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-40 cursor-default"
        />
      )}
    </AnimatePresence>
  );
}
