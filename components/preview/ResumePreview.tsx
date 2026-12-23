'use client';

import React, { useState } from 'react';
import { ResumeData } from '@/lib/schema';
import SectionWrapper from './SectionWrapper';

interface ResumePreviewProps {
  data: Partial<ResumeData>;
  setResumeData: React.Dispatch<React.SetStateAction<Partial<ResumeData>>>;
}

export default function ResumePreview({ data, setResumeData }: ResumePreviewProps) {
  const [regeneratingSection, setRegeneratingSection] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRegenerate = async (sectionId: string) => {
    setRegeneratingSection(sectionId);
    setError(null);
    try {
      const sectionKey = sectionId as keyof ResumeData;
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: sectionId,
          content: data[sectionKey],
          targetJob: data.targetJob,
          fullData: data,
        }),
      });

      const result = await response.json();
      if (result.success) {
        setResumeData(prev => ({
          ...prev,
          [sectionKey]: result.data,
        }));
      } else {
        setError('Failed to regenerate section: ' + result.error);
      }
    } catch (error) {
      setError('Error during regeneration: ' + error);
    } finally {
      setRegeneratingSection(null);
    }
  };

  if (!data.personalInfo?.fullName) {
    return (
      <div className="p-8 text-center text-gray-500">
        Please provide your information in the chat to generate a preview.
      </div>
    );
  }

  return (
    <div className="bg-white shadow-2xl my-8 p-2 relative">
      {regeneratingSection && (
        <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
          <div className="bg-white p-4 rounded-lg shadow-md animate-bounce font-bold text-blue-600">
            ✨ Polishing {regeneratingSection}...
          </div>
        </div>
      )}
      {error && (
        <div className="absolute top-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded shadow-md z-20 flex items-center gap-2">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="font-bold hover:text-red-900">×</button>
        </div>
      )}
      <style jsx global>{` @import url('/styles/resume-ats.css'); `}</style>
      <div className="resume-container">

        <div className="resume-header">
          <div className="photo-placeholder">
            Professional<br/>Photo Here
          </div>
          <div className="resume-name">{data.personalInfo.fullName}</div>
          <div className="resume-contact">
            {data.personalInfo.email} | {data.personalInfo.phone} | {data.personalInfo.location}
            {data.personalInfo.linkedin && ` | LinkedIn: ${data.personalInfo.linkedin}`}
          </div>
        </div>

        {data.summary && (
          <SectionWrapper title="Professional Summary" sectionId="summary" onRegenerate={handleRegenerate}>
            <div className="resume-bullets" style={{ listStyle: 'none', marginLeft: 0 }}>
              <p className="text-sm">{data.summary}</p>
            </div>
          </SectionWrapper>
        )}

        {data.workHistory && data.workHistory.length > 0 && (
          <SectionWrapper title="Professional Experience" sectionId="workHistory" onRegenerate={handleRegenerate}>
            {data.workHistory.map((job, i) => (
              <div key={i} className="resume-item">
                <div className="resume-item-header">
                  <span>{job.company}</span>
                  <span>{job.dates}</span>
                </div>
                <div className="resume-item-subheader">
                  <span>{job.title}</span>
                </div>
                <ul className="resume-bullets">
                  {(job.bullets || []).map((bullet, bi) => (
                    <li key={bi}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </SectionWrapper>
        )}

        {data.education && data.education.length > 0 && (
          <SectionWrapper title="Education" sectionId="education" onRegenerate={handleRegenerate}>
            {data.education.map((edu, i) => (
              <div key={i} className="resume-item">
                <div className="resume-item-header">
                  <span>{edu.institution}</span>
                  <span>{edu.dates}</span>
                </div>
                <div className="resume-item-subheader">
                  <span>{edu.degree}</span>
                </div>
              </div>
            ))}
          </SectionWrapper>
        )}

        <SectionWrapper title="Skills & Certifications" sectionId="skills" onRegenerate={handleRegenerate}>
          <div className="resume-bullets" style={{ listStyle: 'none', marginLeft: 0, fontSize: '10pt' }}>
            <p><strong>Skills:</strong> {data.skills?.join(', ')}</p>
            <p><strong>Certifications:</strong> {data.certifications?.join(', ')}</p>
            <p><strong>Languages:</strong> {data.languages?.join(', ')}</p>
          </div>
        </SectionWrapper>

        {data.uaeDetails && (
          <SectionWrapper title="Additional Information (UAE)" sectionId="uaeDetails" onRegenerate={handleRegenerate}>
            <div className="uae-details-grid">
              <div className="uae-detail-item">
                <span className="uae-detail-label">Nationality:</span>
                <span>{data.uaeDetails.nationality}</span>
              </div>
              <div className="uae-detail-item">
                <span className="uae-detail-label">Visa Status:</span>
                <span>{data.uaeDetails.visaStatus}</span>
              </div>
              <div className="uae-detail-item">
                <span className="uae-detail-label">Date of Birth:</span>
                <span>{data.uaeDetails.dob}</span>
              </div>
              <div className="uae-detail-item">
                <span className="uae-detail-label">Driving License:</span>
                <span>{data.uaeDetails.drivingLicense ? 'Yes' : 'No'}</span>
              </div>
              <div className="uae-detail-item">
                <span className="uae-detail-label">Expected Salary:</span>
                <span>{data.uaeDetails.expectedSalaryAED} AED</span>
              </div>
              {data.uaeDetails.maritalStatus && (
                <div className="uae-detail-item">
                  <span className="uae-detail-label">Marital Status:</span>
                  <span>{data.uaeDetails.maritalStatus}</span>
                </div>
              )}
            </div>
          </SectionWrapper>
        )}
      </div>
    </div>
  );
}
