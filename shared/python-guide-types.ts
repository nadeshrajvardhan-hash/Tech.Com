export type GuideDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface GuideTopicEntry {
  id: string;
  section?: string;
  title: string;
  summary: string;
  notes: string[];
  code: string;
  codeCaption?: string;
  environmentNote?: string;
}

export interface GuideChapterEntry {
  id: string;
  number: number;
  title: string;
  description: string;
  level: GuideDifficulty;
  topics: GuideTopicEntry[];
}
