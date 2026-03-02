export type ContactFields = {
  name: string;
  email: string;
  phone: string;
  linkedin: string;
  city: string;
};

export type ExperienceEntry = {
  role: string;
  company: string;
  period: string;
  bullets: string[];
};

export type EducationEntry = {
  school: string;
  degree: string;
  period: string;
  details?: string;
};

export type HarvardCv = {
  header: ContactFields;
  education: EducationEntry[];
  experience: ExperienceEntry[];
  leadership: string[];
  skills: string[];
};

export type GenerationOutput = {
  harvardCv: HarvardCv;
  harvardText: string;
  shortSummary: string;
  linkedInAbout: string;
};
