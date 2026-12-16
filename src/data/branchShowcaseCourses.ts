import type { Course } from '../types';
import { SHOWCASE_COURSE_SEEDS } from '../../shared/branch-showcase-courses';

export const BRANCH_SHOWCASE_COURSES: Course[] = SHOWCASE_COURSE_SEEDS.map((seed) => ({
  id: seed.id,
  slug: seed.id,
  title: seed.title,
  shortDescription: seed.shortDescription,
  description: seed.description,
  category: seed.branch,
  technology: seed.technology,
  difficulty: seed.difficulty,
  durationHours: seed.durationHours,
  plannedDurationHours: seed.plannedDurationHours,
  plannedTopics: seed.plannedTopics,
  image: seed.image,
  instructor: {
    name: seed.instructorName,
    role: seed.instructorRole,
    bio: `${seed.instructorRole} at tech.com specializing in ${seed.branch} core engineering skills.`,
  },
  enrollmentCount: 0,
  rating: 0,
  isNew: true,
  isShowcase: true,
  accentColor: '#B91C1C',
  learningOutcomes: seed.learningOutcomes,
  prerequisites: seed.prerequisites,
  skills: seed.skills,
  faq: [
    {
      q: `Which engineering branch is ${seed.title} part of?`,
      a: `This core skill belongs to the ${seed.branch} branch track on tech.com.`,
    },
    {
      q: 'What is included right now, and what is coming next?',
      a: `You can launch the 10-minute interactive preview lab and AI Teacher right now. The full ${seed.plannedTopics.length}-chapter syllabus (${seed.plannedDurationHours} planned hours) is scheduled to roll out next.`,
    },
  ],
  chapters: [
    {
      id: `${seed.id}-ch-1`,
      title: 'Chapter 1: Core Skill Orientation & Preview Lab',
      description: `Planned roadmap: ${seed.plannedTopics.join(' · ')}`,
      lessons: [
        {
          id: `${seed.id}-intro`,
          title: `${seed.title} — Core Skill Preview`,
          durationMinutes: 10,
          type: 'interactive',
          summary: `Hands-on orientation lab introducing ${seed.title} (${seed.branch}).`,
          theory: [
            seed.description,
            `Core skills covered in this ${seed.branch} track: ${seed.skills.join(', ')}.`,
            `Planned full syllabus chapters: ${seed.plannedTopics.join(', ')}.`,
          ],
          codeExample: {
            language: seed.previewLanguage,
            code: seed.previewStarterCode,
            caption: `Interactive ${seed.branch} preview snippet for ${seed.title}.`,
          },
          exercise: {
            language: seed.previewLanguage,
            prompt: `Run this ${seed.title} preview snippet to verify your environment and explore the core concept.`,
            instructions: [
              'Inspect the starter snippet in the workspace.',
              'Click Run to execute the code in your browser.',
              `Verify the output contains: ${seed.previewExpectedOutput}`,
            ],
            starterCode: seed.previewStarterCode,
            solutionCode: seed.previewSolutionCode,
            hint: 'Run the starter code as-is or tweak the values to experiment with the concept.',
            expectedOutputContains: [seed.previewExpectedOutput],
            testDescription: `Output should include "${seed.previewExpectedOutput}".`,
          },
          xpReward: 50,
        },
      ],
    },
  ],
}));
