import React from 'react';
import MarkdownRenderer from './MarkdownRenderer';
import SourceChips from './SourceChips';
import { GroundingChunk } from '../types';

interface ArticleModalProps {
  title: string;
  content: string;
  sources?: GroundingChunk[];
  onClose: () => void;
}

const ArticleModal: React.FC<ArticleModalProps> = ({ title, content, sources, onClose }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-slate-800 truncate pr-4 max-w-[80%]">
            {title}
          </h2>
          <button 
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 custom-scrollbar">
          <article className="prose prose-slate prose-lg max-w-none mx-auto">
            {/* We strip the title from content if it's duplicated in the markdown header to avoid double titles */}
            <MarkdownRenderer content={content} />
          </article>
          
          <div className="mt-12 pt-8 border-t border-slate-100">
             <SourceChips sources={sources} />
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
           <button 
             onClick={onClose}
             className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium text-sm"
           >
             Close Article
           </button>
        </div>
      </div>
    </div>
  );
};

export default ArticleModal;