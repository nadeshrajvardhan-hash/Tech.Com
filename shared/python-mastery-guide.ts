import { PYTHON_GUIDE_PART_1 } from './python-guide-part1.ts';
import { PYTHON_GUIDE_PART_2 } from './python-guide-part2.ts';
import { PYTHON_GUIDE_PART_3 } from './python-guide-part3.ts';
import type { GuideChapterEntry, GuideDifficulty, GuideTopicEntry } from './python-guide-types.ts';

export type { GuideChapterEntry, GuideDifficulty, GuideTopicEntry };

export const PYTHON_MASTERY_GUIDE_CHAPTERS: GuideChapterEntry[] = [
  ...PYTHON_GUIDE_PART_1,
  ...PYTHON_GUIDE_PART_2,
  ...PYTHON_GUIDE_PART_3,
];

export const PYTHON_MASTERY_GUIDE_TOTAL_TOPICS = PYTHON_MASTERY_GUIDE_CHAPTERS.reduce(
  (sum, ch) => sum + ch.topics.length,
  0
);

/**
 * Generates a clean Markdown Subject Document matching the exact chapter & topic
 * hierarchy of Python_Mastery_Guide_e26dc9ad.pdf, ready to persist in Firestore
 * via Subject Docs (Cloud DB) or edit directly.
 */
export function buildPythonMasteryGuideMarkdown(): string {
  const sections: string[] = [];
  for (const ch of PYTHON_MASTERY_GUIDE_CHAPTERS) {
    sections.push(`# Chapter ${ch.title}`);
    for (const topic of ch.topics) {
      const notesBody = topic.notes.join('\n\n');
      sections.push(
        `## ${topic.title}\n${notesBody}\n\n\`\`\`python\n${topic.code}\n\`\`\``
      );
    }
  }
  return sections.join('\n\n').slice(0, 118000);
}
