import React, { useState, useEffect, useRef, useDeferredValue } from 'react';
import { generateWithGroundingStream } from '../services/geminiService';
import { GroundingChunk, NewsCategory } from '../types';
import SourceChips from '../components/SourceChips';
import NewsArticleList from '../components/NewsArticleList';
import ArticleModal from '../components/ArticleModal';
import LoadingDots from '../components/LoadingDots';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

const CATEGORIES: NewsCategory[] = [
  { 
    id: 'general', 
    name: 'Top Headlines', 
    icon: 'fa-globe', 
    prompt: 'What are the top 5 most important news stories in India right now? Also include 1-2 major global headlines relevant to India. Provide a comprehensive summary for each. Search for and embed a relevant high-quality image for each story using markdown syntax ![Description](URL), prioritizing sources like Unsplash or Wikimedia. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'national', 
    name: 'National', 
    icon: 'fa-flag', 
    prompt: 'What are the top National news stories in India today? Focus on major social, economic, and infrastructure events within the country. Use a Mermaid pie chart to visualize any poll data or budget breakdowns if relevant. Search for and embed relevant images of key locations or figures using markdown syntax. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'politics', 
    name: 'Politics', 
    icon: 'fa-bullhorn', 
    prompt: 'What are the latest political developments in India? Focus on elections, parliament updates, political party statements, and government policy debates. Use Mermaid charts to visualize seat projections, coalitions, or polling data if available. Search for and embed relevant images of political figures or events using markdown syntax. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'business', 
    name: 'Business', 
    icon: 'fa-chart-line', 
    prompt: 'What are the top business and economic news stories in India today? Focus on Sensex/Nifty movements, RBI policies, major corporate earnings (Tata, Reliance, Adani), and banking sector updates. Use Mermaid charts to visualize market trends. Search for and embed relevant images using markdown syntax. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'sports', 
    name: 'Sports', 
    icon: 'fa-trophy', 
    prompt: 'What are the top sports news stories in India? Prioritize Cricket (Team India, IPL, BCCI updates) but also include major events in Football, Badminton, Hockey, and Athletics. Use Mermaid tables or charts for scorecards or rankings. Search for and embed relevant images using markdown syntax. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'technology', 
    name: 'Technology', 
    icon: 'fa-microchip', 
    prompt: 'What are the latest technology news trends relevant to India? Focus on consumer electronics launches, IT sector updates (TCS, Infosys), and 5G rollouts. (Exclude AI specific news as there is a separate category). Search for and embed relevant images using markdown syntax. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'startups', 
    name: 'Startups', 
    icon: 'fa-rocket', 
    prompt: 'What is happening in the Indian Startup ecosystem? Focus on new unicorns, major funding rounds, acquisitions, and IPOs of new-age tech companies. Search for and embed relevant images using markdown syntax. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'current_affairs', 
    name: 'Current Affairs', 
    icon: 'fa-graduation-cap', 
    prompt: 'Curate a detailed Current Affairs digest specifically for UPSC/PCS civil services aspirants. Focus on high-yield topics: Constitutional Amendments, International Relations involving India, Government Bills/Acts, Environmental Treaties, and Economic Policies. For each story, structure it with "Key Facts", "Background", and "Relevance to Exam". Use Mermaid charts for historical timelines or policy process flows. Embed relevant images/maps if found. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'ai_dev', 
    name: 'AI Development', 
    icon: 'fa-robot', 
    prompt: 'What are the latest developments in Artificial Intelligence? Focus specifically on AI updates in India, Indian AI startups (like Krutrim, Sarvam, etc.), government AI initiatives, as well as major global AI breakthroughs affecting the industry. Use Mermaid charts to explain new model architectures or ecosystem maps. Embed images of new tech or logos if available. Format each story with a level 3 header (### Headline).' 
  },
  { 
    id: 'schemes', 
    name: 'Govt. Schemes', 
    icon: 'fa-landmark', 
    prompt: 'What are the latest or most popular Government of India (Central & State) schemes? Focus on eligibility, benefits, and recent updates to schemes like PM-KISAN, Ayushman Bharat, etc. Use a Mermaid flowchart to explain application processes. Search for and embed relevant posters or logos using markdown syntax. Format each story with a level 3 header (### Headline).' 
  }
];

