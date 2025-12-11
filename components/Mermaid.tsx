import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  fontFamily: 'Inter, sans-serif'
});

interface MermaidProps {
  chart: string;
}

const Mermaid: React.FC<MermaidProps> = ({ chart }) => {
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const idRef = useRef(`mermaid-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    const renderChart = async () => {
      if (!chart) return;
      setError(null);
      try {
        const { svg } = await mermaid.render(idRef.current, chart);
        setSvg(svg);
      } catch (err: any) {
        console.error("Mermaid rendering failed", err);
        setError("Failed to render chart: " + (err.message || "Unknown error"));
      }
    };
    renderChart();
  }, [chart]);

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-600 text-xs rounded border border-red-100 font-mono overflow-auto">
        {error}
        <pre className="mt-2 text-slate-500">{chart}</pre>
      </div>
    );
  }

  return (
    <div 
      className="mermaid-chart my-6 flex justify-center bg-white p-6 rounded-xl border border-slate-100 shadow-sm overflow-x-auto" 
      dangerouslySetInnerHTML={{ __html: svg }} 
    />
  );
};

export default Mermaid;