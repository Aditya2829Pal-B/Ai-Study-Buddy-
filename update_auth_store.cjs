const fs = require('fs');
let content = fs.readFileSync('src/stores/useAuthStore.ts', 'utf8');

if (!content.includes('useStreakStore')) {
  content = `import { useStreakStore } from './useStreakStore';\n` + content;
}

content = content.replace(
  /useHistoryStore\.getState\(\)\.fetchSessions\(\);/,
  `useHistoryStore.getState().fetchSessions();
        useStreakStore.getState().fetchStreak().then(() => {
          useStreakStore.getState().logActivity();
        });`
);

content = content.replace(
  /useHistoryStore\.getState\(\)\.clearHistory\(\);/,
  `useHistoryStore.getState().clearHistory();
        useStreakStore.getState().clearStreak();`
);

fs.writeFileSync('src/stores/useAuthStore.ts', content);
