import { create } from 'zustand';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface GoalState {
  dailyGoalMinutes: number;
  todayStudiedMinutes: number;
  lastActiveDate: string | null;
  weeklyHistory: Record<string, number>;
  isLoading: boolean;
  fetchGoal: () => Promise<void>;
  updateGoal: (minutes: number) => Promise<void>;
  addStudyTime: (minutes: number) => Promise<void>;
  clearGoalData: () => void;
}

export const useGoalStore = create<GoalState>((set, get) => ({
  dailyGoalMinutes: 60, // Default 60 minutes
  todayStudiedMinutes: 0,
  lastActiveDate: null,
  weeklyHistory: {},
  isLoading: false,

  fetchGoal: async () => {
    const user = auth.currentUser;
    if (!user) return;
    
    set({ isLoading: true });
    try {
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        
        const today = new Date().toDateString();
        
        // Check if the studied minutes are from today
        let studiedToday = 0;
        if (data.goalLastActiveDate === today) {
          studiedToday = data.todayStudiedMinutes || 0;
        }

        set({
          dailyGoalMinutes: data.dailyGoalMinutes !== undefined ? data.dailyGoalMinutes : 60,
          todayStudiedMinutes: studiedToday,
          lastActiveDate: today,
          weeklyHistory: data.weeklyHistory || {},
        });

        // If date rolled over, sync the reset to Firestore
        if (data.goalLastActiveDate !== today) {
          await setDoc(docRef, {
            todayStudiedMinutes: 0,
            goalLastActiveDate: today
          }, { merge: true });
        }

      }
    } catch (e) {
      console.error("Error fetching goal:", e);
    } finally {
      set({ isLoading: false });
    }
  },

  updateGoal: async (minutes: number) => {
    const user = auth.currentUser;
    set({ dailyGoalMinutes: minutes });
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), {
          dailyGoalMinutes: minutes
        }, { merge: true });
      } catch (e) {
        console.error("Error updating goal:", e);
      }
    }
  },

  addStudyTime: async (minutes: number) => {
    const user = auth.currentUser;
    const state = get();
    const today = new Date().toDateString();

    let newStudiedMinutes = state.todayStudiedMinutes;
    if (state.lastActiveDate === today) {
      newStudiedMinutes += minutes;
    } else {
      newStudiedMinutes = minutes;
    }

    const newWeeklyHistory = {
      ...state.weeklyHistory,
      [today]: newStudiedMinutes
    };

    set({ 
      todayStudiedMinutes: newStudiedMinutes, 
      lastActiveDate: today,
      weeklyHistory: newWeeklyHistory
    });

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), {
          todayStudiedMinutes: newStudiedMinutes,
          goalLastActiveDate: today,
          weeklyHistory: newWeeklyHistory
        }, { merge: true });
      } catch (e) {
        console.error("Error adding study time:", e);
      }
    }
  },

  clearGoalData: () => {
    set({ dailyGoalMinutes: 60, todayStudiedMinutes: 0, lastActiveDate: null, weeklyHistory: {} });
  }
}));
