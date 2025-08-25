"use client";

/**
 * Note Editor Component
 * 
 * Main entry point for the note editor functionality.
 * Centered, distraction-free layout with tons of white space.
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotesStore } from '@/stores/useNotesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { getColorModeClasses } from '@/shared/types';
import { TipTapEditor } from './TipTapEditor';
import { DateDisplay } from './DateDisplay';
import { TagBar } from './TagBar';
import { CarouselDot } from './CarouselDot';
import RightDrawer, { DrawerPushWidth } from '@/shared/ui/RightDrawer';
import { EthosPanel } from '@/features/ethos/EthosPanel';

export const NoteEditor: React.FC = () => {
  console.log('NoteEditor: Component rendering');
  
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
  }, []);
  
  const {
    notes,
    currentNoteId,
    isLoading,
    hydrate,
    createNote,
    updateNote,
    updateNoteTags,
    getCurrentNote,
    getNotesForToday,
  } = useNotesStore();

  const { colorMode, isTagBarOpen, toggleTagBar, setTagBarOpen, isEthosOpen, toggleEthosPanel } = useUIStore();
  const colors = getColorModeClasses(colorMode);
  const [isEditorHovered, setIsEditorHovered] = useState(false);

  console.log('NoteEditor: Store state:', { notes, currentNoteId, isLoading, colorMode });

  // Initialize keyboard shortcuts
  useKeyboardShortcuts();

  // Hydrate notes from IndexedDB on mount (today by default)
  useEffect(() => {
    if (isClient) {
      console.log('NoteEditor: Hydrating notes...');
      void hydrate();
    }
  }, [hydrate, isClient]);

  const currentNote = getCurrentNote();
  const todayNotes = getNotesForToday();

  console.log('NoteEditor: Current note and today notes:', { currentNote, todayNotes });

  // Handle note content updates
  const handleContentUpdate = (content: string) => {
    if (currentNoteId) {
      updateNote(currentNoteId, content);
    }
  };

  // Handle hashtag completion (when user finishes typing a hashtag)
  const handleHashtagComplete = (hashtag: string) => {
    if (currentNote && currentNoteId) {
      const existingTags = currentNote.tags || [];
      // Only add if it's not already a tag
      if (!existingTags.includes(hashtag)) {
        const newTags = [...existingTags, hashtag];
        updateNoteTags(currentNoteId, newTags);
      }
    }
  };

  // Handle tag deletion
  const handleTagDelete = (tagToDelete: string) => {
    if (currentNote && currentNoteId) {
      const updatedTags = currentNote.tags.filter(tag => tag !== tagToDelete);
      updateNoteTags(currentNoteId, updatedTags);
    }
  };

  // Loading state
  if (isLoading) {
    console.log('NoteEditor: Showing loading state');
    return (
      <div className={`min-h-screen ${colors.bg} flex items-center justify-center`}>
        <div className={`text-lg ${colors.textSecondary} font-sans`}>
          Loading...
        </div>
      </div>
    );
  }

  console.log('NoteEditor: Rendering main content');

  return (
    <div className="relative min-h-screen" style={{ background: 'linear-gradient(90deg, #FFF 0%, #F2F6F8 100%)' }}>
      {/* Carousel Dot */}
      <CarouselDot />

      {/* Main Editor Container */}
      <div className="flex justify-center items-start pt-16 transition-[padding-right] duration-200" style={{ paddingRight: isEthosOpen ? DrawerPushWidth : 0 }}>
        <div className="relative w-full max-w-[1000px] px-6">
          {/* Editor Content Container */}
          <div className="relative min-h-[60vh]">
            {/* Date Display - positioned above text editor aligned to right edge */}
            {currentNote && (
              <div className="flex justify-end mb-4">
                <DateDisplay date={currentNote.date} />
              </div>
            )}

            {/* Tag Bar Space - always present, 30px below date */}
            <div className="mb-4 min-h-[40px] flex items-center">
              <AnimatePresence>
                {isTagBarOpen && (
                  <div className="flex items-center">
                    {/* Tag Icon - first element in tag bar */}
                    <div 
                      className="mr-2 cursor-pointer"
                      onMouseEnter={() => setIsEditorHovered(true)}
                      onMouseLeave={() => {
                        setTimeout(() => setIsEditorHovered(false), 1000);
                      }}
                    >
                      <button
                        onClick={toggleTagBar}
                        className="p-2 rounded-full bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200"
                        title={isTagBarOpen ? "Close tags" : "Toggle tags"}
                      >
                        <svg
                          className="w-4 h-4 text-gray-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                          />
                        </svg>
                      </button>
                    </div>

                    {currentNote && (
                      <TagBar
                        isOpen={isTagBarOpen}
                        onToggle={toggleTagBar}
                        tags={currentNote.tags}
                        onTagDelete={handleTagDelete}
                      />
                    )}
                  </div>
                )}
              </AnimatePresence>

              {/* Tag Icon - when tag bar is closed, appears on hover */}
              {!isTagBarOpen && (
                <div 
                  className="w-8 h-8 cursor-pointer"
                  onMouseEnter={() => setIsEditorHovered(true)}
                  onMouseLeave={() => {
                    setTimeout(() => setIsEditorHovered(false), 1000);
                  }}
                >
                  {isEditorHovered && (
                    <button
                      onClick={toggleTagBar}
                      className="p-2 rounded-full bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200"
                      title="Toggle tags"
                    >
                      <svg
                        className="w-4 h-4 text-gray-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Editor Content - no border */}
            {currentNote && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentNote.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="min-h-[50vh]"
                >
                  <TipTapEditor
                    content={currentNote.content}
                    onUpdate={handleContentUpdate}
                    placeholder="Start typing..."
                    onHashtagComplete={handleHashtagComplete}
                  />
                </motion.div>
              </AnimatePresence>
            )}

            {/* Empty State - rendered inside the main container */}
            {todayNotes.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center max-w-md mx-auto px-6"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  className="mb-8"
                >
                  <div className="w-20 h-20 mx-auto bg-primary-100 rounded-full flex items-center justify-center">
                    <svg
                      className="w-10 h-10 text-primary-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                      />
                    </svg>
                  </div>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className={`text-3xl font-bold ${colors.text} mb-4 font-sans`}
                >
                  Start your day
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className={`text-lg ${colors.textSecondary} mb-8 leading-relaxed font-sans`}
                >
                  Capture your thoughts, ideas, and reflections for today. 
                  Create your first note to begin your daily chapter.
                </motion.p>

                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={createNote}
                  className="bg-primary-400 text-white px-8 py-3 rounded-lg font-medium text-lg shadow-lg hover:bg-primary-500 transition-all duration-200 hover:shadow-xl font-sans"
                >
                  Create Your First Note
                </motion.button>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className={`text-sm ${colors.textSecondary} mt-4 font-sans`}
                >
                  Or press ⌘+→ to create a new note
                </motion.p>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Ethos Drawer */}
      <RightDrawer isOpen={isEthosOpen} onClose={toggleEthosPanel} width={DrawerPushWidth}>
        <EthosPanel />
      </RightDrawer>
    </div>
  );
};
