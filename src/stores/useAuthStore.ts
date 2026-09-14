import { useGoalStore } from './useGoalStore';
import { useStreakStore } from './useStreakStore';
import { create } from 'zustand';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useHistoryStore } from './useHistoryStore';

interface User {
  id: string;
  email: string;
  name?: string;
  photoURL?: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setAuthModalOpen: (isOpen: boolean) => void;
  initAuthListener: () => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthModalOpen: false,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ isLoading: loading }),
  setAuthModalOpen: (isOpen) => set({ isAuthModalOpen: isOpen }),
  initAuthListener: () => {
    onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        set({
          user: {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || '',
            photoURL: firebaseUser.photoURL || '',
          },
          isLoading: false
        });
        useHistoryStore.getState().fetchSessions();
        useGoalStore.getState().fetchGoal();
        useStreakStore.getState().fetchStreak().then(() => {
          useStreakStore.getState().logActivity();
        });
      } else {
        set({ user: null, isLoading: false });
        useHistoryStore.getState().clearHistory();
        useStreakStore.getState().clearStreak();
        useGoalStore.getState().clearGoalData();
      }
    });
  },
  logout: async () => {
    try {
      await signOut(auth);
      set({ user: null });
    } catch (e) {
      console.error(e);
    }
  }
}));
