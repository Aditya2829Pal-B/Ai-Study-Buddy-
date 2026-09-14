const fs = require('fs');
let content = fs.readFileSync('src/stores/useAuthStore.ts', 'utf8');

if (!content.includes('useGoalStore')) {
  content = `import { useGoalStore } from './useGoalStore';\n` + content;
}

content = content.replace(
  /useStreakStore\.getState\(\)\.fetchStreak\(\)\.then\(\(\) => \{/,
  `useGoalStore.getState().fetchGoal();
        useStreakStore.getState().fetchStreak().then(() => {`
);

content = content.replace(
  /useStreakStore\.getState\(\)\.clearStreak\(\);/,
  `useStreakStore.getState().clearStreak();
        useGoalStore.getState().clearGoalData();`
);

fs.writeFileSync('src/stores/useAuthStore.ts', content);
