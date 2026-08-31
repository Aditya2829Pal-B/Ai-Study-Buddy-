const fs = require('fs');
let content = fs.readFileSync('src/stores/useHistoryStore.ts', 'utf8');

content = content.replace(
  /clearHistory: async \(\) => \{[\s\S]*?\},/,
  `clearHistory: async () => {
    set({ sessions: [] });
  },`
);

fs.writeFileSync('src/stores/useHistoryStore.ts', content);
