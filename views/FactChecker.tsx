import React, { useState, useEffect } from 'react';
import { generateWithGrounding } from '../services/geminiService';
import { GroundingChunk } from '../types';
import SourceChips from '../components/SourceChips';
import MarkdownRenderer from '../components/MarkdownRenderer';
import LoadingDots from '../components/LoadingDots';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface FactCheckerProps {
  onSearchNews?: (query: string) => void;
}

const FactChecker: React.FC<FactCheckerProps> = ({ onSearchNews }) => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [sources, setSources] = useState<GroundingChunk[] | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Voice Search Hook
  const { isListening, text: voiceText, startListening, stopListening, isSupported: voiceSupported, permissionDenied } = useSpeechRecognition();

  useEffect(() => {
    if (voiceText) {
      setQuery(voiceText);
    }
  }, [voiceText]);

  const handleFactCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);
    setSources(undefined);
    setHasSearched(true);

    try {
      const prompt = `Fact check this claim: "${query}". 
      If it is true, say "True" confidently and explain why. 
      If it is false, say "False" or "Misleading" and explain why. 
      If it is unverified or complex, explain the nuance. 
      ALWAYS use the googleSearch tool to verify. Cite your sources clearly.
      If the claim involves a process, timeline, or statistical data that disproves/proves it, generate a Mermaid chart to visualize it.
      CRITICAL: When generating Mermaid diagrams, ALWAYS wrap node labels and keys in double quotes (e.g. A["Label Text"], "Key": Value) to prevent syntax errors with special characters.
      CRITICAL: For Mermaid Pie Charts, ensure ALL values are POSITIVE. Do NOT use negative numbers. Use a Bar Chart for deficits.`;

      const response = await generateWithGrounding(
        prompt, 
        "You are a rigorous professional fact-checker. You use visual aids (Mermaid charts) when helpful to explain complex verifications. IMPORTANT: Always wrap Mermaid node labels in double quotes (e.g. A[\"Label\"]) to avoid syntax errors. Never use negative values in Pie charts."
      );
      setResult(response.text);
      setSources(response.groundingMetadata?.groundingChunks);
    } catch (error: any) {
      const msg = error.message?.includes("High traffic") 
        ? "Service is currently busy (Quota Exceeded). Please try again in 30 seconds."
        : "Unable to verify at this time. Please check your connection or try again later.";
      setResult(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-slate-900">AI Fact Checker</h2>
        <p className="text-slate-50 mt-2">Enter a claim, rumor, or statement below to verify it against real-time web sources.</p>
      </div>

      <div className="bg-white p-2 rounded-2xl shadow-lg border border-slate-200 mb-8 transition-shadow hover:shadow-xl focus-within:shadow-2xl focus-within:border-blue-400">
        <form onSubmit={handleFactCheck} className="flex items-center">
          <i className="fa-solid fa-magnifying-glass text-slate-400 ml-4 text-lg"></i>
          <input
            type="text"
            className="flex-1 p-4 bg-transparent outline-none text-lg text-slate-800 placeholder-slate-400"
            placeholder="e.g. 'The Eiffel Tower grows taller in summer...'"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {voiceSupported && (
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`p-3 mr-2 rounded-full transition-all ${
                isListening 
                  ? 'bg-red-100 text-red-500 animate-pulse' 
                  : permissionDenied
                    ? 'text-red-400 opacity-50 cursor-not-allowed'
                    : 'text-slate-400 hover:text-blue-500 hover:bg-slate-100'
              }`}
              title={permissionDenied ? "Microphone access denied" : "Voice Input"}
              disabled={permissionDenied}
            >
              <i className={`fa-solid ${isListening ? 'fa-microphone-slash' : 'fa-microphone'} text-lg`}></i>
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className={`mr-2 px-6 py-2.5 rounded-xl font-medium text-white transition-all ${
              loading || !query.trim() ? 'bg-slate-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'
            }`}
          >
            {loading ? 'Verifying...' : 'Check'}
          </button>
        </form>
        {permissionDenied && <p className="text-center text-[10px] text-red-500 pb-2">Microphone access denied. Check permissions.</p>}
      </div>

      {/* Results Area */}
      {(hasSearched || loading) && (
        <div className={`transition-all duration-500 ${loading ? 'opacity-70' : 'opacity-100'}`}>
          {loading ? (
             <div className="flex flex-col items-center justify-center py-12">
               <LoadingDots />
               <p className="mt-4 text-slate-500 font-medium">Cross-referencing reliable sources...</p>
             </div>
          ) : (
            <div className="bg-white rounded-xl shadow-md border border-slate-100 overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center mr-3 text-blue-600">
                    <i className="fa-solid fa-shield-halved"></i>
                  </div>
                  <h3 className="font-semibold text-slate-800">Verdict</h3>
                </div>
                
                {/* Copy to Feed Button */}
                {onSearchNews && (
                  <button 
                    onClick={() => onSearchNews(query)}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    <i className="fa-solid fa-newspaper mr-2"></i>
                    View Related News
                  </button>
                )}
              </div>
              <div className="p-6 md:p-8">
                {result && <MarkdownRenderer content={result} />}
                <SourceChips sources={sources} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FactChecker;