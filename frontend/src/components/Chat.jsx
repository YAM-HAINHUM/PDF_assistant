import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sendMessage, getChatHistory } from '../api/client';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Send, Loader2, Bot, User, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Chat = ({ sessionId, onSessionCreate }) => {
  const [input, setInput] = useState('');
  const [localMessages, setLocalMessages] = useState([]);
  const [modelOption, setModelOption] = useState('llama3-8b-8192');
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: historyData, isLoading } = useQuery({
    queryKey: ['chat', sessionId],
    queryFn: () => getChatHistory(sessionId),
    enabled: !!sessionId,
  });

  useEffect(() => {
    if (historyData) {
      setLocalMessages(historyData.messages || []);
    } else if (!sessionId) {
      setLocalMessages([]);
    }
  }, [historyData, sessionId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [localMessages]);

  const chatMutation = useMutation({
    mutationFn: (msg) => sendMessage(msg, sessionId, modelOption),
    onSuccess: (data) => {
      setLocalMessages(prev => [
        ...prev.filter(m => m.id !== 'temp-loading'), 
        { role: 'assistant', content: data.answer, sources: data.sources }
      ]);
      if (!sessionId && data.sessionId) {
        onSessionCreate(data.sessionId);
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
      }
    },
    onError: () => {
      setLocalMessages(prev => [
        ...prev.filter(m => m.id !== 'temp-loading'),
        { role: 'assistant', content: 'Sorry, I encountered an error processing your request.' }
      ]);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;

    const userMsg = { role: 'user', content: input };
    setLocalMessages(prev => [...prev, userMsg, { id: 'temp-loading', role: 'assistant', content: '' }]);
    setInput('');
    chatMutation.mutate(input);
  };

  return (
    <div className="flex flex-col h-full bg-transparent relative">
      {/* Header */}
      <div className="p-4 border-b border-border bg-surface/40 backdrop-blur-xl flex justify-between items-center z-10 shadow-sm">
        <h2 className="font-semibold text-textMain/90 tracking-wide">✦ Chat</h2>
        <div className="relative">
          <select 
            value={modelOption} 
            onChange={(e) => setModelOption(e.target.value)}
            className="appearance-none bg-[#1a0d3a] border border-border text-sm rounded-md py-1.5 pl-3 pr-8 focus:outline-none focus:border-primary text-textMuted cursor-pointer"
          >
            <option value="llama3-8b-8192">Llama 3 8B (Fast)</option>
            <option value="llama3-70b-8192">Llama 3 70B (Smart)</option>
            <option value="mixtral-8x7b-32768">Mixtral 8x7B</option>
          </select>
          <ChevronDown size={14} className="absolute right-2 top-1/2 transform -translate-y-1/2 text-textMuted pointer-events-none" />
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {localMessages.length === 0 && !isLoading && (
          <div className="h-full flex flex-col items-center justify-center text-textMuted">
            <Bot size={48} className="mb-4 opacity-50" />
            <p>Ask a question about your uploaded documents.</p>
          </div>
        )}
        
        {isLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" /></div>
        ) : (
          <AnimatePresence>
            {localMessages.map((msg, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={msg.id || i} 
                className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 flex-shrink-0 border border-purple-500/30">
                    <Bot size={18} />
                  </div>
                )}
                
                <div className={`max-w-[85%] rounded-2xl p-4 ${
                  msg.role === 'user' 
                    ? 'bg-primary text-white rounded-tr-sm glow-purple' 
                    : 'bg-surface border border-border text-textMain rounded-tl-sm shadow-sm'
                }`}>
                  {msg.id === 'temp-loading' ? (
                    <div className="flex items-center gap-2 h-6">
                      <span className="w-2 h-2 bg-textMuted rounded-full animate-bounce"></span>
                      <span className="w-2 h-2 bg-textMuted rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                      <span className="w-2 h-2 bg-textMuted rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                    </div>
                  ) : (
                    <div className="markdown-body text-[15px]">
                      {msg.role === 'assistant' ? (
                        <ReactMarkdown
                          components={{
                            code({node, inline, className, children, ...props}) {
                              const match = /language-(\w+)/.exec(className || '')
                              return !inline && match ? (
                                <SyntaxHighlighter
                                  style={vscDarkPlus}
                                  language={match[1]}
                                  PreTag="div"
                                  className="rounded-md my-2"
                                  {...props}
                                >
                                  {String(children).replace(/\n$/, '')}
                                </SyntaxHighlighter>
                              ) : (
                                <code className={className} {...props}>
                                  {children}
                                </code>
                              )
                            }
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      ) : (
                        msg.content
                      )}
                    </div>
                  )}

                  {/* Sources display */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-border">
                      <p className="text-xs font-semibold text-textMuted mb-2 uppercase tracking-wider">Sources</p>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.map((source, idx) => (
                          <div key={idx} className="text-xs bg-[#1a0d3a] px-2 py-1 rounded border border-border text-purple-400 flex items-center gap-1">
                            <span className="truncate max-w-[150px]">{source.documentName}</span>
                            <span className="opacity-50">·</span>
                            <span className="text-gray-400">Page {source.pageNumber || 1}</span>
                            <span className="opacity-50">·</span>
                            <span className="text-emerald-400">{source.confidence}% match</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center text-violet-400 flex-shrink-0 border border-violet-500/30">
                    <User size={18} />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-surface/40 backdrop-blur-xl border-t border-border">
        <form onSubmit={handleSubmit} className="flex gap-3 max-w-4xl mx-auto w-full">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your documents..."
            className="flex-1 bg-[#1a0d3a] border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors text-textMain placeholder:text-textMuted/50"
            disabled={chatMutation.isPending}
          />
          <button 
            type="submit" 
            disabled={!input.trim() || chatMutation.isPending}
            className="bg-primary hover:bg-primaryHover text-white p-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[50px]"
          >
            {chatMutation.isPending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chat;
