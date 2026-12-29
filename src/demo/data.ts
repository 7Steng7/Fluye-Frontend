import type { Progress, SessionDetail, SessionItem, Settings, Turn, Word } from "../shared/api";

const word = (text: string, expected: string, heard: string, sound: string, said: string, score: number): Word => ({
  word: text, expected, heard, sound_expected: sound, sound_heard: said, score, flagged: true, start_ms: 0, end_ms: 400,
});
const think = word("think", "θɪŋk", "tɪŋk", "θ", "t", 41);
const three = word("three", "θɹiː", "tɹiː", "θ", "t", 44);
const view = word("view", "vjuː", "bjuː", "v", "b", 47);
const very = word("very", "vɛɹi", "bɛɹi", "v", "b", 52);
const worked = word("worked", "wɜːkt", "wɜːkɛd", "", "ɛ", 38);
const school = word("school", "skuːl", "ɛskuːl", "", "ɛ", 43);
const job = word("job", "dʒɑːb", "jɑːb", "dʒ", "j", 46);

type Line = [speaker: "user" | "tutor", text: string, words?: Word[], correction?: string];

interface Example { days: number; hour: number; minutes: number; topic: string | null; lines: Line[] }

/** The first one is also the conversation that the practice page plays. */
const EXAMPLES: Example[] = [
  { days: 0, hour: 9, minutes: 8, topic: "travel", lines: [
    ["tutor", "Hi! I'm glad you're here. Let's talk about travel. Where should we start?"],
    ["user", "Last weekend I go to the mountains with my family.", [], "Last weekend I went to the mountains with my family."],
    ["tutor", "Oh, you went to the mountains with your family! That sounds great. What was the best part?"],
    ["user", "I think the best part was the view from the top.", [think, view]],
    ["tutor", "The view must have been amazing. Did you take any photos up there?"],
    ["user", "Yes, I took three photos, but it was very cold.", [three, very]],
    ["tutor", "Only three photos? It must have been freezing! How did you stay warm?"],
  ] },
  { days: 1, hour: 20, minutes: 12, topic: "remote work", lines: [
    ["tutor", "Hi! I'm glad you're here. Let's talk about remote work. Where should we start?"],
    ["user", "Yesterday I worked from home all the day.", [worked], "Yesterday I worked from home all day."],
    ["tutor", "So you worked from home all day! Do you prefer that to going to an office?"],
    ["user", "Yes, because I am agree that the traffic is very bad.", [very], "Yes, because I agree that the traffic is very bad."],
    ["tutor", "I agree, traffic can be really tiring. What does your perfect work day look like?"],
  ] },
  { days: 5, hour: 7, minutes: 10, topic: "job interviews", lines: [
    ["tutor", "Hi! I'm glad you're here. Let's talk about job interviews. Where should we start?"],
    ["user", "I have an interview for a new job on Monday.", [job]],
    ["tutor", "Congratulations! What kind of job is it?"],
    ["user", "It is for a backend developer. I worked with Python for three years.", [worked, three]],
    ["tutor", "Great, you've worked with Python for three years. Which project are you most proud of?"],
  ] },
  { days: 12, hour: 21, minutes: 9, topic: "movies", lines: [
    ["tutor", "Hi! I'm glad you're here. Let's talk about movies. Where should we start?"],
    ["user", "I like more the science fiction movies.", [], "I like science fiction movies more."],
    ["tutor", "You like science fiction movies more! Which one would you watch again tonight?"],
    ["user", "I think Interstellar. The music is very beautiful.", [think]],
    ["tutor", "Good choice! How does that music make you feel?"],
  ] },
  { days: 20, hour: 18, minutes: 6, topic: null, lines: [
    ["tutor", "Hi! I'm glad you're here. What would you like to talk about today?"],
    ["user", "When I was in school I played football every day.", [school]],
    ["tutor", "Every day? You must have been good! What position did you play?"],
  ] },
  { days: 30, hour: 8, minutes: 14, topic: "food", lines: [
    ["tutor", "Hi! I'm glad you're here. Let's talk about food. Where should we start?"],
    ["user", "I cooked a soup very good for my parents.", [very], "I cooked a very good soup for my parents."],
    ["tutor", "You cooked a very good soup for your parents, how kind! What did you put in it?"],
    ["user", "Potatoes, chicken and three kinds of corn. I think is typical of Bogotá.", [three, think], "Potatoes, chicken and three kinds of corn. I think it is typical of Bogotá."],
    ["tutor", "That sounds delicious! When do people usually eat it?"],
  ] },
  { days: 37, hour: 19, minutes: 11, topic: "technology", lines: [
    ["tutor", "Hi! I'm glad you're here. Let's talk about technology. Where should we start?"],
    ["user", "I think the artificial intelligence will change my job.", [think, job], "I think artificial intelligence will change my job."],
    ["tutor", "It might change your job, yes. What change are you most curious about?"],
  ] },
];

