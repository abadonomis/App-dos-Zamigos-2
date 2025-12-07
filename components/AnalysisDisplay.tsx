import React from 'react';

interface AnalysisDisplayProps {
  title: string;
  content: string;
}

const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ title, content }) => {
  // Simple markdown-to-html converter for basic formatting
  // In a production app, use 'react-markdown'
  const formatContent = (text: string) => {
    return text.split('\n').map((line, index) => {
      // Headers
      if (line.startsWith('## ')) return <h3 key={index} className="text-lg font-bold mt-4 mb-2 text-gray-800">{line.replace('## ', '')}</h3>;
      if (line.startsWith('**') && line.endsWith('**')) return <p key={index} className="font-bold mt-2 mb-1 text-gray-800">{line.replace(/\*\*/g, '')}</p>;
      // Bullet points
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        return (
          <li key={index} className="ml-4 mb-1 text-gray-600 list-disc">
            {line.replace(/^[\*\-]\s/, '')}
          </li>
        );
      }
      // Empty lines
      if (line.trim() === '') return <div key={index} className="h-2"></div>;
      
      // Standard paragraph
      return <p key={index} className="mb-1 text-gray-600 leading-relaxed">{line}</p>;
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-fade-in-up">
      <div className="bg-indigo-50 px-6 py-4 border-b border-indigo-100 flex items-center justify-between">
        <h3 className="font-semibold text-indigo-900 flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          {title}
        </h3>
        <span className="text-xs font-medium bg-indigo-200 text-indigo-800 py-1 px-2 rounded-full">Gemini 2.5 Flash</span>
      </div>
      <div className="p-6">
        <div className="prose prose-indigo max-w-none">
          {formatContent(content)}
        </div>
      </div>
    </div>
  );
};

export default AnalysisDisplay;