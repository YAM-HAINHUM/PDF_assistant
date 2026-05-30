import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Chat from './components/Chat';
import PDFViewer from './components/PDFViewer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

function App() {
  const [selectedPdfUrl, setSelectedPdfUrl] = useState(null);
  const [currentSessionId, setCurrentSessionId] = useState(null);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex h-screen bg-background text-textMain overflow-hidden">
        {/* Sidebar */}
        <div className="w-80 flex-shrink-0 border-r border-border bg-surface/60 backdrop-blur-xl">
          <Sidebar 
            onPdfSelect={setSelectedPdfUrl} 
            onSessionSelect={setCurrentSessionId}
            currentSessionId={currentSessionId}
          />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
          {/* Chat Interface */}
          <div className={`flex-1 flex flex-col h-full border-r border-border ${selectedPdfUrl ? 'max-w-xl' : 'w-full'}`}>
            <Chat 
              sessionId={currentSessionId} 
              onSessionCreate={setCurrentSessionId}
            />
          </div>

          {/* PDF Viewer (conditionally rendered) */}
          {selectedPdfUrl && (
            <div className="flex-1 flex flex-col h-full bg-[#0d0a1a]">
              <PDFViewer url={selectedPdfUrl} onClose={() => setSelectedPdfUrl(null)} />
            </div>
          )}
        </div>
      </div>
    </QueryClientProvider>
  );
}

export default App;
