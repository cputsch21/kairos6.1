# Ethos Panel Implementation

## Overview

The Ethos Panel provides a persistent, autosaving interface for users to define and maintain their personal ethos - their core values, principles, and beliefs. The implementation follows the offline-first architecture pattern used throughout the Kairos application.

## Features

### ✅ Single Record per User
- Each user has exactly one Ethos record identified by `user_id`
- Schema: `user_id` (PK), `content` (markdown string), `updated_at` (timestamp)

### ✅ Autosave with Debouncing
- Content autosaves on every edit with 1-second debouncing
- Immediate local storage in IndexedDB
- Visual feedback with sync status indicators

### ✅ Supabase Sync
- Supabase is the system of record
- Local → Supabase sync on save
- Last-write-wins conflict resolution using timestamps
- Realtime subscription for cross-device updates

### ✅ Offline Support
- Content updates work offline in IndexedDB
- Sync operations queued until connection restored
- Graceful degradation with offline indicators

### ✅ UI Feedback
- Sync indicator shows: "Saving...", "Saved", "Error"
- Loading states and error handling
- Responsive design with proper accessibility

## Architecture

### Components

1. **EthosPanel** (`src/features/ethos/EthosPanel.tsx`)
   - Main UI component with textarea editor
   - Handles user input and displays sync status
   - Responsive design with proper styling

2. **useEthosStore** (`src/stores/useEthosStore.ts`)
   - Zustand store for ethos state management
   - Handles hydration, saving, and sync operations
   - Debounced autosave functionality

3. **SyncIndicator** (`src/shared/ui/SyncIndicator.tsx`)
   - Reusable component for sync status feedback
   - Animated indicators for different states
   - Positioned in bottom-right corner

### Data Flow

```
User Input → Local State → Debounced Save → IndexedDB → Queue → Supabase
     ↓
Sync Indicator ← Store State ← Real-time Updates ← Supabase
```

### Sync Strategy

1. **On Load:**
   - Check Supabase for most recent record
   - If IndexedDB has newer record (timestamp), push to Supabase
   - Otherwise, pull from Supabase to IndexedDB

2. **On Save:**
   - Save immediately to IndexedDB
   - Queue sync operation
   - Background sync manager handles Supabase upload

3. **Conflict Resolution:**
   - Last-write-wins using `updated_at` timestamps
   - Never overwrite newer content with older
   - Prevent empty content from overwriting non-empty

## API Integration

### Supabase Functions (`src/services/supabase/ethosApi.ts`)
- `fetchEthos(userId)` - Retrieve user's ethos
- `upsertEthosServer(input)` - Create or update ethos
- `subscribeEthos(userId, callback)` - Real-time updates

### Sync Integration (`src/services/sync/syncManager.ts`)
- Ethos operations integrated into existing sync manager
- Push/pull loops handle ethos alongside notes
- Real-time subscription for cross-device sync

## Testing

### Unit Tests (`src/stores/__tests__/useEthosStore.test.ts`)
- Store hydration and saving functionality
- Error handling and edge cases
- Debounced autosave behavior

### Integration Tests
- End-to-end sync flows
- Offline/online behavior
- Conflict resolution scenarios

## Usage

### Basic Usage
```tsx
import { EthosPanel } from '@/features/ethos/EthosPanel';

function App() {
  return <EthosPanel />;
}
```

### Accessing Store
```tsx
import { useEthosStore } from '@/stores/useEthosStore';

function MyComponent() {
  const { ethos, syncStatus, updateContent } = useEthosStore();
  
  return (
    <div>
      <p>Status: {syncStatus}</p>
      <p>Content: {ethos?.content}</p>
    </div>
  );
}
```

## Configuration

### Environment Variables
The ethos panel uses the same Supabase configuration as the rest of the app:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Database Schema
The ethos table is already defined in the Supabase migrations:
```sql
CREATE TABLE public.ethos (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT ''::text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

## Future Enhancements

1. **Rich Text Editor** - Replace textarea with TipTap editor
2. **Version History** - Track changes over time
3. **Templates** - Pre-built ethos templates
4. **Sharing** - Share ethos with trusted contacts
5. **Analytics** - Track how often users reference their ethos

## Acceptance Criteria Met

- ✅ Editing autosaves locally without explicit user action
- ✅ Refreshing shows latest content (IndexedDB if offline, Supabase if online)
- ✅ Multiple devices resolve conflicts using last-write-wins
- ✅ No user-facing conflicts or data loss in normal usage
- ✅ Offline support with queue-based sync
- ✅ Visual sync indicators
- ✅ Comprehensive error handling
