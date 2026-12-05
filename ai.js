// Vercel serverless function: the only place the Anthropic key is used.
// Set ANTHROPIC_API_KEY in Vercel > Project > Settings > Environment Variables.
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';

async function ask(prompt, maxTokens) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!r.ok) throw new Error('upstream ' + r.status);
  const j = await r.json();
  return (j.content || []).map((c) => c.text || '').join('').trim();
}

const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'AI not configured' });
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    if (b.mode === 'hint') {
      const text = clean(b.text, 500);
      if (!text) return res.status(400).json({ error: 'empty' });
      const out = await ask(
        `Rewrite this anonymous Secret Santa hint so it is funnier and more cryptic, like a mischievous riddle, while keeping its meaning. It must NOT reveal the writer: no gender, no job, no team, no names, no shared memories that could identify them. Keep it under 45 words. Reply with ONLY the rewritten hint.\n\nHint: ${JSON.stringify(text)}`,
        200
      );
      return res.json({ text: out });
    }
    if (b.mode === 'ideas') {
      const budget = Math.max(1, Math.min(Number(b.budget) || 500, 1000000));
      const wl = (Array.isArray(b.wishlist) ? b.wishlist : []).slice(0, 3).map((x) => clean(x, 80)).filter(Boolean);
      const out = await ask(
        `You are a cheerful Secret Santa elf. Suggest exactly 3 gift ideas for a person, each costing no more than ${budget} Indian rupees, easy to buy in India.\nTheir wishlist: ${wl.length ? JSON.stringify(wl) : '(empty - suggest crowd-pleasing, thoughtful gifts)'}\nReturn ONLY a JSON array of 3 objects: {"idea": short name, "why": one friendly sentence, "price": approximate price in rupees as a number}.`,
        600
      );
      const m = out.match(/\[[\s\S]*\]/);
      const ideas = JSON.parse(m ? m[0] : out).slice(0, 3);
      return res.json({ ideas });
    }
    return res.status(400).json({ error: 'bad mode' });
  } catch (e) {
    return res.status(502).json({ error: 'AI unavailable' });
  }
};
