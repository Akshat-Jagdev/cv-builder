'use client';

import React, { useState, useEffect } from 'react';
import ChatInterface from '@/components/chat/ChatInterface';
import ResumePreview from '@/components/preview/ResumePreview';
import { ResumeData } from '@/lib/schema';
import { exportToDocx, exportToPdf } from '@/lib/export-utils';
import { RESUME_STORAGE_KEY, loadJson, saveJson, clearStoredData } from '@/lib/storage';



export default function Home() {
  // Restore the interview from localStorage so a refresh never loses progress.
  const [resumeData, setResumeData] = useState<Partial<ResumeData>>(() =>
    loadJson<Partial<ResumeData>>(RESUME_STORAGE_KEY, {}),
  );
  const [view, setView] = useState<'chat' | 'preview'>('chat');

  useEffect(() => {
    saveJson(RESUME_STORAGE_KEY, resumeData);
  }, [resumeData]);

  const handleReset = () => {
    if (window.confirm('Clear all collected resume data and start over?')) {
      clearStoredData();
      setResumeData({});
      setView('chat');
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 p-8 flex flex-col items-center">
      <div className="w-full max-w-5xl flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">UAE CV Builder</h1>
        <div className="flex gap-4">
          <button
            onClick={() => setView('chat')}
            className={`px-4 py-2 rounded-md ${view === 'chat' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border'}`}
          >
            Chat
          </button>
          <button
            onClick={() => setView('preview')}
            className={`px-4 py-2 rounded-md ${view === 'preview' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border'}`}
          >
            Preview
          </button>
          {view === 'preview' && (
            <div className="flex gap-2 ml-4 border-l pl-4">
              <button
                onClick={() => exportToPdf()}
                className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition-colors"
              >
                PDF
              </button>
              <button
                onClick={() => exportToDocx(resumeData)}
                className="bg-blue-800 text-white px-3 py-1 rounded text-sm hover:bg-blue-900 transition-colors"
              >
                DOCX
              </button>
            </div>
          )}
          <button
            onClick={handleReset}
            className="px-3 py-1 rounded text-sm text-gray-500 border border-gray-300 hover:bg-gray-200 transition-colors"
            title="Clear saved data and start over"
          >
            Reset
          </button>
        </div>

      </div>

      {view === 'chat' ? (
        <ChatInterface onDataUpdate={(data) => setResumeData(data)} />
      ) : (
        <ResumePreview data={resumeData} setResumeData={setResumeData} />
      )}



      {/* Debugging State Viewer */}
      <div className="mt-12 w-full max-w-5xl p-4 bg-gray-800 text-green-400 rounded-lg font-mono text-xs overflow-auto max-h-64">
        <div className="mb-2 text-gray-400 uppercase font-bold">Current Collected State:</div>
        <pre>{JSON.stringify(resumeData, null, 2)}</pre>
      </div>
    </main>
  );
}
