import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function isAbsolute(u?: string) {
  try { return !!u && /^https?:\/\//i.test(u) && !!new URL(u); } catch { return false; }
}

// Only create client on the client side to avoid SSR issues
let supabase: any = null;

if (typeof window !== 'undefined') {
  if (!isAbsolute(url)) {
    console.warn(
      `Invalid NEXT_PUBLIC_SUPABASE_URL: "${url}". ` +
      `Expected absolute URL like "https://xyz.supabase.co". Set it in .env.local and restart.`
    );
  } else if (!key) {
    console.warn('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY. Add it to .env.local.');
  } else {
    supabase = createClient(url!, key);
  }
}

export { supabase };
