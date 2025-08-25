"use client";

/**
 * TipTap Editor Component
 * 
 * Rich text editor with markdown support, no toolbar.
 * All formatting by markdown/keyboard.
 */

import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { motion } from 'framer-motion';
import { useNotesStore } from '@/stores/useNotesStore';
import { useUIStore } from '@/stores/useUIStore';
import { getColorModeClasses } from '@/shared/types';

interface TipTapEditorProps {
  content: string;
  onUpdate: (content: string) => void;
  onHashtagComplete?: (hashtag: string) => void;
  placeholder?: string;
}

export const TipTapEditor: React.FC<TipTapEditorProps> = ({
  content,
  onUpdate,
  onHashtagComplete,
  placeholder = 'Start typing...',
}) => {
  console.log('TipTapEditor: Component rendering with content:', content);
  
  const { colorMode } = useUIStore();
  const colors = getColorModeClasses(colorMode);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder,
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class: `prose prose-lg max-w-none focus:outline-none text-gray-800 font-raleway leading-relaxed min-h-[50vh]`,
      },
    },
    onUpdate: ({ editor }) => {
      console.log('TipTapEditor: Content updated');
      onUpdate(editor.getHTML());
    },
  });

  console.log('TipTapEditor: Editor instance:', editor);

  // Handle keyboard events for hashtag completion
  useEffect(() => {
    if (!editor || !onHashtagComplete) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Check for space or enter key
      if (event.key === ' ' || event.key === 'Enter') {
        const { from } = editor.state.selection;
        const textBeforeCursor = editor.state.doc.textBetween(0, from);
        
        // Find the last hashtag before the cursor
        const hashtagMatch = textBeforeCursor.match(/#(\w+)$/);
        if (hashtagMatch) {
          const hashtag = hashtagMatch[1];
          onHashtagComplete(hashtag);
        }
      }
    };

    const element = editor.view.dom;
    element.addEventListener('keydown', handleKeyDown);

    return () => {
      element.removeEventListener('keydown', handleKeyDown);
    };
  }, [editor, onHashtagComplete]);

  // Update content when it changes externally
  useEffect(() => {
    if (editor && editor.getHTML() !== content) {
      console.log('TipTapEditor: Updating content externally');
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  // Update color mode classes
  useEffect(() => {
    if (editor) {
      const element = editor.view.dom as HTMLElement;
      element.className = `prose prose-lg max-w-none focus:outline-none text-gray-800 font-raleway leading-relaxed min-h-[50vh]`;
    }
  }, [colorMode, editor]);

  if (!editor) {
    console.log('TipTapEditor: No editor instance, returning null');
    return null;
  }

  console.log('TipTapEditor: Rendering editor content');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      <EditorContent editor={editor} />
    </motion.div>
  );
};
