import { getGeminiClientEntriesForTutorial } from './knowledge.ts';

let assistantAnthropicCooldownUntil = 0;

export type AssistantTaskCategory =
  | 'Courses'
  | 'Tracks'
  | 'Practice'
  | 'Compiler'
  | 'AI Tutor';

export interface AdaptiveDailyTask {
  id: string;
  category: AssistantTaskCategory;
  title: string;
  reason: string;
  xpReward: number;
  estimatedMinutes: number;
  route: string;
}

export interface AdaptiveDailyPlanRequest {
  displayName?: string;
  xp?: number;
  todayXp?: number;
  dailyXpGoal?: number;
  streakDays?: number;
  weeklyMinutes?: number;
  weeklyGoalMinutes?: number;
  learningGoal?: string;
  customFocus?: string;
  todayDate?: string;
  enrolledCourses?: Array<{
    slug: string;
    title: string;
    technology: string;
    progressPercent: number;
    nextLessonId?: string;
    nextLessonTitle?: string;
  }>;
  weakTopics?: Array<{
    topicId: string;
    topicTitle: string;
    masteryScore: number;
  }>;
  completedTaskIds?: string[];
}

export interface AdaptiveDailyPlanResponse {
  greeting: string;
  summary: string;
  tasks: AdaptiveDailyTask[];
  generatedAt: string;
  date: string;
  provider: 'gemini' | 'anthropic' | 'adaptive-local';
}

const VALID_CATEGORIES = new Set<AssistantTaskCategory>([
  'Courses',
  'Tracks',
  'Practice',
  'Compiler',
  'AI Tutor',
]);

function sanitizeRoute(raw: unknown, category: AssistantTaskCategory): string {
  if (typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//')) {
    const trimmed = raw.slice(0, 180);
    if (
      !trimmed.startsWith('/projects') &&
      !trimmed.startsWith('/assessments') &&
      !trimmed.startsWith('/certifications') &&
      !trimmed.startsWith('/my-certificates') &&
      !trimmed.startsWith('/verify')
    ) {
      return trimmed;
    }
  }
  switch (category) {
    case 'Courses':
      return '/courses';
    case 'Tracks':
      return '/tracks/career';
    case 'Practice':
      return '/practice';
    case 'Compiler':
      return '/compiler';
    case 'AI Tutor':
      return '/ai-tutor';
  }
}

function buildFallbackDailyPlan(input: AdaptiveDailyPlanRequest): AdaptiveDailyPlanResponse {
  const name = (input.displayName || 'Learner').trim() || 'Learner';
  const today = input.todayDate || new Date().toISOString().slice(0, 10);
  const xpGap = Math.max(0, (input.dailyXpGoal ?? 250) - (input.todayXp ?? 0));
  const primaryCourse = input.enrolledCourses?.[0];
  const primaryTech = primaryCourse?.technology || 'Python';
  const weakTopic = input.weakTopics?.[0];
  const focus = (input.customFocus || input.learningGoal || '').trim();

  const tasks: AdaptiveDailyTask[] = [
    primaryCourse
      ? {
          id: `task-course-${today}`,
          category: 'Courses',
          title: primaryCourse.nextLessonTitle
            ? `Continue ${primaryCourse.title}: ${primaryCourse.nextLessonTitle}`
            : `Complete next lesson in ${primaryCourse.title}`,
          reason: `You are at ${primaryCourse.progressPercent}% completion — finishing one lesson builds streak momentum.`,
          xpReward: 75,
          estimatedMinutes: 15,
          route: primaryCourse.nextLessonId
            ? `/learn/${primaryCourse.slug}/${primaryCourse.nextLessonId}`
            : `/courses/${primaryCourse.slug}`,
        }
      : {
          id: `task-course-${today}`,
          category: 'Courses',
          title: 'Start Python, C++, HTML, or CSS Mastery Course',
          reason: 'Enroll in your first core mastery track to unlock guided lessons and progress tracking.',
          xpReward: 75,
          estimatedMinutes: 15,
          route: '/courses',
        },
    {
      id: `task-practice-${today}`,
      category: 'Practice',
      title: `Run a 5-minute ${primaryTech} Daily Practice Sprint`,
      reason:
        xpGap > 0
          ? `Earn +100 XP toward the ${xpGap} XP remaining in today's daily goal.`
          : 'Keep your coding reflexes sharp and reinforce your streak.',
      xpReward: 100,
      estimatedMinutes: 5,
      route: '/practice',
    },
    {
      id: `task-compiler-${today}`,
      category: 'Compiler',
      title: `Test a snippet in the Universal Compiler (${primaryTech})`,
      reason: 'Experiment with live code execution in Python, C++17, Java, SQL, JavaScript, HTML5, or CSS3.',
      xpReward: 40,
      estimatedMinutes: 10,
      route: `/compiler?lang=${
        primaryTech.toLowerCase().includes('c++')
          ? 'cpp'
          : ['java', 'sql', 'html', 'css', 'javascript'].includes(primaryTech.toLowerCase())
          ? primaryTech.toLowerCase()
          : 'python'
      }`,
    },
    weakTopic
      ? {
          id: `task-tutor-${today}`,
          category: 'AI Tutor',
          title: `Review "${weakTopic.topicTitle}" with the AI Tutor`,
          reason: `Mastery is currently ${Math.round(weakTopic.masteryScore)}% — ask for a quick analogy and knowledge check.`,
          xpReward: 50,
          estimatedMinutes: 10,
          route: '/ai-tutor',
        }
      : {
          id: `task-tutor-${today}`,
          category: 'AI Tutor',
          title: `Ask the AI Tutor for a guided ${primaryTech} walkthrough`,
          reason: 'Deepen conceptual understanding with interactive explanations and examples.',
          xpReward: 50,
          estimatedMinutes: 10,
          route: '/ai-tutor',
        },
    {
      id: `task-track-${today}`,
      category: 'Tracks',
      title: focus ? `Follow Career & Skill Track steps for "${focus.slice(0, 44)}"` : 'Advance 1 step in Career & Skill Tracks',
      reason: 'Stay aligned with a structured multi-course roadmap.',
      xpReward: 75,
      estimatedMinutes: 15,
      route: '/tracks/career',
    },
  ];

  return {
    greeting: `Ready for today's study sprint, ${name}?`,
    summary: focus
      ? `Your assistant tailored 5 tasks around "${focus}" and your ${input.streakDays ?? 1}-day streak.`
      : `Complete 2–3 of these focused steps to hit your ${input.dailyXpGoal ?? 250} XP target today.`,
    tasks,
    generatedAt: new Date().toISOString(),
    date: today,
    provider: 'adaptive-local',
  };
}

