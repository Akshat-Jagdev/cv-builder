'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ResumeData } from '@/lib/schema';
import { RESUME_STORAGE_KEY, MESSAGES_STORAGE_KEY, loadJson, saveJson } from '@/lib/storage';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const INITIAL_MESSAGE: Message = {
  role: 'assistant',
  content: 'Hello! I am your UAE Resume Expert. Let\'s build a high-impact CV. To start, what is your full name, email, and phone number?',
};

export default function ChatInterface({ onDataUpdate }: { onDataUpdate: (data: ResumeData) => void }) {
  // Restore the conversation + collected data from localStorage so a refresh
  // never makes the user re-enter anything.
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = loadJson<Message[]>(MESSAGES_STORAGE_KEY, []);
    return Array.isArray(saved) && saved.length > 0 ? saved : [INITIAL_MESSAGE];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resumeData, setResumeData] = useState<Partial<ResumeData>>(() =>
    loadJson<Partial<ResumeData>>(RESUME_STORAGE_KEY, {}),
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveJson(MESSAGES_STORAGE_KEY, messages);
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120_000); // guard against a hung route

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [...messages, userMsg],
          currentResumeData: resumeData,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || `Server responded with ${response.status}`);
      }

      setMessages(prev => [...prev, { role: 'assistant', content: data.message }]);

      if (data.updatedData) {
        const newData = { ...resumeData, ...data.updatedData };
        setResumeData(newData);
        onDataUpdate(newData as ResumeData);
      }
    } catch (err) {
      const detail = err instanceof Error && err.name === 'AbortError'
        ? 'The request timed out — Ollama may be busy. Please try again.'
        : err instanceof Error && err.message ? err.message : 'Unknown error';
      setMessages(prev => [...prev, { role: 'assistant', content: `Sorry, I encountered an error: ${detail}` }]);
    } finally {
      clearTimeout(timer);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[600px] w-full max-w-2xl border rounded-lg bg-white shadow-sm">
      <div className="p-4 border-b bg-gray-50 font-semibold text-gray-700">
        Resume Data Collection
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-lg ${
              m.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-100 text-gray-800 rounded-bl-none'
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-800 p-3 rounded-lg rounded-bl-none animate-pulse">
              Thinking...
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t flex gap-2">
        <input
          className="flex-1 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type your answer..."
        />
        <button
          onClick={sendMessage}
          disabled={isLoading}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-300 transition-colors"
        >
          Send
        </button>
      </div>
    </div>
  );
}
