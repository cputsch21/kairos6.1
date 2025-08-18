import { create } from 'zustand';
import type { TaskRecord } from '@/shared/persistence/types';
import { ANONYMOUS_USER_ID } from '@/shared/persistence/types';
import { listTasks, listTasksByNote, putTask, deleteTask } from '@/services/storage/localRepo';

interface TasksStoreState {
  tasks: TaskRecord[];
  isLoading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
}

export const useTasksStore = create<TasksStoreState>((set, get) => ({
  tasks: [],
  isLoading: false,
  error: null,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const tasks = await listTasks(ANONYMOUS_USER_ID);
      set({ tasks, isLoading: false, error: null });
    } catch (e: any) {
      set({ isLoading: false, error: e?.message || 'Failed to load tasks' });
    }
  },
}));


