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

async function gemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Missing GEMINI_API_KEY secret.");
  // Gemini API reported that gemini-2.5-flash is unavailable to new users;
  // use the currently offered lightweight model unless explicitly overridden.
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  });
  if (!response.ok) throw new Error(`Gemini API error: ${response.status} ${await response.text()}`);
  const data = await response.json();
  const text = (data.candidates || []).flatMap(candidate => candidate.content?.parts || [])
    .map(part => part.text || "").join("\n");
  if (!text) throw new Error("Gemini returned no text output.");
  return text;
}

export async function generateArticle(prompt) {
  if (provider === "openai") return openAI(prompt);
  if (provider === "gemini") return gemini(prompt);
  throw new Error(`Unsupported AI_PROVIDER "${provider}". Choose openai or gemini.`);
}