function parsePlanJson(
  rawText: string,
  fallback: AdaptiveDailyPlanResponse,
  input: AdaptiveDailyPlanRequest
): { greeting: string; summary: string; tasks: AdaptiveDailyTask[] } | null {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;

  const validCourseRoutes = new Set<string>(['/courses']);
  for (const ec of input.enrolledCourses || []) {
    if (ec.slug) {
      validCourseRoutes.add(`/courses/${ec.slug}`);
      if (ec.nextLessonId) {
        validCourseRoutes.add(`/learn/${ec.slug}/${ec.nextLessonId}`);
      }
    }
  }
  const primaryCourse = input.enrolledCourses?.[0];
  const primaryCourseRoute = primaryCourse?.nextLessonId
    ? `/learn/${primaryCourse.slug}/${primaryCourse.nextLessonId}`
    : primaryCourse?.slug
    ? `/courses/${primaryCourse.slug}`
    : '/courses';

  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
      greeting?: unknown;
      summary?: unknown;
      tasks?: Array<Record<string, unknown>>;
    };
    if (!Array.isArray(parsed.tasks) || parsed.tasks.length === 0) return null;

    const tasks: AdaptiveDailyTask[] = parsed.tasks.slice(0, 5).map((item, idx) => {
      const catRaw = typeof item.category === 'string' ? item.category.trim() : 'Practice';
      const category: AssistantTaskCategory = VALID_CATEGORIES.has(catRaw as AssistantTaskCategory)
        ? (catRaw as AssistantTaskCategory)
        : 'Practice';
      const title =
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 110)
          : fallback.tasks[idx % fallback.tasks.length].title;
      const reason =
        typeof item.reason === 'string' && item.reason.trim()
          ? item.reason.trim().slice(0, 180)
          : fallback.tasks[idx % fallback.tasks.length].reason;
      const xpReward =
        typeof item.xpReward === 'number' && Number.isFinite(item.xpReward)
          ? Math.max(20, Math.min(200, Math.round(item.xpReward)))
          : 60;
      const estimatedMinutes =
        typeof item.estimatedMinutes === 'number' && Number.isFinite(item.estimatedMinutes)
          ? Math.max(5, Math.min(45, Math.round(item.estimatedMinutes)))
          : 10;
      const id =
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 64)
          : `task-${fallback.date}-${idx + 1}`;
      let route = sanitizeRoute(item.route, category);
      if (route.startsWith('/learn/') || route.startsWith('/courses/')) {
        if (!validCourseRoutes.has(route)) {
          route = primaryCourseRoute;
        }
      }
      return {
        id,
        category,
        title,
        reason,
        xpReward,
        estimatedMinutes,
        route,
      };
    });

    return {
      greeting:
        typeof parsed.greeting === 'string' && parsed.greeting.trim()
          ? parsed.greeting.trim().slice(0, 120)
          : fallback.greeting,
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim().slice(0, 220)
          : fallback.summary,
      tasks,
    };
  } catch {
    return null;
  }
}

