import { create } from 'zustand';
import { AIServiceResponse } from './useMaterialStore';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, deleteDoc, doc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';

export interface HistorySession {
  id: string;
  topic: string;
  academicLevel: string;
  date: string;
  result: AIServiceResponse;
}

interface HistoryState {
  sessions: HistorySession[];
  isLoading: boolean;
  fetchSessions: () => Promise<void>;
  addSession: (session: Omit<HistorySession, 'id' | 'date'>) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  sessions: [],
  isLoading: false,
  fetchSessions: async () => {
    const user = auth.currentUser;
    if (!user) return;
    
    set({ isLoading: true });
    try {
      const q = query(
        collection(db, 'users', user.uid, 'sessions'),
        orderBy('date', 'desc')
      );
      const snapshot = await getDocs(q);
      const sessions = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HistorySession[];
      set({ sessions });
    } catch (e) {
      console.error(e);
    } finally {
      set({ isLoading: false });
    }
  },
  addSession: async (session) => {
    const user = auth.currentUser;
    if (!user) return; // Silent return if not logged in
    
    try {
      const newSessionData = {
        ...session,
        date: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, 'users', user.uid, 'sessions'), newSessionData);
      
      const newSession: HistorySession = {
        id: docRef.id,
        ...newSessionData
      };
      
      set((state) => ({
        sessions: [newSession, ...state.sessions],
      }));
    } catch (e) {
      console.error(e);
    }
  },
  removeSession: async (id) => {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'sessions', id));
      set((state) => ({
        sessions: state.sessions.filter((s) => s.id !== id),
      }));
    } catch (e) {
      console.error(e);
    }
  },
  clearHistory: async () => {
    set({ sessions: [] });
  },
}));
