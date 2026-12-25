const provider = (process.env.AI_PROVIDER || "openai").toLowerCase();

async function openAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("Missing OPENAI_API_KEY secret.");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: prompt
    })
  });
  if (!response.ok) throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
  const data = await response.json();
  const text = (data.output || []).flatMap(item => item.content || [])
    .filter(item => item.type === "output_text").map(item => item.text).join("\n");
  if (!text) throw new Error("OpenAI returned no text output.");
  return text;
}

async function gemini(prompt, responseSchema) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Missing GEMINI_API_KEY secret.");
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  let response;
  for (let attempt = 1; attempt <= 4; attempt++) {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: responseSchema || {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              description: { type: "STRING" },
              lead: { type: "STRING" },
              sections: { type: "ARRAY", items: { type: "OBJECT", properties: {
                heading: { type: "STRING" },
                paragraphs: { type: "ARRAY", items: { type: "STRING" } }
              }, required: ["heading", "paragraphs"] } },
              takeaway: { type: "STRING" },
              editorialNote: { type: "STRING" },
              verificationChecklist: { type: "ARRAY", items: { type: "STRING" } }
            },
            required: ["title", "description", "lead", "sections", "takeaway", "editorialNote", "verificationChecklist"]
          },
          maxOutputTokens: 8192
        }
      })
    });
    if (response.ok) break;
    const body = await response.text();
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 4) {
      throw new Error(`Gemini API error: ${response.status} ${body}`);
    }
    const delayMs = Math.min(12000, 1500 * (2 ** (attempt - 1)));
    console.warn(`Gemini temporarily returned ${response.status}; retry ${attempt}/3 in ${delayMs}ms.`);
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  const data = await response.json();
  const text = (data.candidates || []).flatMap(candidate => candidate.content?.parts || [])
    .map(part => part.text || "").join("\n");
  if (!text) throw new Error("Gemini returned no text output.");
  return text;
}

export async function generateArticle(prompt, responseSchema) {
  if (provider === "openai") return openAI(prompt);
  if (provider === "gemini") return gemini(prompt, responseSchema);
  throw new Error(`Unsupported AI_PROVIDER "${provider}". Choose openai or gemini.`);
}
