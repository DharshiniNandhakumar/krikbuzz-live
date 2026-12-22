// 50 fans watch the live feed together. Run: node scripts/fans.js <url> [seconds]
const b = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const s = Number(process.argv[3] || 30);
const n = 50;

const { matches: m } = await (await fetch(`${b}/api/matches`)).json();
const a = m.find((x) => x.id === 'demo').lastSeq;
const u = `${b.replace(/^http/, 'ws')}/ws?matchId=demo&since=${a}`;

const f = Array.from({ length: n }, () => {
  const o = { q: [], t: new Map(), e: 0, w: new WebSocket(u) };
  o.w.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.type !== 'ball') return;
    o.q.push(d.seq);
    o.t.set(d.seq, Date.now());
  };
  o.w.onerror = () => o.e++;
  o.w.onclose = () => o.e++;
  return o;
});

console.log(`${n} fans connected, watching for ${s} seconds...`);
await new Promise((r) => setTimeout(r, s * 1000));

const x = f.filter((o) => o.e || !o.q.length).length;
// A gap or repeat means the next seq is not exactly one more than the last.
const g = f.reduce((c, o) => c + o.q.filter((v, i) => i && v !== o.q[i - 1] + 1).length, 0);
const k = f[0].q.filter((v) => f.every((o) => o.t.has(v)));
const d = k.map((v) => Math.max(...f.map((o) => o.t.get(v))) - Math.min(...f.map((o) => o.t.get(v))));
const y = Math.max(0, ...d);

console.log(`Balls received by all fans: ${k.length}`);
console.log(`Fans with errors or no balls: ${x}`);
console.log(`Missed or repeated balls: ${g}`);
console.log(`Slowest fan was behind the fastest by: ${y} ms`);
const ok = !x && !g && k.length > 0 && y < 1000;
console.log(ok ? 'PASS' : 'FAIL');
f.forEach((o) => { o.w.onclose = null; o.w.close(); });
process.exit(ok ? 0 : 1);
