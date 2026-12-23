export interface Experience {
  company: string;
  title: string;
  dates: string;
  bullets: string[];
}

export interface Education {
  institution: string;
  degree: string;
  dates: string;
}

export interface UAEInfo {
  nationality: string;
  visaStatus: string;
  dob: string;
  maritalStatus?: string;
  drivingLicense: boolean;
  expectedSalaryAED: string;
}

export interface ResumeData {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedin?: string;
    portfolio?: string;
  };
  targetJob: {
    title: string;
    industry: string;
  };
  workHistory: Experience[];
  education: Education[];
  certifications: string[];
  skills: string[];
  languages: string[];
  uaeDetails: UAEInfo;
  summary: string;
}

export type ResumeSection = keyof ResumeData;

/* ------------------------------------------------------------------ */
/* Normalization: LLMs return loosely-shaped JSON. Coerce whatever the  */
/* model emits into the exact ResumeData schema so the UI never crashes */
/* on a missing `bullets` array or a `role` field instead of `title`.   */
/* ------------------------------------------------------------------ */

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (value == null) return [];
  return [value]; // single object/string → wrap
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((x): x is string => typeof x === 'string');
  if (typeof value === 'string') return [value];
  return [];
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function normalizeJob(value: unknown): Experience {
  const job = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;

  // bullets may come as strings, or as achievements: [{ description }]
  const direct = asStringArray(job.bullets);
  const fromAchievements = Array.isArray(job.achievements)
    ? job.achievements
        .map((a) => (a && typeof a === 'object' ? (a as Record<string, unknown>).description : a))
        .filter((x): x is string => typeof x === 'string')
    : [];
  const bullets = [...direct, ...fromAchievements].map((b) => b.trim()).filter(Boolean);

  const start = asString(job.startDate);
  const end = asString(job.endDate);
  const dates = asString(job.dates) || (start || end ? [start, end].filter(Boolean).join(' – ') : '');

  return {
    company: asString(job.company),
    title: asString(job.title) || asString(job.role),
    dates,
    bullets,
  };
}

function normalizeEdu(value: unknown): Education {
  const edu = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return {
    institution: asString(edu.institution) || asString(edu.school),
    degree: asString(edu.degree),
    dates: asString(edu.dates),
  };
}

/** Coerce a single section's value into the schema shape for that section. */
export function normalizeSection(section: ResumeSection, value: unknown): unknown {
  switch (section) {
    case 'workHistory':
      return asArray(value).map(normalizeJob);
    case 'education':
      return asArray(value).map(normalizeEdu);
    case 'skills':
    case 'certifications':
    case 'languages':
      return asStringArray(value);
    case 'summary':
      return asString(value);
    default:
      return value;
  }
}

/** Coerce a partial LLM `updatedData` object into schema-safe shape. */
export function normalizeResumeData(input: unknown): Partial<ResumeData> {
  if (!input || typeof input !== 'object') return {};
  const raw = input as Record<string, unknown>;
  const out: Partial<ResumeData> = {};

  if (raw.personalInfo && typeof raw.personalInfo === 'object') {
    const p = raw.personalInfo as Record<string, unknown>;
    out.personalInfo = {
      fullName: asString(p.fullName) || asString(p.name),
      email: asString(p.email),
      phone: asString(p.phone),
      location: asString(p.location),
      linkedin: asString(p.linkedin) || undefined,
      portfolio: asString(p.portfolio) || undefined,
    };
  }

  if (raw.targetJob && typeof raw.targetJob === 'object') {
    const t = raw.targetJob as Record<string, unknown>;
    out.targetJob = { title: asString(t.title), industry: asString(t.industry) };
  }

  if (raw.workHistory != null) out.workHistory = normalizeSection('workHistory', raw.workHistory) as Experience[];
  if (raw.education != null) out.education = normalizeSection('education', raw.education) as Education[];
  if (raw.certifications != null) out.certifications = normalizeSection('certifications', raw.certifications) as string[];
  if (raw.skills != null) out.skills = normalizeSection('skills', raw.skills) as string[];
  if (raw.languages != null) out.languages = normalizeSection('languages', raw.languages) as string[];
  if (raw.summary != null) out.summary = normalizeSection('summary', raw.summary) as string;

  if (raw.uaeDetails && typeof raw.uaeDetails === 'object') {
    const u = raw.uaeDetails as Record<string, unknown>;
    out.uaeDetails = {
      nationality: asString(u.nationality),
      visaStatus: asString(u.visaStatus),
      dob: asString(u.dob),
      maritalStatus: asString(u.maritalStatus) || undefined,
      drivingLicense: Boolean(u.drivingLicense),
      expectedSalaryAED: asString(u.expectedSalaryAED) || String(u.expectedSalaryAED ?? ''),
    };
  }

  return out;
}