export async function generateAdaptiveDailyPlan(
  input: AdaptiveDailyPlanRequest
): Promise<AdaptiveDailyPlanResponse> {
  const fallback = buildFallbackDailyPlan(input);
  const systemPrompt = `You are the Personal Study Assistant for tech.com.
Your job is to automatically adapt daily study tasks for every learner based on their exact progress, streak, weak topics, and goals.
Return ONLY valid JSON with this exact shape (no markdown fences):
{
  "greeting": "short motivating 1-line greeting",
  "summary": "1-2 sentence explanation of today's adaptive strategy",
  "tasks": [
    {
      "id": "unique-short-id",
      "category": "Courses" | "Tracks" | "Practice" | "Compiler" | "AI Tutor",
      "title": "Actionable task title (max 80 chars)",
      "reason": "Specific reason tied to user's progress or XP gap (max 140 chars)",
      "xpReward": 50,
      "estimatedMinutes": 10,
      "route": "/courses | /tracks/career | /tracks/skills | /practice | /compiler | /ai-tutor | /learn/<slug>/<lessonId>"
    }
  ]
}
Produce 5 balanced tasks across the platform's tutorials and tools (Courses, Tracks, Practice, Compiler, AI Tutor). Only use routes from the provided context or valid top-level platform routes listed above.`;

  const userSnapshot = JSON.stringify({
    displayName: input.displayName || 'Learner',
    todayDate: fallback.date,
    xp: input.xp ?? 0,
    todayXp: input.todayXp ?? 0,
    dailyXpGoal: input.dailyXpGoal ?? 250,
    streakDays: input.streakDays ?? 1,
    weeklyMinutes: input.weeklyMinutes ?? 0,
    weeklyGoalMinutes: input.weeklyGoalMinutes ?? 120,
    learningGoal: input.learningGoal || '',
    customFocus: input.customFocus || '',
    enrolledCourses: (input.enrolledCourses || []).slice(0, 5),
    weakTopics: (input.weakTopics || []).slice(0, 4),
    alreadyCompletedToday: (input.completedTaskIds || []).slice(0, 8),
  });

  // Primary Anthropic support when an Anthropic API key (sk-ant-*) is configured
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() || '';
  if (anthropicKey.startsWith('sk-ant-') && Date.now() >= assistantAnthropicCooldownUntil) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9_000);
    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'x-api-key': anthropicKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: 900,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: `Generate 5 adaptive daily tasks for this learner snapshot:\n${userSnapshot}`,
            },
          ],
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          content?: Array<{ type?: string; text?: string }>;
        };
        const text = data.content?.find((c) => c.type === 'text')?.text || '';
        const parsed = parsePlanJson(text, fallback, input);
        if (parsed) {
          return {
            ...parsed,
            generatedAt: new Date().toISOString(),
            date: fallback.date,
            provider: 'anthropic',
          };
        }
      } else {
        if (resp.status === 400 || resp.status === 401 || resp.status === 402 || resp.status === 403) {
          assistantAnthropicCooldownUntil = Date.now() + 120_000;
        }
        console.warn('[Assistant] Anthropic responded with HTTP', resp.status, '— failing over to Gemini 3-key pool.');
      }
    } catch (err) {
      console.warn('[Assistant] Anthropic unavailable, failing over to Gemini 3-key pool:', err);
    } finally {
      clearTimeout(timer);
    }
  }

  // Primary shared 3-key Gemini pool with automatic cooldown & timeout failover
  try {
    const entries = getGeminiClientEntriesForTutorial('general');
    const models: Array<{ model: string; thinkingLevel: 'minimal' | 'low'; timeoutMs: number }> = [
      { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', timeoutMs: 10_000 },
      { model: 'gemini-4-hydrogen', thinkingLevel: 'low', timeoutMs: 12_000 },
    ];
    const deadlineMs = Date.now() + 22_000;
    for (const m of models) {
      for (let i = 0; i < entries.length; i++) {
        if (Date.now() >= deadlineMs) break;
        const entry = entries[i];
        try {
          const remaining = Math.max(2_500, Math.min(m.timeoutMs, deadlineMs - Date.now()));
          const interaction = await Promise.race([
            entry.client.interactions.create({
              model: m.model,
              input: `Generate 5 adaptive daily tasks for this learner snapshot:\n${userSnapshot}`,
              system_instruction: systemPrompt,
              generation_config: { thinking_level: m.thinkingLevel },
              store: false,
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Assistant Gemini timeout')), remaining)
            ),
          ]);
          const parsed = parsePlanJson(interaction.output_text || '', fallback, input);
          if (parsed) {
            return {
              ...parsed,
              generatedAt: new Date().toISOString(),
              date: fallback.date,
              provider: 'gemini',
            };
          }
        } catch (err) {
          if (m.model === 'gemini-4-hydrogen' && i === entries.length - 1) {
            console.warn('[Assistant] Gemini daily tasks failover exhausted:', err);
          }
        }
      }
      if (Date.now() >= deadlineMs) break;
    }
  } catch {
    // Fall back cleanly to deterministic adaptive plan
  }

  return fallback;
}
