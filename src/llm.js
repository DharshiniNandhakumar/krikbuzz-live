// One small function for all AI calls. Returns null if the AI is unavailable.
const URL_ = process.env.LLM_URL || 'https://api.groq.com/openai/v1/chat/completions';

export async function askLLM(model, system, user, maxTokens = 500) {
  if (!process.env.GROQ_API_KEY) return null;
  try {
    const res = await fetch(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model,
        reasoning_effort: 'low',
        max_completion_tokens: maxTokens,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.error('llm:', err.message);
    return null;
  }
}
