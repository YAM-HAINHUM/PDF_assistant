import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDocuments, uploadDocuments, deleteDocument, getChatSessions, clearChatSession } from '../api/client';
import { Upload, FileText, Trash2, MessageSquare, PlusCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const Sidebar = ({ onPdfSelect, onSessionSelect, currentSessionId }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: documents = [], isLoading: docsLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: getDocuments
  });

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: getChatSessions
  });

  const uploadMutation = useMutation({
    mutationFn: uploadDocuments,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setIsUploading(false);
    },
    onError: (error) => {
      console.error("Upload failed", error);
      setIsUploading(false);
    }
  });

  const deleteDocMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    }
  });

  const clearChatMutation = useMutation({
    mutationFn: clearChatSession,
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      if (currentSessionId === deletedId) {
        onSessionSelect(null);
      }
    }
  });

  const handleFileUpload = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setIsUploading(true);
      uploadMutation.mutate(files);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setIsUploading(true);
      uploadMutation.mutate(e.dataTransfer.files);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-violet-400">
          Brainheaters RAG
        </h1>
        <button 
          onClick={() => onSessionSelect(null)}
          className="mt-4 w-full flex items-center justify-center gap-2 bg-primary hover:bg-primaryHover text-white py-2 px-4 rounded-lg transition-colors"
        >
          <PlusCircle size={18} />
          <span>New Chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          <h2 className="text-xs font-semibold text-textMuted uppercase tracking-wider mb-3">Documents</h2>
          
          <div className="space-y-2 mb-4">
            {docsLoading ? (
              <div className="text-sm text-textMuted flex items-center gap-2">
                <Loader2 size={14} className="animate-spin" /> Loading...
              </div>
            ) : documents.map(doc => (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                key={doc._id} 
                className="group flex items-center justify-between p-2 rounded-md hover:bg-[#2d1f5e] cursor-pointer text-sm transition-colors"
                onClick={() => onPdfSelect(`http://localhost:3000/uploads/${path.basename(doc.path)}`)} // Simplified URL
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <FileText size={16} className="text-purple-400 flex-shrink-0" />
                  <span className="truncate">{doc.originalName}</span>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteDocMutation.mutate(doc._id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              </motion.div>
            ))}
          </div>

          <input 
            type="file" 
            multiple 
            accept=".pdf" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full flex items-center justify-center gap-2 border-2 border-dashed ${isDragging ? 'border-primary bg-primary/10' : 'border-border'} hover:border-primary text-textMuted hover:text-primary py-4 rounded-lg transition-colors text-sm cursor-pointer`}
          >
            {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            <span>{isUploading ? 'Uploading...' : 'Drag & Drop or Click'}</span>
          </div>
        </div>

        <div className="p-4 border-t border-border">
          <h2 className="text-xs font-semibold text-textMuted uppercase tracking-wider mb-3">Recent Chats</h2>
          <div className="space-y-1">
            {sessionsLoading ? (
              <div className="text-sm text-textMuted">Loading...</div>
            ) : sessions.map(session => (
              <div key={session._id} className={`group flex items-center justify-between p-2 rounded-md transition-colors ${currentSessionId === session._id ? 'bg-[#2d1f5e] text-white' : 'text-textMuted hover:bg-[#2d1f5e] hover:text-white'}`}>
                <button
                  onClick={() => onSessionSelect(session._id)}
                  className="flex items-center gap-2 text-sm text-left truncate flex-1"
                >
                  <MessageSquare size={16} className="flex-shrink-0" />
                  <span className="truncate">{session.title}</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    clearChatMutation.mutate(session._id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-opacity ml-2"
                  title="Clear Chat"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Quick fix for path.basename in frontend
const path = {
    basename: (p) => {
        if(!p) return "";
        return p.split(/[\\/]/).pop();
    }
};

export default Sidebar;
