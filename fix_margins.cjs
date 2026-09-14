const fs = require('fs');

let streak = fs.readFileSync('src/features/dashboard/StreakTracker.tsx', 'utf8');
streak = streak.replace('shadow-lg mb-8', 'shadow-lg h-full');
fs.writeFileSync('src/features/dashboard/StreakTracker.tsx', streak);

let goal = fs.readFileSync('src/features/dashboard/DailyGoalTracker.tsx', 'utf8');
goal = goal.replace('shadow-lg mb-8', 'shadow-lg h-full');
fs.writeFileSync('src/features/dashboard/DailyGoalTracker.tsx', goal);

let home = fs.readFileSync('src/pages/Home.tsx', 'utf8');
home = home.replace('<div className="grid grid-cols-1 md:grid-cols-2 gap-6">', '<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">');
fs.writeFileSync('src/pages/Home.tsx', home);
