import { ContactFields, EducationEntry, ExperienceEntry, GenerationOutput, HarvardCv } from "@/lib/cv-types";

const sectionPattern = /(education|experience|work experience|skills|projects|leadership|activities|summary)/i;

const IMPACT_VERBS = [
  "Led",
  "Built",
  "Improved",
  "Optimized",
  "Managed",
  "Developed",
  "Delivered",
  "Increased",
  "Reduced"
];

function splitLines(raw: string): string[] {
  return raw
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function detectContact(raw: string, fallback: ContactFields): ContactFields {
  const email = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? fallback.email;
  const phone = raw.match(/(\+?\d[\d\s().-]{7,}\d)/)?.[0] ?? fallback.phone;
  const linkedin = raw.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s]+/i)?.[0] ?? fallback.linkedin;

  let name = fallback.name;
  const firstLine = splitLines(raw)[0] ?? "";
  if (firstLine && !sectionPattern.test(firstLine) && firstLine.split(" ").length <= 5) {
    name = fallback.name || firstLine;
  }

  return { ...fallback, email, phone, linkedin, name };
}

function sectionize(raw: string): Record<string, string[]> {
  const lines = splitLines(raw);
  const sections: Record<string, string[]> = {
    education: [],
    experience: [],
    leadership: [],
    skills: []
  };

  let current: keyof typeof sections = "experience";

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.includes("education")) current = "education";
    else if (lower.includes("experience") || lower.includes("work")) current = "experience";
    else if (lower.includes("leadership") || lower.includes("activities") || lower.includes("volunteer")) {
      current = "leadership";
    } else if (lower.includes("skill") || lower.includes("tools") || lower.includes("tech")) current = "skills";
    else sections[current].push(line);
  }

  return sections;
}

function sentencesFromBlock(block: string[]): string[] {
  return block
    .join(" ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30);
}

function toImpactBullet(text: string, index: number): string {
  const cleaned = text.replace(/^[-•]\s*/, "").trim();
  if (/\d+[%$]?/.test(cleaned)) return cleaned;
  const verb = IMPACT_VERBS[index % IMPACT_VERBS.length];
  return `${verb} ${cleaned.charAt(0).toLowerCase()}${cleaned.slice(1)} (impact: increased X by __%).`;
}

function parseExperience(lines: string[]): ExperienceEntry[] {
  const chunks = lines.join("\n").split(/\n(?=[A-Z].{2,40}\s\|\s|[A-Z].{2,40},\s\d{4})/g);
  const entries: ExperienceEntry[] = [];

  for (const chunk of chunks) {
    const rowLines = splitLines(chunk);
    if (!rowLines.length) continue;
    const header = rowLines[0];
    const [rolePart, companyPart] = header.split("|").map((s) => s?.trim());
    const role = rolePart || "Role";
    const company = companyPart || "Company";
    const periodMatch = chunk.match(/(20\d{2}\s*[-–]\s*(?:20\d{2}|Present|Actualidad))/i)?.[0] ?? "";
    const bulletSource = sentencesFromBlock(rowLines.slice(1)).slice(0, 5);
    const bullets = bulletSource.length
      ? bulletSource.map((b, idx) => `• ${toImpactBullet(b, idx)}`)
      : ["• Delivered measurable outcomes and cross-functional execution (impact: increased X by __%)."];
    entries.push({ role, company, period: periodMatch, bullets: bullets.slice(0, 5) });
  }

  return entries.slice(0, 2);
}

function parseEducation(lines: string[]): EducationEntry[] {
  const entries: EducationEntry[] = [];
  const raw = lines.join("\n").split("\n");
  for (const line of raw) {
    if (line.length < 8) continue;
    const year = line.match(/(19|20)\d{2}/)?.[0] ?? "";
    const parts = line.split("-").map((p) => p.trim());
    entries.push({
      school: parts[0] || line,
      degree: parts[1] || "Degree",
      period: year
    });
  }
  return entries.slice(0, 2);
}

function parseSkills(lines: string[]): string[] {
  return lines
    .join(",")
    .split(/,|\||;/)
    .map((skill) => skill.trim())
    .filter((skill) => skill.length > 1)
    .slice(0, 14);
}

function buildHarvardText(cv: HarvardCv): string {
  const header = `${cv.header.name}\n${cv.header.email} | ${cv.header.phone} | ${cv.header.linkedin} | ${cv.header.city}`;
  const education = cv.education
    .map((e) => `${e.school} — ${e.degree}${e.period ? ` (${e.period})` : ""}`)
    .join("\n");
  const exp = cv.experience
    .map((e) => `${e.role}, ${e.company}${e.period ? ` | ${e.period}` : ""}\n${e.bullets.join("\n")}`)
    .join("\n");
  const leadership = cv.leadership.length ? cv.leadership.map((item) => `• ${item}`).join("\n") : "• Optional section — add leadership examples.";
  const skills = cv.skills.join(" • ");
  return `${header}\n\nEDUCATION\n${education}\n\nEXPERIENCE\n${exp}\n\nLEADERSHIP & ACTIVITIES\n${leadership}\n\nSKILLS\n${skills}`;
}

function limit(input: string, n: number): string {
  return input.length <= n ? input : `${input.slice(0, n - 1).trimEnd()}…`;
}

export function generateWithRules(rawCv: string, contact: ContactFields): GenerationOutput {
  const sections = sectionize(rawCv);
  const header = detectContact(rawCv, contact);
  const education = parseEducation(sections.education);
  const experience = parseExperience(sections.experience);
  const leadership = sections.leadership.slice(0, 4);
  const skills = parseSkills(sections.skills);

  const harvardCv: HarvardCv = {
    header,
    education: education.length ? education : [{ school: "University", degree: "Degree", period: "" }],
    experience: experience.length ? experience : [{ role: "Role", company: "Company", period: "", bullets: ["• Improved process efficiency (impact: increased X by __%)."] }],
    leadership,
    skills: skills.length ? skills : ["Communication", "Leadership", "Analytical Thinking"]
  };

  const harvardText = buildHarvardText(harvardCv);
  const shortSummary = limit(
    `${header.name || "Candidate"} with experience in ${harvardCv.skills.slice(0, 3).join(", " )}. Built impact-oriented results and cross-functional execution in fast-paced environments.`,
    200
  );
  const linkedInAbout = limit(
    `I am ${header.name || "a results-driven professional"}, focused on building measurable outcomes through structured execution and collaboration. My experience includes ${harvardCv.experience
      .map((e) => `${e.role} at ${e.company}`)
      .join("; ")}. I work with ${harvardCv.skills.slice(0, 8).join(", ")} and prioritize data-informed decisions, stakeholder alignment, and continuous improvement. Open to connecting with teams solving meaningful problems at scale.`,
    2600
  );

  return { harvardCv, harvardText: limit(harvardText, 5000), shortSummary, linkedInAbout };
}
