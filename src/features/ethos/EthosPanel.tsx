"use client";

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useEthosStore } from '@/stores/useEthosStore';
import { useUIStore } from '@/stores/useUIStore';
import { getColorModeClasses } from '@/shared/types';
import { SyncIndicator } from '@/shared/ui/SyncIndicator';

export const EthosPanel: React.FC = () => {
  const [isClient, setIsClient] = useState(false);
  const [localContent, setLocalContent] = useState('');
  
  const {
    ethos,
    isLoading,
    error,
    syncStatus,
    hydrate,
    updateContent,
  } = useEthosStore();

  const { colorMode } = useUIStore();
  const colors = getColorModeClasses(colorMode);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Hydrate ethos from IndexedDB on mount
  useEffect(() => {
    if (isClient) {
      void hydrate();
    }
  }, [hydrate, isClient]);

  // Update local content when ethos changes
  useEffect(() => {
    if (ethos) {
      setLocalContent(ethos.content);
    }
  }, [ethos]);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setLocalContent(newContent);
    updateContent(newContent);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className={`text-sm ${colors.textSecondary} font-sans`}>Loading your ethos...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className={`text-sm ${colors.textSecondary} font-sans`}>{error}</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 pt-6 pb-3 border-b border-gray-200">
        <h2 className={`text-lg font-semibold ${colors.text} font-sans`}>Ethos</h2>
      </div>

      <div className="p-6 flex-1 overflow-auto">
        <label htmlFor="ethos-content" className={`block text-xs ${colors.text} mb-2`}>
          Your Personal Ethos
        </label>
        <textarea
          id="ethos-content"
          value={localContent}
          onChange={handleContentChange}
          placeholder="Write your personal ethos here..."
          className={`w-full h-[60vh] p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-primary-400 focus:border-transparent ${colors.text} ${colors.bg} font-sans text-sm leading-relaxed`}
          style={{ fontFamily: 'Raleway, sans-serif' }}
        />
      </div>

      <div className="px-6 pb-6">
        <p className={`text-xs ${colors.textSecondary} font-sans`}>
          Autosaves locally and syncs when online.
        </p>
      </div>

      <SyncIndicator status={syncStatus} />
    </div>
  );
};
