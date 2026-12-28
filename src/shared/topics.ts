/** What the tutor receives, in English because it says it out loud, and what the interface shows. */
export const TOPICS: Record<string, string> = {
  "travel": "Viajes",
  "remote work": "Trabajo remoto",
  "technology": "Tecnología",
  "food": "Comida",
  "sports": "Deportes",
  "movies": "Películas",
  "job interviews": "Entrevistas",
  "the weekend": "Fin de semana",
};

export const topicLabel = (topic: string | null) => (topic === null ? "Conversación libre" : (TOPICS[topic] ?? topic));

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Topics whose Spanish name contains the text, because the history stores them in English. */
export function topicsNamed(text: string): string[] {
  const wanted = plain(text.trim());
  return wanted ? Object.keys(TOPICS).filter((topic) => plain(TOPICS[topic] ?? "").includes(wanted)) : [];
}