interface NewsFeedProps {
  initialQuery?: string;
  onQueryCleared?: () => void;
}

const NewsFeed: React.FC<NewsFeedProps> = ({ initialQuery, onQueryCleared }) => {
  const [activeCategory, setActiveCategory] = useState<string>('general');
  const [newsContent, setNewsContent] = useState<string>('');
  const [groundingMetadata, setGroundingMetadata] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  // State for the dedicated article modal
  const [selectedArticle, setSelectedArticle] = useState<{title: string, content: string} | null>(null);

  // Voice Search Hook
  const { isListening, text: voiceText, startListening, stopListening, isSupported: voiceSupported, permissionDenied } = useSpeechRecognition();

  // Use deferred value for smooth typing/streaming updates
  const deferredContent = useDeferredValue(newsContent);

  const hasFetchedRef = useRef(false);

  // Sync voice text to search input
  useEffect(() => {
    if (voiceText) {
      setSearchQuery(voiceText);
    }
  }, [voiceText]);

  // Handle Initial App Search
  useEffect(() => {
    if (initialQuery && initialQuery !== searchQuery) {
      setSearchQuery(initialQuery);
      fetchNews(initialQuery, true);
      if (onQueryCleared) onQueryCleared();
    }
  }, [initialQuery]);

  // Initial Load
  useEffect(() => {
    if (!hasFetchedRef.current && !initialQuery) {
      fetchNews();
      hasFetchedRef.current = true;
    }
  }, []);

  // Auto-refresh interval (30 mins)
  useEffect(() => {
    const interval = setInterval(() => {
       if (!loading) {
         console.log("Auto-refreshing news feed...");
         fetchNews(searchQuery || undefined, !!searchQuery);
       }
    }, 30 * 60 * 1000); // 30 minutes
    return () => clearInterval(interval);
  }, [loading, searchQuery, activeCategory]);

  const fetchNews = async (customQuery?: string, isSearch = false) => {
    setLoading(true);
    setNewsContent('');
    setGroundingMetadata(null);
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const category = CATEGORIES.find(c => c.id === activeCategory);
      let prompt = customQuery 
        ? `Find the latest news and detailed information about: "${customQuery}". Focus on recent developments, key figures, and impact. Search for and embed relevant images. Format each major point as a story with a level 3 header (### Headline).`
        : category?.prompt || CATEGORIES[0].prompt;

      const systemInstruction = `You are an expert news aggregator and journalist for an Indian audience. 
      Your goal is to provide comprehensive, accurate, and engaging news summaries.
      
      CRITICAL FORMATTING RULES:
      1. Use Level 3 Headers (### Headline) for each distinct news story. This is required for the layout engine to separate stories into cards.
      2. Immediately after the headline, try to find and embed a high-quality, relevant image from the web (Unsplash, Wikimedia, or news sources) using Markdown syntax: ![Image Description](ImageURL).
      3. Cite sources inline using [Source Name] format where possible, but strictly rely on the Google Search tool for verification.
      4. Use Mermaid diagrams (Pie, Bar, Timeline, Flowchart) to visualize data.
      5. MERMAID RULE: Always wrap node labels and keys in double quotes (e.g., A["Label"], "Key": 10) to prevent syntax errors.
      6. MERMAID RULE: Do NOT use negative numbers in Pie charts. Use Bar charts for deficits/losses.
      `;

      await generateWithGroundingStream(
        prompt,
        systemInstruction,
        (text, metadata) => {
          setNewsContent(text); // content updates in real-time
          if (metadata) {
            setGroundingMetadata(metadata);
          }
        }
      );
      setLastUpdated(new Date());
    } catch (error: any) {
      console.error(error);
      const isQuota = error.message?.includes("High traffic") || error.message?.includes("Quota") || error.message?.includes("429");
      const errorMessage = isQuota
        ? "### Server Busy\nWe are experiencing unusually high traffic. Please wait a moment and try refreshing the feed."
        : "### Error\nFailed to load news. Please check your connection and try again.";
      setNewsContent(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (categoryId: string) => {
    setActiveCategory(categoryId);
    setSearchQuery('');
    // We need to trigger fetch, but state update is async.
    // Using a timeout or useEffect dependency is common, but here we'll just call fetch with the new category logic implies.
    // However, since fetchNews reads activeCategory from state, let's use a standard useEffect pattern for category changes usually, 
    // or just pass the ID to fetchNews. For simplicity in this structure, let's use a specialized effect:
  };

  // Trigger fetch when category changes (and it's not a search override)
  useEffect(() => {
    if (!searchQuery) {
      fetchNews();
    }
  }, [activeCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      fetchNews(searchQuery, true);
    }
  };

  return (
    <div className="pb-10">
      {/* Search & Categories Header */}
      <div className="bg-white shadow-sm border-b border-slate-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
             {/* Refresh & Timestamp */}
             <div className="flex items-center justify-between w-full sm:w-auto text-xs text-slate-500 font-medium gap-4 order-2 sm:order-1">
                <div className="flex items-center">
                    {lastUpdated && (
                    <>
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                        Updated {lastUpdated.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </>
                    )}
                </div>
             </div>
             
             <div className="order-1 sm:order-2 self-end sm:self-auto">
                 <button 
                   onClick={() => fetchNews(searchQuery || undefined, !!searchQuery)} 
                   disabled={loading}
                   className={`text-xs flex items-center px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-blue-600 hover:text-blue-800 hover:bg-blue-50 hover:border-blue-200 font-semibold transition-all ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                 >
                   <i className={`fa-solid fa-rotate-right mr-1.5 ${loading ? 'animate-spin' : ''}`}></i>
                   Refresh Feed
                 </button>
             </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative max-w-2xl mx-auto mb-6">
            <input
              type="text"
              placeholder="Search specific topics (e.g. 'ISRO launch', 'Sensex today')..."
              className="w-full pl-12 pr-12 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all outline-none text-slate-800"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400"></i>
            
            {/* Voice Button */}
            {voiceSupported && (
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`absolute right-3 top-1/2 transform -translate-y-1/2 p-2 rounded-full transition-all ${
                  isListening ? 'text-red-500 animate-pulse bg-red-50' : 'text-slate-400 hover:text-blue-500'
                } ${permissionDenied ? 'opacity-50 cursor-not-allowed' : ''}`}
                disabled={permissionDenied}
                title={permissionDenied ? "Microphone access denied" : "Voice Search"}
              >
                <i className={`fa-solid ${isListening ? 'fa-microphone-slash' : 'fa-microphone'}`}></i>
              </button>
            )}
          </form>

          {/* Category Tabs */}
          <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`flex-shrink-0 flex items-center px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${
                  activeCategory === cat.id && !searchQuery
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-105'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <i className={`fa-solid ${cat.icon} mr-2`}></i>
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Loading State */}
        {loading && !deferredContent && (
          <div className="flex flex-col items-center justify-center py-20">
            <LoadingDots />
            <p className="mt-4 text-slate-500 font-medium">Curating your personalized news feed...</p>
          </div>
        )}

        {/* News Feed - Card Layout */}
        <div className="min-h-[300px]">
          <NewsArticleList 
            content={deferredContent} 
            streaming={loading}
            onArticleClick={(title, content) => setSelectedArticle({ title, content })}
          />
        </div>

        {/* Sources Footer for the Feed */}
        {groundingMetadata?.groundingChunks && (
           <div className="mt-8">
              <SourceChips sources={groundingMetadata.groundingChunks} />
           </div>
        )}
      </div>

      {/* Dedicated Article Modal */}
      {selectedArticle && (
        <ArticleModal
          title={selectedArticle.title}
          content={selectedArticle.content}
          sources={groundingMetadata?.groundingChunks}
          onClose={() => setSelectedArticle(null)}
        />
      )}
    </div>
  );
};

export default NewsFeed;