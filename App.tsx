import React, { useState } from 'react';
import NewsFeed from './views/NewsFeed';
import FactChecker from './views/FactChecker';
import DeepDiveChat from './views/DeepDiveChat';
import { AppMode } from './types';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.NEWS);
  const [feedSearchQuery, setFeedSearchQuery] = useState<string>('');

  const handleNewsSearch = (query: string) => {
    setFeedSearchQuery(query);
    setMode(AppMode.NEWS);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 flex flex-col font-sans">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center gap-2 cursor-pointer" onClick={() => setMode(AppMode.NEWS)}>
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg transform transition-transform hover:scale-105">
                  <i className="fa-solid fa-bolt text-white text-lg"></i>
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-xl tracking-tight text-slate-900 leading-none">NewsVeda</span>
                  <span className="text-[10px] uppercase font-bold text-blue-600 tracking-wider">India Edition <span className="text-slate-400 font-normal ml-1">Beta</span></span>
                </div>
              </div>
              <div className="hidden sm:ml-10 sm:flex sm:space-x-8">
                <button
                  onClick={() => setMode(AppMode.NEWS)}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium h-16 transition-colors ${
                    mode === AppMode.NEWS
                      ? 'border-blue-500 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  }`}
                >
                  Daily Feed
                </button>
                <button
                  onClick={() => setMode(AppMode.FACT_CHECK)}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium h-16 transition-colors ${
                    mode === AppMode.FACT_CHECK
                      ? 'border-blue-500 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  }`}
                >
                  Fact Checker
                </button>
                <button
                  onClick={() => setMode(AppMode.CHAT)}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium h-16 transition-colors ${
                    mode === AppMode.CHAT
                      ? 'border-blue-500 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  }`}
                >
                  Deep Dive Chat
                </button>
              </div>
            </div>
            
            {/* Mobile menu button placeholder */}
            <div className="flex items-center sm:hidden">
              <button 
                className="p-2 rounded-md text-slate-400 hover:text-slate-500 hover:bg-slate-100"
                onClick={() => {
                   if (mode === AppMode.NEWS) setMode(AppMode.FACT_CHECK);
                   else if (mode === AppMode.FACT_CHECK) setMode(AppMode.CHAT);
                   else setMode(AppMode.NEWS);
                }}
              >
                <i className="fa-solid fa-bars text-xl"></i>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full">
        <div className="transition-opacity duration-300 ease-in-out">
          {mode === AppMode.NEWS && (
            <NewsFeed 
              initialQuery={feedSearchQuery} 
              onQueryCleared={() => setFeedSearchQuery('')} 
            />
          )}
          {mode === AppMode.FACT_CHECK && (
            <FactChecker onSearchNews={handleNewsSearch} />
          )}
          {mode === AppMode.CHAT && <DeepDiveChat />}
        </div>
      </main>

      {/* Desktop/General Footer */}
      <footer className="bg-white border-t border-slate-200 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
             <div className="col-span-1 md:col-span-1">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 bg-slate-200 rounded flex items-center justify-center">
                    <i className="fa-solid fa-bolt text-slate-500 text-xs"></i>
                  </div>
                  <span className="font-bold text-slate-700">NewsVeda</span>
                </div>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Empowering India with real-time, fact-checked news powered by advanced Artificial Intelligence and Search Grounding.
                </p>
             </div>
             
             <div className="col-span-1">
                <h3 className="font-semibold text-slate-900 mb-4 text-sm uppercase tracking-wider">Platform</h3>
                <ul className="space-y-2 text-sm text-slate-500">
                   <li><button onClick={() => setMode(AppMode.NEWS)} className="hover:text-blue-600 transition-colors">News Feed</button></li>
                   <li><button onClick={() => setMode(AppMode.FACT_CHECK)} className="hover:text-blue-600 transition-colors">Fact Checker</button></li>
                   <li><button onClick={() => setMode(AppMode.CHAT)} className="hover:text-blue-600 transition-colors">Research Assistant</button></li>
                </ul>
             </div>

             <div className="col-span-1">
                <h3 className="font-semibold text-slate-900 mb-4 text-sm uppercase tracking-wider">Legal</h3>
                <ul className="space-y-2 text-sm text-slate-500">
                   <li><a href="#" className="hover:text-blue-600 transition-colors">Privacy Policy</a></li>
                   <li><a href="#" className="hover:text-blue-600 transition-colors">Terms of Service</a></li>
                   <li><a href="#" className="hover:text-blue-600 transition-colors">Content Guidelines</a></li>
                </ul>
             </div>

             <div className="col-span-1 md:col-span-1">
                 <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                    <h4 className="text-blue-800 font-semibold text-sm mb-2"><i className="fa-solid fa-circle-info mr-1"></i> AI Disclaimer</h4>
                    <p className="text-xs text-blue-600/80 leading-tight">
                       Content is generated by AI and verified via Google Search. While we strive for accuracy, errors may occur. Please cross-reference critical information.
                    </p>
                 </div>
             </div>
          </div>
          <div className="border-t border-slate-100 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-slate-400">
             <p>&copy; {new Date().getFullYear()} NewsVeda AI Media. All rights reserved.</p>
             <div className="flex space-x-4 mt-4 md:mt-0">
                <a href="#" className="hover:text-slate-600"><i className="fa-brands fa-twitter"></i></a>
                <a href="#" className="hover:text-slate-600"><i className="fa-brands fa-linkedin"></i></a>
                <a href="#" className="hover:text-slate-600"><i className="fa-brands fa-github"></i></a>
             </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 sm:hidden z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="grid grid-cols-3 h-16">
          <button onClick={() => setMode(AppMode.NEWS)} className={`flex flex-col items-center justify-center ${mode === AppMode.NEWS ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}>
            <i className="fa-solid fa-newspaper text-lg mb-1"></i>
            <span className="text-[10px] font-medium uppercase tracking-wide">Feed</span>
          </button>
          <button onClick={() => setMode(AppMode.FACT_CHECK)} className={`flex flex-col items-center justify-center ${mode === AppMode.FACT_CHECK ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}>
            <i className="fa-solid fa-check-double text-lg mb-1"></i>
            <span className="text-[10px] font-medium uppercase tracking-wide">Verify</span>
          </button>
          <button onClick={() => setMode(AppMode.CHAT)} className={`flex flex-col items-center justify-center ${mode === AppMode.CHAT ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}>
            <i className="fa-solid fa-comments text-lg mb-1"></i>
            <span className="text-[10px] font-medium uppercase tracking-wide">Chat</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;