import { getGeminiClientEntriesForTutorial } from './knowledge.ts';

export interface ChatbotHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatbotContextInput {
  currentPath?: string;
  displayName?: string;
  learningGoal?: string;
  xp?: number;
  streakDays?: number;
  enrolledCourses?: Array<{
    title: string;
    technology: string;
    progressPercent: number;
  }>;
}

export interface ChatbotRequestInput {
  message: string;
  history?: ChatbotHistoryItem[];
  context?: ChatbotContextInput;
}

export interface ChatbotResponseOutput {
  reply: string;
  provider: 'claude' | 'gemini';
  model: string;
}

// Temporary cooldown when Anthropic returns billing/auth failure so chat turns stay instant while still retrying periodically
let anthropicCooldownUntil = 0;

// Per-(slotId, model) cooldown for Gemini failover
const chatbotGeminiCooldown = new Map<string, number>();

function buildSystemInstruction(ctx?: ChatbotContextInput): string {
  const learnerName = (ctx?.displayName || 'Learner').trim();
  const path = (ctx?.currentPath || '/').trim();
  const goal = (ctx?.learningGoal || '').trim();
  const courses = (ctx?.enrolledCourses || [])
    .slice(0, 5)
    .map((c) => `${c.title} (${c.technology}, ${c.progressPercent}%)`)
    .join('; ');

  return `You are the coding & study chatbot on tech.com.
Be clear, concise, practical, and accurate. Help learners with:
- Coding questions, syntax, debugging, and examples in Python (including NumPy, Pandas, Matplotlib, SciPy), C++17, Java, SQL, JavaScript, HTML5, and CSS3.
- Choosing courses, Career & Skill Tracks, Daily Practice, using the Universal Compiler (/compiler), or opening the AI Tutor (/ai-tutor).
- Only reference support email nadesh.rajvardhan@gmail.com if the user asks how to contact support. Never invent other emails, phone numbers, or certificates.

Learner snapshot:
- Name: ${learnerName}
- Current page: ${path}
- XP: ${ctx?.xp ?? 0} · Streak: ${ctx?.streakDays ?? 1} day(s)${goal ? `\n- Goal: ${goal}` : ''}${
    courses ? `\n- Active courses: ${courses}` : ''
  }

Keep formatting clean (short paragraphs, bullet points, or focused fenced code blocks when helpful).`;
}

function normalizeHistory(history?: ChatbotHistoryItem[]): ChatbotHistoryItem[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (item): item is ChatbotHistoryItem =>
        Boolean(item) &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0
    )
    .slice(-10)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, 2000),
    }));
}

async function tryAnthropicChatbot(
  systemPrompt: string,
  history: ChatbotHistoryItem[],
  userMessage: string
): Promise<ChatbotResponseOutput | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim() || '';
  if (!apiKey.startsWith('sk-ant-')) return null;
  if (Date.now() < anthropicCooldownUntil) return null;

  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
    ...history,
    { role: 'user', content: userMessage },
  ];

  // Ensure Anthropic message alternation begins with 'user'
  while (messages.length > 1 && messages[0].role !== 'user') {
    messages.shift();
  }

  const models = ['claude-3-5-haiku-latest', 'claude-3-5-sonnet-latest'];
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          system: systemPrompt,
          messages,
        }),
      });

      if (resp.ok) {
        const payload = (await resp.json()) as {
          content?: Array<{ type?: string; text?: string }>;
        };
        const text =
          payload.content
            ?.filter((c) => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('\n')
            .trim() || '';
        if (text) {
          return { reply: text, provider: 'claude', model };
        }
      } else {
        const errText = await resp.text().catch(() => '');
        console.warn(`[Chatbot] Claude (${model}) HTTP ${resp.status}: ${errText.slice(0, 180)}`);
        if (resp.status === 400 || resp.status === 401 || resp.status === 402 || resp.status === 403) {
          // Billing/credit/auth issue applies across models on this key; pause briefly before retrying
          anthropicCooldownUntil = Date.now() + 120_000;
          break;
        }
      }
    } catch (err) {
      console.warn(`[Chatbot] Claude (${model}) request failed:`, err);
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function tryGeminiChatbotFailover(
  systemPrompt: string,
  history: ChatbotHistoryItem[],
  userMessage: string
): Promise<ChatbotResponseOutput | null> {
  const entries = getGeminiClientEntriesForTutorial('general');
  if (entries.length === 0) return null;

  const transcript = history
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Assistant'}: ${m.content}`)
    .join('\n\n');
  const promptInput = transcript
    ? `${transcript}\n\nLearner: ${userMessage}`
    : userMessage;

  const models: Array<{ model: string; thinkingLevel: 'minimal' | 'low'; timeoutMs: number; rank: number }> = [
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', timeoutMs: 13_000, rank: 0 },
    { model: 'gemini-4-hydrogen', thinkingLevel: 'low', timeoutMs: 12_000, rank: 1 },
  ];

  const now = Date.now();
  const candidates: Array<{
    entry: (typeof entries)[number];
    model: string;
    thinkingLevel: 'minimal' | 'low';
    timeoutMs: number;
    rank: number;
    cooledDown: boolean;
  }> = [];

  for (const m of models) {
    for (const entry of entries) {
      const cdKey = `${entry.slotId}:${m.model}`;
      const until = chatbotGeminiCooldown.get(cdKey) ?? 0;
      candidates.push({
        entry,
        model: m.model,
        thinkingLevel: m.thinkingLevel,
        timeoutMs: m.timeoutMs,
        rank: m.rank,
        cooledDown: until > now,
      });
    }
  }

  candidates.sort((a, b) => Number(a.cooledDown) - Number(b.cooledDown) || a.rank - b.rank);

  const deadlineMs = Date.now() + 30_000;
  for (const cand of candidates) {
    if (Date.now() >= deadlineMs) break;
    const cdKey = `${cand.entry.slotId}:${cand.model}`;
    const remaining = Math.max(2_500, Math.min(cand.timeoutMs, deadlineMs - Date.now()));

    try {
      const interaction = await Promise.race([
        cand.entry.client.interactions.create({
          model: cand.model,
          input: promptInput,
          system_instruction: systemPrompt,
          generation_config: { thinking_level: cand.thinkingLevel },
          store: false,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Chatbot Gemini timeout')), remaining)
        ),
      ]);
      const text = (interaction.output_text || '').trim();
      if (text) {
        chatbotGeminiCooldown.delete(cdKey);
        return { reply: text, provider: 'gemini', model: cand.model };
      }
    } catch (err) {
      chatbotGeminiCooldown.set(cdKey, Date.now() + 120_000);
      console.warn(`[Chatbot] Gemini failover (${cand.entry.slotId}/${cand.model}) failed:`, err);
    }
  }

  return null;
}

export async function runPlatformChatbot(
  input: ChatbotRequestInput
): Promise<ChatbotResponseOutput> {
  const userMessage = input.message.trim().slice(0, 3000);
  if (!userMessage) {
    throw new Error('Please enter a message for the chatbot.');
  }

  const history = normalizeHistory(input.history);
  const systemPrompt = buildSystemInstruction(input.context);

  const claudeResult = await tryAnthropicChatbot(systemPrompt, history, userMessage);
  if (claudeResult) return claudeResult;

  const geminiResult = await tryGeminiChatbotFailover(systemPrompt, history, userMessage);
  if (geminiResult) return geminiResult;

  throw new Error('The chatbot is temporarily busy. Please try again in a moment.');
}
