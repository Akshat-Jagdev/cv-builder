import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { saveAs } from 'file-saver';
import { ResumeData } from './schema';

export async function exportToDocx(data: Partial<ResumeData>) {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        // Header
        new Paragraph({
          text: data.personalInfo?.fullName || 'Full Name',
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: `${data.personalInfo?.email || ''} | ${data.personalInfo?.phone || ''} | ${data.personalInfo?.location || ''}`,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: data.personalInfo?.linkedin ? `LinkedIn: ${data.personalInfo.linkedin}` : '',
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: '' }),
        new Paragraph({
          children: [new TextRun({ text: '__________________________________________________________________________________________________', color: 'gray' })],
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: '' }),

        // Summary
        ...(data.summary ? [
          new Paragraph({ text: 'PROFESSIONAL SUMMARY', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: data.summary }),
          new Paragraph({ text: '' }),
        ] : []),

        // Experience
        ...(data.workHistory && data.workHistory.length > 0 ? [
          new Paragraph({ text: 'PROFESSIONAL EXPERIENCE', heading: HeadingLevel.HEADING_2 }),
          ...data.workHistory.flatMap(job => [
            new Paragraph({
              children: [
                new TextRun({ text: job.company, bold: true, size: 24 }),
                new TextRun({ text: `\t\t\t\t${job.dates}`, size: 20 }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({ text: job.title, italics: true, size: 22 }),
              ],
            }),
            ...job.bullets.map(bullet => new Paragraph({ indent: { left: 720 }, children: [new TextRun({ text: `• ${bullet}`, size: 20 })] })),
            new Paragraph({ text: '' }),
          ]),
        ] : []),

        // Education
        ...(data.education && data.education.length > 0 ? [
          new Paragraph({ text: 'EDUCATION', heading: HeadingLevel.HEADING_2 }),
          ...data.education.map(edu => [
            new Paragraph({
              children: [
                new TextRun({ text: edu.institution, bold: true, size: 24 }),
                new TextRun({ text: `\t\t\t\t${edu.dates}`, size: 20 }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({ text: edu.degree, italics: true, size: 22 }),
              ],
            }),
          ]).flat(),
        ] : []),

        // UAE Specifics
        ...(data.uaeDetails ? [
          new Paragraph({ text: 'ADDITIONAL INFORMATION (UAE)', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({
            children: [
              new TextRun({ text: `Nationality: ${data.uaeDetails.nationality}  `, bold: true }),
              new TextRun({ text: `Visa Status: ${data.uaeDetails.visaStatus}  `, bold: true }),
              new TextRun({ text: `DOB: ${data.uaeDetails.dob}`, bold: true }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Driving License: ${data.uaeDetails.drivingLicense ? 'Yes' : 'No'}  `, bold: true }),
              new TextRun({ text: `Expected Salary: ${data.uaeDetails.expectedSalaryAED} AED`, bold: true }),
            ],
          }),
          new Paragraph({ text: '' }),
        ] : []),
      ],
    }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, 'resume.docx');
}

export function exportToPdf() {
  window.print();
}
