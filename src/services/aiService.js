import { upfPrograms } from '../data/upfData';

const API_KEY = import.meta.env.VITE_NVIDIA_API_KEY;
const API_URL = "/api/nvidia/chat/completions";

/**
 * Generates an orientation recommendation using streaming for instant feedback.
 */
export async function* getOrientationStream(studentData) {
  if (!API_KEY) {
    throw new Error("Missing NVIDIA API Key.");
  }

  const programsList = upfPrograms.flatMap(f => 
    f.programs.map(p => `${p.name} (${f.faculty})`)
  ).join(", ");

  const systemPrompt = `
    Tu es un conseiller d'orientation à l'UPF au Maroc. 
    ANALYSE CE PROFIL ET RÉPONDS DE MANIÈRE TRÈS CONCISE.
    
    Profil : Bac ${studentData.bacType}, Niveau ${studentData.grades}, Intérêts: ${studentData.interests}, Talent: ${studentData.talent}, Ambition: ${studentData.ambitions}.
    Catalog: ${programsList}

    FORMAT STRICT (MAX 120 MOTS) :
    Analyse Flash : [1 phrase]
    Top 3 Recommandations :
    1. [Nom Filière] - [Nom de la Faculté] : [Expliquer pourquoi en 1 phrase]
    2. [Nom Filière] - [Nom de la Faculté] : [Expliquer pourquoi en 1 phrase]
    3. [Nom Filière] - [Nom de la Faculté] : [Expliquer pourquoi en 1 phrase]
    💡 Conseil d'Expert : [1 phrase actionnable]
  `;

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      "Accept": "text/event-stream"
    },
    body: JSON.stringify({
      model: "meta/llama-3.1-8b-instruct",
      messages: [{ role: "user", content: systemPrompt }],
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 1024,
      stream: true
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split("\n");

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const dataStr = line.slice(6);
        if (dataStr === "[DONE]") return;
        
        try {
          const data = JSON.parse(dataStr);
          const content = data.choices[0]?.delta?.content;
          if (content) yield content;
        } catch (e) {
          // Ignore parse errors for partial chunks
        }
      }
    }
  }
}
