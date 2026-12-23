'use client';

import React, { useState } from 'react';

interface SectionWrapperProps {
  title: string;
  sectionId: string;
  children: React.ReactNode;
  onRegenerate: (sectionId: string) => Promise<void>;
}

export default function SectionWrapper({ title, sectionId, children, onRegenerate }: SectionWrapperProps) {
  const [isRegenerating, setIsRegenerating] = useState(false);

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      await onRegenerate(sectionId);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div className="relative group border-l-4 border-transparent hover:border-blue-400 pl-2 transition-all">
      <div className="flex justify-between items-center mb-2">
        <div className="resume-section-title">{title}</div>
        <button
          onClick={handleRegenerate}
          disabled={isRegenerating}
          className="opacity-0 group-hover:opacity-100 text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-200 hover:bg-blue-100 transition-all disabled:bg-gray-100"
        >
          {isRegenerating ? '✨ Improving...' : '✨ Regenerate'}
        </button>
      </div>
      <div>{children}</div>
    </div>
  );
}
