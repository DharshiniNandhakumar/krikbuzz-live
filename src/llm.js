// One small function for all AI calls. Returns null if the AI is unavailable.
const URL_ = process.env.LLM_URL || 'https://api.groq.com/openai/v1/chat/completions';

// Pick the JSON object out of a reply, even if the model added words around it.
export function parseJson(text) {
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

export async function askLLM(model, system, user, maxTokens = 500, { json = false } = {}) {
  if (!process.env.GROQ_API_KEY) {
    console.log('llm: GROQ_API_KEY is not set');
    return null;
  }
  try {
    const res = await fetch(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model,
        reasoning_effort: 'low',
        max_completion_tokens: maxTokens,
        ...(json && { response_format: { type: 'json_object' } }),
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`status ${res.status} ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error(`empty reply, finish_reason ${data.choices?.[0]?.finish_reason}`);
    return content;
  } catch (err) {
    console.error('llm:', err.message);
    return null;
  }
}
