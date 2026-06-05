
import axios from 'axios';

interface SessionData {
    sessionId: string;
    startTime: string;
    lastActive: string;
    durationMinutes: number;
    deviceInfo: string;
    events: {
        fileUploads: number;
        aiInsightsGenerated: number;
        reportsExported: number;
        tabsVisited: string[];
    };
}

let session: SessionData = {
    sessionId: Math.random().toString(36).substring(7),
    startTime: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    durationMinutes: 0,
    deviceInfo: navigator.userAgent,
    events: {
        fileUploads: 0,
        aiInsightsGenerated: 0,
        reportsExported: 0,
        tabsVisited: []
    }
};

const syncLog = () => {
    session.lastActive = new Date().toISOString();
    session.durationMinutes = Math.round((new Date().getTime() - new Date(session.startTime).getTime()) / 60000);
    
    // Use beacon for reliability on unload, or axios for regular updates
    const blob = new Blob([JSON.stringify(session)], { type: 'application/json' });
    if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/log-session', blob);
    } else {
        axios.post('/api/log-session', session).catch(err => console.warn("Log sync failed", err));
    }
};

export const usageLogger = {
  initSession: () => {
      // Sync every 2 minutes
      setInterval(syncLog, 120000);
      window.addEventListener('beforeunload', syncLog);
      syncLog(); // Initial log
  },
  
  logEvent: (type: 'upload' | 'ai' | 'export' | 'tab', detail?: string) => {
      if (type === 'upload') session.events.fileUploads++;
      if (type === 'ai') session.events.aiInsightsGenerated++;
      if (type === 'export') session.events.reportsExported++;
      if (type === 'tab' && detail && !session.events.tabsVisited.includes(detail)) {
          session.events.tabsVisited.push(detail);
      }
      // Force sync on important actions
      if (type !== 'tab') syncLog();
  }
};
