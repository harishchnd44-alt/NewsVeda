import React, { useState, useRef, useEffect } from 'react';
import { createChatSession } from '../services/geminiService';
import { Message, GroundingChunk } from '../types';
import SourceChips from '../components/SourceChips';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { GenerateContentResponse } from '@google/genai';

const DeepDiveChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm your research assistant. I can help you dive deeper into any news topic or specific event. What would you like to investigate?",
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize chat session once with strict mermaid instructions
  const chatSessionRef = useRef(createChatSession("You are a helpful, knowledgeable news assistant. You help users understand complex current events. Always use the search tool to provide up-to-date answers. If you generate a Mermaid chart, ALWAYS wrap node labels and keys in double quotes (e.g. A[\"Label\"] or \"Key\": Value) to prevent syntax errors."));

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isTyping) return;

    const userText = inputValue;
    setInputValue('');
    
    // Add user message
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: userText,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      // NOTE: We do not use the retry service here for simplicity as chat streaming object handles state internally.
      // If the chat session throws 429, we catch it below.
      const result = await chatSessionRef.current.sendMessageStream({ message: userText });
      
      let fullText = '';
      let groundingChunks: GroundingChunk[] = [];

      // Create a placeholder for the model message
      const modelMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, {
        id: modelMsgId,
        role: 'model',
        text: '',
        timestamp: new Date()
      }]);

      for await (const chunk of result) {
        const c = chunk as GenerateContentResponse;
        const chunkText = c.text || '';
        fullText += chunkText;

        // Collect grounding chunks if they appear in the stream
        if (c.candidates?.[0]?.groundingMetadata?.groundingChunks) {
          groundingChunks = [...groundingChunks, ...c.candidates[0].groundingMetadata.groundingChunks];
        }

        // Update the message in place
        setMessages(prev => prev.map(msg => 
          msg.id === modelMsgId 
            ? { ...msg, text: fullText, sources: groundingChunks }
            : msg
        ));
      }

    } catch (error: any) {
      console.error(error);
      const msg = error.message?.includes("quota") || error.message?.includes("429")
        ? "I'm receiving too many requests right now. Please give me a minute to cool down."
        : "I encountered an error trying to search for that. Please try again.";
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: msg,
        timestamp: new Date(),
        isError: true
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[600px] bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="bg-slate-50 border-b border-slate-200 p-4 flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></div>
          <span className="font-semibold text-slate-700">Live Research Assistant</span>
        </div>
        <button 
          onClick={() => {
            setMessages([{ id: 'welcome', role: 'model', text: "Chat cleared. What else can I help you with?", timestamp: new Date() }]);
            chatSessionRef.current = createChatSession("You are a helpful news assistant.");
          }}
          className="text-xs text-slate-400 hover:text-red-500 transition-colors"
        >
          Clear Chat
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50/50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div 
              className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-br-none' 
                  : 'bg-white border border-slate-100 text-slate-800 rounded-bl-none'
              } ${msg.isError ? 'bg-red-50 border-red-200 text-red-800' : ''}`}
            >
              <div className={`prose ${msg.role === 'user' ? 'prose-invert' : 'prose-slate'} max-w-none text-sm leading-relaxed`}>
                <MarkdownRenderer content={msg.text} />
              </div>
              {msg.role === 'model' && msg.sources && msg.sources.length > 0 && (
                <div className="mt-2">
                  <SourceChips sources={msg.sources} />
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
             <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-none p-4 shadow-sm">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                </div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        <form onSubmit={handleSendMessage} className="relative">
          <input
            type="text"
            className="w-full pl-5 pr-12 py-3.5 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all outline-none placeholder-slate-400 text-slate-800"
            placeholder="Ask a follow-up question..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isTyping}
          />
          <button 
            type="submit" 
            disabled={!inputValue.trim() || isTyping}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 rounded-lg text-blue-600 hover:bg-blue-100 disabled:opacity-50 disabled:hover:bg-transparent transition-colors"
          >
            <i className="fa-solid fa-paper-plane"></i>
          </button>
        </form>
      </div>
    </div>
  );
};

export default DeepDiveChat;