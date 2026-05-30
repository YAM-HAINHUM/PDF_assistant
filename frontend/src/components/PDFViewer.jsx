import React from 'react';
import { Viewer, Worker } from '@react-pdf-viewer/core';
import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';
import { X } from 'lucide-react';

const PDFViewer = ({ url, onClose }) => {
  const defaultLayoutPluginInstance = defaultLayoutPlugin();

  return (
    <div className="flex flex-col h-full bg-[#0d0a1a]">
      <div className="flex justify-between items-center p-2 bg-[#160f2e] border-b border-border">
        <h3 className="text-sm font-medium text-textMain px-2">PDF Viewer</h3>
        <button 
          onClick={onClose}
          className="p-1.5 rounded-md text-textMuted hover:text-white hover:bg-red-500/20 transition-colors"
        >
          <X size={16} />
        </button>
      </div>
      <div className="flex-1 relative overflow-hidden">
        {url ? (
          <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js">
            <div className="absolute inset-0" style={{ height: '100%', width: '100%' }}>
              <Viewer
                fileUrl={url}
                plugins={[defaultLayoutPluginInstance]}
                theme={{ theme: 'dark' }}
              />
            </div>
          </Worker>
        ) : (
          <div className="h-full flex items-center justify-center text-textMuted">
            Select a document to view
          </div>
        )}
      </div>
    </div>
  );
};

export default PDFViewer;
