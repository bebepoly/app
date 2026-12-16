import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { ConvexProvider } from 'convex/react';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import App from './App.jsx';
import { getConvexClient, getRoomCodeFromUrl, isConvexConfigured } from './lib/convexClient.js';
import { createOfflineRoomController, useConvexRoomController } from './hooks/useOnlineRoom.js';

function OnlineAppWrapper() {
  const online = useConvexRoomController();
  return <App online={online} />;
}

function AppRoot() {
  const client = isConvexConfigured ? getConvexClient() : null;

  if (client) {
    return (
      <ConvexProvider client={client}>
        <OnlineAppWrapper />
      </ConvexProvider>
    );
  }

  return <App online={createOfflineRoomController(getRoomCodeFromUrl())} />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <AppRoot />
    </ErrorBoundary>
    <Analytics />
  </StrictMode>
);
