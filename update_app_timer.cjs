const fs = require('fs');

let appContent = fs.readFileSync('src/App.tsx', 'utf8');

if (!appContent.includes('useGoalStore')) {
  appContent = `import { useGoalStore } from './stores/useGoalStore';\n` + appContent;
  
  appContent = appContent.replace(
    /function AppContent\(\) \{/,
    `function AppContent() {
  const { addStudyTime } = useGoalStore();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startTimer();
      } else {
        stopTimer();
      }
    };

    const startTimer = () => {
      interval = setInterval(() => {
        addStudyTime(1);
      }, 60000); // 1 minute
    };

    const stopTimer = () => {
      clearInterval(interval);
    };

    if (document.visibilityState === 'visible') {
      startTimer();
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      stopTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [addStudyTime]);
`
  );
  
  fs.writeFileSync('src/App.tsx', appContent);
}
