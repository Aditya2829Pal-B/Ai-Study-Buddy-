const fs = require('fs');
let content = fs.readFileSync('src/pages/Home.tsx', 'utf8');

if (!content.includes('DailyGoalTracker')) {
  content = content.replace(
    /import \{ StreakTracker \} from '\.\.\/features\/dashboard\/StreakTracker';/,
    `import { StreakTracker } from '../features/dashboard/StreakTracker';
import { DailyGoalTracker } from '../features/dashboard/DailyGoalTracker';`
  );
  
  content = content.replace(
    /<StreakTracker \/>/,
    `<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <StreakTracker />
                <DailyGoalTracker />
              </div>`
  );
  
  fs.writeFileSync('src/pages/Home.tsx', content);
}
