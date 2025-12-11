import React, { Suspense } from 'react';
// Lazy load Mermaid to improve initial load performance
const Mermaid = React.lazy(() => import('./Mermaid'));

interface MarkdownRendererProps {
  content: string;
}

// Sub-component for rendering standard markdown text (headers, lists, bold, images)
const StandardMarkdown: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];

  let currentList: React.ReactNode[] = [];
  let inList = false;

  const flushList = (key: number) => {
    if (inList && currentList.length > 0) {
      elements.push(<ul key={`list-${key}`} className="list-disc pl-5 mb-4 space-y-1">{[...currentList]}</ul>);
      currentList = [];
      inList = false;
    }
  };

  const processText = (text: string) => {
    // Split by image regex to handle images: ![Alt](Url)
    const imageParts = text.split(/(!\[.*?\]\(.*?\))/g);
    
    return imageParts.map((part, i) => {
        const imgMatch = part.match(/!\[(.*?)\]\((.*?)\)/);
        if (imgMatch) {
            return (
                <figure key={`img-${i}`} className="my-6">
                    <img 
                        src={imgMatch[2]} 
                        alt={imgMatch[1]} 
                        className="w-full h-auto max-h-[500px] object-cover rounded-xl shadow-md border border-slate-100 block" 
                        onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement?.style.setProperty('display', 'none'); }}
                        loading="lazy"
                    />
                    {imgMatch[1] && <figcaption className="text-center text-xs text-slate-500 mt-2 italic px-4">{imgMatch[1]}</figcaption>}
                </figure>
            );
        }
        
        // Process bold (**text**)
        const parts = part.split(/(\*\*.*?\*\*)/g);
        return parts.map((subPart, j) => {
            if (subPart.startsWith('**') && subPart.endsWith('**')) {
                return <strong key={`${i}-${j}`} className="font-semibold text-slate-900">{subPart.slice(2, -2)}</strong>;
            }
            return subPart;
        });
    });
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    
    // Headers
    if (trimmed.startsWith('### ')) {
      flushList(index);
      elements.push(<h3 key={index} className="text-lg font-bold text-slate-800 mt-6 mb-2">{trimmed.replace('### ', '')}</h3>);
    } else if (trimmed.startsWith('## ')) {
      flushList(index);
      elements.push(<h2 key={index} className="text-xl font-bold text-slate-800 mt-8 mb-3 border-b border-slate-100 pb-2">{trimmed.replace('## ', '')}</h2>);
    } else if (trimmed.startsWith('# ')) {
      flushList(index);
      elements.push(<h1 key={index} className="text-2xl font-bold text-slate-900 mt-8 mb-4">{trimmed.replace('# ', '')}</h1>);
    } 
    // Lists
    else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      inList = true;
      currentList.push(<li key={`li-${index}`} className="text-slate-700">{processText(trimmed.substring(2))}</li>);
    } 
    // Tables (Very basic rendering of pipes)
    else if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
       flushList(index);
       const cells = trimmed.split('|').filter(c => c).map(c => c.trim());
       const isHeader = index < lines.length - 1 && lines[index+1].trim().startsWith('|---');
       if (!lines[index-1]?.trim().startsWith('|')) { // Start of table
          // This is a naive table renderer, for complex tables we'd need a real parser.
          elements.push(
            <div key={index} className={`flex border-b border-slate-200 overflow-x-auto ${isHeader ? 'bg-slate-50 font-bold' : ''}`}>
               {cells.map((c, i) => <div key={i} className="flex-1 p-2 text-sm border-r border-slate-100 last:border-0 min-w-[100px]">{c}</div>)}
            </div>
          );
       } else if (!trimmed.startsWith('|---')) {
          elements.push(
            <div key={index} className="flex border-b border-slate-100 hover:bg-slate-50 overflow-x-auto">
               {cells.map((c, i) => <div key={i} className="flex-1 p-2 text-sm border-r border-slate-100 last:border-0 min-w-[100px]">{c}</div>)}
            </div>
          );
       }
    }
    // Empty lines
    else if (trimmed === '') {
      flushList(index);
    } 
    // Paragraphs
    else {
      flushList(index);
      // Don't render "table separator" lines
      if (!trimmed.startsWith('|---')) {
        elements.push(<div key={index} className="mb-3 text-slate-700 leading-relaxed">{processText(line)}</div>);
      }
    }
  });

  flushList(lines.length);

  return <>{elements}</>;
};

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  // block parser to separate code blocks (specifically mermaid) from text
  const blocks: { type: 'markdown' | 'mermaid' | 'code'; content: string }[] = [];
  
  const lines = content.split('\n');
  let currentChunk: string[] = [];
  let inCodeBlock = false;
  let blockType = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of block
        if (blockType === 'mermaid') {
          blocks.push({ type: 'mermaid', content: currentChunk.join('\n') });
        } else {
          blocks.push({ type: 'code', content: currentChunk.join('\n') });
        }
        currentChunk = [];
        inCodeBlock = false;
        blockType = '';
      } else {
        // Start of block
        if (currentChunk.length > 0) {
          blocks.push({ type: 'markdown', content: currentChunk.join('\n') });
          currentChunk = [];
        }
        inCodeBlock = true;
        blockType = line.trim().replace(/^```/, '').trim();
      }
    } else {
      currentChunk.push(line);
    }
  }
  
  // Flush remaining
  if (currentChunk.length > 0) {
    if (inCodeBlock) {
       // Open block at end? treat as code
       blocks.push({ type: 'code', content: currentChunk.join('\n') });
    } else {
       blocks.push({ type: 'markdown', content: currentChunk.join('\n') });
    }
  }

  return (
    <div className="markdown-content">
      {blocks.map((block, idx) => {
        if (block.type === 'mermaid') {
          return (
            <Suspense key={idx} fallback={
              <div className="w-full h-32 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center my-6">
                <div className="flex flex-col items-center">
                   <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                   <span className="text-xs text-slate-400 font-medium">Generating visualization...</span>
                </div>
              </div>
            }>
              <Mermaid chart={block.content} />
            </Suspense>
          );
        } else if (block.type === 'code') {
          return (
            <pre key={idx} className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm my-4">
              <code>{block.content}</code>
            </pre>
          );
        } else {
          return <StandardMarkdown key={idx} content={block.content} />;
        }
      })}
    </div>
  );
};

export default MarkdownRenderer;