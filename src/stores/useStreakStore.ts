import { create } from 'zustand';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface StreakState {
  streakCount: number;
  lastActiveDate: string | null;
  isLoading: boolean;
  fetchStreak: () => Promise<void>;
  logActivity: () => Promise<void>;
  clearStreak: () => void;
}

export const useStreakStore = create<StreakState>((set, get) => ({
  streakCount: 0,
  lastActiveDate: null,
  isLoading: false,

  fetchStreak: async () => {
    const user = auth.currentUser;
    if (!user) return;
    
    set({ isLoading: true });
    try {
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.streakCount !== undefined && data.lastActiveDate !== undefined) {
          set({ streakCount: data.streakCount, lastActiveDate: data.lastActiveDate });
        }
      }
    } catch (e) {
      console.error("Error fetching streak:", e);
    } finally {
      set({ isLoading: false });
    }
  },

  logActivity: async () => {
    const user = auth.currentUser;
    const state = get();
    const today = new Date().toDateString();

    if (state.lastActiveDate === today) return;
    
    let newStreakCount = 1;

    if (state.lastActiveDate) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (state.lastActiveDate === yesterday.toDateString()) {
        newStreakCount = state.streakCount + 1;
      } else {
        newStreakCount = 1;
      }
    }
    
    set({ streakCount: newStreakCount, lastActiveDate: today });

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), {
          streakCount: newStreakCount,
          lastActiveDate: today
        }, { merge: true });
      } catch (e) {
        console.error("Error updating streak:", e);
      }
    }
  },
  
  clearStreak: () => {
    set({ streakCount: 0, lastActiveDate: null });
  }
}));
