"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export const OfflinePill: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-4 left-4 z-50"
        >
          <div className="px-3 py-1 rounded-full bg-gray-800 text-white text-xs shadow-lg">
            Offline
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};


