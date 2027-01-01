export const SYLLABUS_CHAPTERS: Record<string, string[]> = {
  '9:Math': [
    'Number Systems',
    'Polynomials',
    'Coordinate Geometry',
    'Linear Equations in Two Variables',
    'Introduction to Euclid’s Geometry',
    'Lines and Angles',
    'Triangles',
    'Quadrilaterals',
    'Circles',
    'Heron’s Formula',
    'Surface Areas and Volumes',
    'Statistics',
  ],
  '10:Math': [
    'Real Numbers',
    'Polynomials',
    'Pair of Linear Equations in Two Variables',
    'Quadratic Equations',
    'Arithmetic Progressions',
    'Triangles',
    'Coordinate Geometry',
    'Introduction to Trigonometry',
    'Some Applications of Trigonometry',
    'Circles',
    'Areas Related to Circles',
    'Surface Areas and Volumes',
    'Statistics',
    'Probability',
  ],
  '11:Math': [
    'Sets',
    'Relations and Functions',
    'Trigonometric Functions',
    'Complex Numbers and Quadratic Equations',
    'Linear Inequalities',
    'Permutations and Combinations',
    'Binomial Theorem',
    'Sequences and Series',
    'Straight Lines',
    'Conic Sections',
    'Introduction to Three Dimensional Geometry',
    'Limits and Derivatives',
    'Statistics',
    'Probability',
  ],
  '12:Math': [
    'Relations and Functions',
    'Inverse Trigonometric Functions',
    'Matrices',
    'Determinants',
    'Continuity and Differentiability',
    'Application of Derivatives',
    'Integrals',
    'Application of Integrals',
    'Differential Equations',
    'Vector Algebra',
    'Three Dimensional Geometry',
    'Linear Programming',
    'Probability',
  ],
  '9:Science': [
    'Matter in Our Surroundings',
    'Is Matter Around Us Pure',
    'Atoms and Molecules',
    'Structure of the Atom',
    'The Fundamental Unit of Life',
    'Tissues',
    'Motion',
    'Force and Laws of Motion',
    'Gravitation',
    'Work and Energy',
    'Sound',
    'Improvement in Food Resources',
  ],
  '10:Science': [
    'Chemical Reactions and Equations',
    'Acids, Bases and Salts',
    'Metals and Non-metals',
    'Carbon and its Compounds',
    'Life Processes',
    'Control and Coordination',
    'How do Organisms Reproduce',
    'Heredity',
    'Light: Reflection and Refraction',
    'The Human Eye and the Colourful World',
    'Electricity',
    'Magnetic Effects of Electric Current',
    'Our Environment',
  ],
  '10:Social Science': [
    'The Rise of Nationalism in Europe',
    'Nationalism in India',
    'The Making of a Global World',
    'The Age of Industrialisation',
    'Print Culture and the Modern World',
    'Resources and Development',
    'Forest and Wildlife Resources',
    'Water Resources',
    'Agriculture',
    'Minerals and Energy Resources',
    'Manufacturing Industries',
    'Power Sharing',
    'Federalism',
    'Gender, Religion and Caste',
    'Political Parties',
    'Outcomes of Democracy',
    'Development',
    'Sectors of the Indian Economy',
    'Money and Credit',
    'Globalisation and the Indian Economy',
  ],
  '9:Social Science': [
    'The French Revolution',
    'Socialism in Europe and the Russian Revolution',
    'Nazism and the Rise of Hitler',
    'India – Size and Location',
    'Physical Features of India',
    'Population',
    'Constitutional Design',
    'Electoral Politics',
    'Working of Institutions',
    'Democratic Rights',
  ],
};

const SUBJECT_ALIASES: Array<{ pattern: RegExp; subject: string }> = [
  { pattern: /\b(mathematics|maths|math)\b/i, subject: 'Math' },
  { pattern: /\b(science|sci|physics|chemistry|biology)\b/i, subject: 'Science' },
  { pattern: /\b(social science|social studies|sst|history|geography|civics|economics)\b/i, subject: 'Social Science' },
  { pattern: /\b(english|eng)\b/i, subject: 'English' },
  { pattern: /\b(hindi|हिंदी)\b/i, subject: 'Hindi' },
];

export function normalizeSubject(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  for (const entry of SUBJECT_ALIASES) {
    if (entry.pattern.test(trimmed)) return entry.subject;
  }
  return null;
}

export function extractSubjectFromText(text: string): string | null {
  for (const entry of SUBJECT_ALIASES) {
    if (entry.pattern.test(text)) return entry.subject;
  }
  return null;
}

export function resolveChapterByNumber(
  classLevel: number,
  subject: string,
  chapterNumber: number,
): string | null {
  const key = `${classLevel}:${subject}`;
  const chapters = SYLLABUS_CHAPTERS[key];
  if (!chapters || chapterNumber < 1 || chapterNumber > chapters.length) return null;
  return chapters[chapterNumber - 1] ?? null;
}

export function getKnownChaptersForSubject(classLevel: number, subject: string): string[] {
  return SYLLABUS_CHAPTERS[`${classLevel}:${subject}`] ?? [];
}

/**
 * Extracts a plausible CBSE exam year (2005 through next year) from a source reference string.
 * Avoids matching paper codes like "30/2/1" or question numbers like "Q12".
 */
export function extractYearFromSourceRef(sourceRef: string, currentYear = new Date().getFullYear()): number | null {
  const matches = sourceRef.match(/\b(20\d{2})\b/g);
  if (!matches) return null;
  for (const match of matches) {
    const year = Number(match);
    if (Number.isInteger(year) && year >= 2005 && year <= currentYear + 1) {
      return year;
    }
  }
  return null;
}

export function parseClassLevel(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 9 && raw <= 12) return raw;
  if (typeof raw !== 'string') return null;
  const match = raw.match(/\b(9|10|11|12|IX|X|XI|XII)\b/i);
  if (!match) return null;
  const token = match[1]?.toUpperCase();
  if (token === 'IX' || token === '9') return 9;
  if (token === 'X' || token === '10') return 10;
  if (token === 'XI' || token === '11') return 11;
  if (token === 'XII' || token === '12') return 12;
  return null;
}

/**
 * Strictly detects an explicit class/grade reference in natural-language text
 * (e.g. "Class 12", "Grade 9", "Std 10", "Class X", "12th board") so numbers
 * like "10 questions", "Chapter 12", or "80 marks" are never misread as a class.
 */
export function detectExplicitClassLevel(text: string): number | null {
  const explicitMatch = text.match(/\b(?:class|grade|std\.?|standard)\s*(9|10|11|12|IX|X|XI|XII)\b/i);
  if (explicitMatch?.[1]) return parseClassLevel(explicitMatch[1]);

  const ordinalMatch = text.match(/\b(9|10|11|12)(?:th)\s*(?:class|grade|std\.?|board|cbse|math(?:ematics|s)?|science|english|hindi|social|paper|syllabus|questions?|exams?)\b/i);
  if (ordinalMatch?.[1]) return Number(ordinalMatch[1]);

  return null;
}