const DAY = 86_400_000;
const flaggedIn = (turns: Turn[]) => turns.flatMap((turn) => turn.words);

export const sessions: SessionDetail[] = EXAMPLES.map(({ days, hour, minutes, topic, lines }, index) => {
  const id = EXAMPLES.length - index;
  const start = new Date();
  start.setHours(hour, 20, 0, 0);
  const started = start.getTime() - days * DAY;
  const turns = lines.map(([speaker, text, words = [], correction], position): Turn => ({
    id: id * 100 + position, speaker, text, words, correction: correction ?? null, interrupted: false,
  }));
  const sounds = Map.groupBy(flaggedIn(turns), (w) => w.sound_expected ?? "");
  return {
    id, topic, level: "B1", turns, corrections_ready: true,
    started_at: new Date(started).toISOString(),
    ended_at: new Date(started + minutes * 60_000).toISOString(),
    summary: {
      duration_ms: minutes * 60_000 + 7_000 * index,
      user_turns: turns.filter((turn) => turn.speaker === "user").length,
      user_words: minutes * 34,
      user_speech_ms: minutes * 25_000,
      response_ms: 1400 + 40 * index,
      flagged_words: flaggedIn(turns).length,
      sounds: [...sounds].map(([sound, words]) => ({
        sound, heard: words[0]?.sound_heard ?? "", count: words.length, words: [...new Set(words.map((w) => w.word))],
      })).sort((a, b) => b.count - a.count),
    },
  };
});

export const item = ({ id, started_at, ended_at, topic, level, summary }: SessionDetail): SessionItem => ({
  id, started_at, ended_at, topic, level, duration_ms: summary.duration_ms, flagged_words: summary.flagged_words,
});

export const settings: Settings = {
  level: "B1", tutor_voice: "af_heart", topics: ["travel", "remote work", "technology"], save_audio: false, flag_threshold: 60,
  pause_secs: null, auto_pause_secs: 4,
};

function weekNumber(monday: Date): number {
  const thursday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 3);
  const first = new Date(thursday.getFullYear(), 0, 4);
  return 1 + Math.round((thursday.getTime() - first.getTime()) / DAY / 7 - (3 - ((first.getDay() + 6) % 7)) / 7);
}

export function progress(weeks: number): Progress {
  const now = new Date();
  const mondays = Array.from({ length: weeks }, (_, index) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - 7 * (weeks - 1 - index)));
  const inside = sessions.filter((session) => new Date(session.started_at) >= (mondays[0] ?? now));
  const time = (list: SessionDetail[]) => list.reduce((total, session) => total + session.summary.duration_ms, 0);
  const counts = Map.groupBy(inside.flatMap((session) => flaggedIn(session.turns)), (w) => w.word);
  return {
    practice_ms: time(inside),
    sessions: inside.length,
    response_ms: 1500,
    weeks: mondays.map((monday, index) => {
      const next = mondays[index + 1];
      const own = inside.filter(({ started_at }) => new Date(started_at) >= monday && (!next || new Date(started_at) < next));
      return { start: monday.toISOString(), number: weekNumber(monday), minutes: Math.round(time(own) / 60_000) };
    }),
    words: [...counts].map(([text, list]) => ({ word: text, count: list.length })).sort((a, b) => b.count - a.count).slice(0, 5),
    sounds: [
      { sound: "θ", heard: "t", words: ["think", "three"], before: 0.8, now: 0.4, trend: "better" },
      { sound: "v", heard: "b", words: ["very", "view"], before: 0.4, now: 0.4, trend: "same" },
      { sound: "", heard: "ɛ", words: ["worked"], before: null, now: 0.2, trend: null },
      { sound: "dʒ", heard: "j", words: ["job"], before: null, now: 0.1, trend: null },
    ],
  };
}
