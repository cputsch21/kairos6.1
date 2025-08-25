"use client";

import React from 'react';
import { useAuthStore } from '@/stores/useAuthStore';

export const LogoutButton: React.FC = () => {
  const { signOut, user } = useAuthStore();

  if (!user) return null;

  return (
    <button
      onClick={() => signOut()}
      className="fixed top-4 right-4 px-3 py-1.5 text-sm rounded border bg-white hover:bg-gray-50 shadow"
      title="Sign out"
    >
      Logout
    </button>
  );
};



