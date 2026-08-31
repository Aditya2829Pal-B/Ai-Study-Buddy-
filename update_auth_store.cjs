const fs = require('fs');
let content = fs.readFileSync('src/stores/useAuthStore.ts', 'utf8');

if (!content.includes('useHistoryStore')) {
  content = `import { useHistoryStore } from './useHistoryStore';\n` + content;
}

content = content.replace(
  /initAuthListener:\s*\(\)\s*=>\s*\{([\s\S]*?)onAuthStateChanged\(auth,\s*\(firebaseUser:\s*FirebaseUser\s*\|\s*null\)\s*=>\s*\{([\s\S]*?)if\s*\(firebaseUser\)\s*\{([\s\S]*?)\}\s*else\s*\{([\s\S]*?)\}/,
  `initAuthListener: () => {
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
      } else {
        set({ user: null, isLoading: false });
        useHistoryStore.getState().clearHistory(); // clear memory but not db since user is null
      }`
);

fs.writeFileSync('src/stores/useAuthStore.ts', content);
