import React, { useMemo } from 'react';
import MarkdownRenderer from './MarkdownRenderer';

interface Article {
  id: number;
  title: string;
  content: string;
  imageUrl?: string;
  summary?: string;
}

interface NewsArticleListProps {
  content: string;
  onArticleClick: (title: string, content: string) => void;
  streaming?: boolean;
}

const SkeletonCard = () => (
  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm h-full flex flex-col">
    <div className="h-48 bg-slate-200 animate-pulse"></div>
    <div className="p-5 flex-1 space-y-4">
      <div className="h-6 bg-slate-200 rounded w-3/4 animate-pulse"></div>
      <div className="space-y-2">
        <div className="h-4 bg-slate-200 rounded animate-pulse"></div>
        <div className="h-4 bg-slate-200 rounded animate-pulse"></div>
        <div className="h-4 bg-slate-200 rounded w-5/6 animate-pulse"></div>
      </div>
    </div>
  </div>
);

const NewsArticleList: React.FC<NewsArticleListProps> = ({ content, onArticleClick, streaming }) => {
  
  const { articles, preamble } = useMemo(() => {
    // Regex to split by level 3 headers (### Title)
    // We look for ### followed by text, capturing the title.
    // The capture group (^|\n) ensures we match start of line or string
    const parts = content.split(/(^|\n)###\s+/);
    
    const parsedArticles: Article[] = [];
    let extractedPreamble = '';
    
    // If we have content but no headers found (length 1), try Level 2 headers fallback
    // If that fails, treat everything as preamble/raw content
    if (parts.length === 1) {
       const partsL2 = content.split(/(^|\n)##\s+/);
       if (partsL2.length > 1) {
           // Handle Level 2 Headers fallback
           extractedPreamble = partsL2[0];
           for (let i = 1; i < partsL2.length; i += 3) {
             const title = partsL2[i+1]?.trim();
             const body = partsL2[i+2] || '';
             if (title) {
                const imgMatch = body.match(/!\[.*?\]\((.*?)\)/);
                parsedArticles.push({
                   id: i,
                   title,
                   content: `## ${title}\n${body}`,
                   imageUrl: imgMatch ? imgMatch[1] : undefined,
                   summary: body.replace(/!\[.*?\]\(.*?\)/g, '').replace(/(\*\*|__)(.*?)\1/g, '$2').slice(0, 150) + '...'
                });
             }
           }
       } else {
           // No headers found at all
           extractedPreamble = content;
       }
    } else {
        // Handle Level 3 Headers (Standard)
        extractedPreamble = parts[0];
        
        for (let i = 1; i < parts.length; i += 3) {
            const title = parts[i+1]?.trim(); // The captured group from regex
            const body = parts[i+2] || '';    // The content following the split
            
            if (title) {
                const imgMatch = body.match(/!\[.*?\]\((.*?)\)/);
                
                const cleanText = body
                    .replace(/!\[.*?\]\(.*?\)/g, '')
                    .replace(/(\*\*|__)(.*?)\1/g, '$2')
                    .replace(/(\*|_)(.*?)\1/g, '$2')
                    .trim();
                    
                parsedArticles.push({
                    id: i,
                    title,
                    content: `### ${title}\n${body}`,
                    imageUrl: imgMatch ? imgMatch[1] : undefined,
                    summary: cleanText.slice(0, 180) + (cleanText.length > 180 ? '...' : '')
                });
            }
        }
    }
    
    return { articles: parsedArticles, preamble: extractedPreamble };
  }, [content]);

  // Determine if we should show skeletons
  // We show skeletons if we are streaming AND:
  // 1. We have no articles yet (waiting for first generation)
  // 2. OR we have some articles, but the stream is active (showing we are fetching more)
  const showSkeletons = streaming;
  const skeletonCount = articles.length === 0 ? 4 : 1; // Show fewer skeletons if we already have content

  return (
    <div className="space-y-8">
        {/* Preamble / Intro Text */}
        {preamble.trim() && (
            <div className="prose prose-slate max-w-none bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <MarkdownRenderer content={preamble} />
            </div>
        )}

        {/* Articles Grid */}
        {(articles.length > 0 || showSkeletons) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {articles.map((article) => (
                    <div 
                        key={article.id} 
                        onClick={() => onArticleClick(article.title, article.content)}
                        className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all cursor-pointer flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500"
                    >
                        {article.imageUrl ? (
                            <div className="h-48 overflow-hidden bg-slate-100 relative">
                                <img 
                                    src={article.imageUrl} 
                                    alt={article.title}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    loading="lazy"
                                    onError={(e) => {e.currentTarget.style.display = 'none'}}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            </div>
                        ) : (
                             <div className="h-2 bg-gradient-to-r from-blue-400 to-indigo-500"></div>
                        )}
                        
                        <div className="p-5 flex flex-col flex-1">
                            <h3 className="text-lg font-bold text-slate-800 mb-2 group-hover:text-blue-600 transition-colors line-clamp-2">
                                {article.title}
                            </h3>
                            <p className="text-sm text-slate-500 mb-4 line-clamp-3 flex-1">
                                {article.summary}
                            </p>
                            <div className="flex items-center text-blue-600 font-medium text-sm mt-auto">
                                <span>Read Full Story</span>
                                <i className="fa-solid fa-arrow-right ml-2 text-xs transition-transform group-hover:translate-x-1"></i>
                            </div>
                        </div>
                    </div>
                ))}

                {/* Loading Skeletons */}
                {showSkeletons && Array.from({ length: skeletonCount }).map((_, idx) => (
                    <div key={`skeleton-${idx}`} className="animate-pulse">
                        <SkeletonCard />
                    </div>
                ))}
            </div>
        )}
    </div>
  );
};

export default NewsArticleList;