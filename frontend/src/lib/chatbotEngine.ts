import knowledge from "../data/chatbot.json";
import { list, type Project } from "../data/site";

export type Answer = (typeof knowledge.entries)[number];
export const answers = new Map(
  knowledge.entries.map((entry) => [entry.id, entry]),
);

function words(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}|['’]s\b/gu, "")
      .match(/[a-z0-9+]+/g) ?? []
  );
}

// Bounded edit distance, including swapped neighbors (e.g. "skilsl").
function similar(a: string, b: string) {
  if (a === b) return 1;
  const limit = b.length >= 8 ? 2 : 1;
  if (a.length < 3 || b.length < 4) return 0;
  if (a.length >= 4 && a.length >= b.length / 2 && b.startsWith(a)) return 0.8;
  if (Math.abs(a.length - b.length) > limit) return 0;
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        row[j - 1] + 1,
        rows[i - 1][j] + 1,
        rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1);
    }
    rows.push(row);
  }
  const distance = rows[a.length][b.length];
  return distance <= limit ? 1 - distance / b.length : 0;
}

const index = knowledge.entries.map((entry) => ({
  entry,
  questions: entry.questions.map(words),
  keywords: entry.keywords.map(words),
}));

export function matchQuestion(question: string): Answer | undefined {
  const input = words(question.slice(0, 300));
  if (!input.length) return;
  function phraseScore(phrase: string[]) {
    let best = 0;
    for (let start = 0; start <= input.length - phrase.length; start++) {
      let score = 1;
      for (let i = 0; i < phrase.length && score; i++)
        score = Math.min(score, similar(input[start + i], phrase[i]));
      best = Math.max(best, score);
    }
    return best;
  }

  let winner: Answer | undefined;
  let high = 0;
  for (const { entry, questions, keywords } of index) {
    // Whole questions take precedence. Otherwise prefer specific phrases
    // and named projects over broad terms such as "AI" or "projects".
    for (const q of questions) {
      if (q.length !== input.length) continue;
      const score = phraseScore(q);
      if (score === 1) return entry;
      if (score > 0 && high < 10 + score) {
        winner = entry;
        high = 10 + score;
      }
    }
    const priority = entry.priority ?? (entry.project ? 5 : 1);
    for (const keyword of keywords) {
      const match = phraseScore(keyword);
      if (!match) continue;
      const score = 1 + priority + Math.min(keyword.length - 1, 2) + match;
      if (score > high) {
        winner = entry;
        high = score;
      }
    }
  }
  return winner;
}

export function relatedProjects(entry: Answer, projects: Project[]) {
  const filter = entry.filter;
  return projects.filter((p) => {
    if (entry.project) return p.slug === entry.project;
    if (!filter) return false;
    if (filter === "*") return true;
    if (filter === "demo" || filter === "repo") return !!p[filter];
    if (filter === "AI/ML") return p.group !== "Data Analytics";
    return p.group === filter || list(p.tags).includes(filter);
  });
}
