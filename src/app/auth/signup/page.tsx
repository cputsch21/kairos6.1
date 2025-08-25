"use client";

import React, { useState } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import Link from 'next/link';

export default function SignupPage() {
  const { signUp, isLoading, error } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await signUp(email, password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white border rounded-lg p-6 shadow-md">
        <h1 className="text-xl font-bold mb-4">Sign up</h1>
        {error ? <div className="text-red-600 mb-2 text-sm">{error}</div> : null}
        <label className="block mb-2">
          <span className="text-sm">Email</span>
          <input className="mt-1 w-full border rounded px-3 py-2" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block mb-4">
          <span className="text-sm">Password</span>
          <input className="mt-1 w-full border rounded px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button disabled={isLoading} className="w-full bg-primary-400 text-white py-2 rounded hover:bg-primary-500 disabled:opacity-60" type="submit">
          {isLoading ? 'Creating account...' : 'Create account'}
        </button>
        <div className="mt-4 text-sm text-center">
          Already have an account? <Link className="text-primary-600 underline" href="/auth/login">Log in</Link>
        </div>
      </form>
    </div>
  );
}



