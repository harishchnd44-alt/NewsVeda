import React from 'react';
import { GroundingChunk } from '../types';

interface SourceChipsProps {
  sources?: GroundingChunk[];
}

const SourceChips: React.FC<SourceChipsProps> = ({ sources }) => {
  if (!sources || sources.length === 0) return null;

  // Deduplicate sources based on URI
  const uniqueSources = sources.filter((source, index, self) =>
    index === self.findIndex((t) => (
      t.web?.uri === source.web?.uri
    ))
  );

  return (
    <div className="mt-6 pt-4 border-t border-slate-100">
      <p className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider flex items-center">
        <i className="fa-solid fa-check-circle mr-1.5 text-blue-500"></i> Verified Sources
      </p>
      <div className="flex flex-wrap gap-2">
        {uniqueSources.map((source, idx) => {
          if (!source.web) return null;
          let hostname = '';
          try {
             hostname = new URL(source.web.uri).hostname;
          } catch(e) {
             hostname = 'Source';
          }
          
          return (
            <a
              key={idx}
              href={source.web.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:shadow-sm hover:border-blue-200 transition-all border border-slate-200 truncate max-w-[220px]"
              title={source.web.title}
            >
              {/* Favicon */}
              <img 
                src={`https://www.google.com/s2/favicons?domain=${hostname}&sz=32`}
                alt=""
                className="w-3.5 h-3.5 mr-2 opacity-80 group-hover:opacity-100 rounded-sm"
                onError={(e) => {e.currentTarget.style.display = 'none'}}
              />
              <span className="truncate">{source.web.title || hostname}</span>
              <i className="fa-solid fa-arrow-up-right-from-square ml-1.5 text-[10px] opacity-0 group-hover:opacity-50 transition-opacity"></i>
            </a>
          );
        })}
      </div>
    </div>
  );
};

export default SourceChips;