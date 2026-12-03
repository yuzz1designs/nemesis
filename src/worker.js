// Project Nemesis — servidor do coop na Cloudflare.
// Serve o jogo (pasta public) e tem uma "sala" por mundo (Durable Object), onde cada jogador guarda o seu estado (presença)
// e recebe o dos outros. É a mesma forma das salas que o jogo já usa: presence(patch) / onPeers / peers / leave.
const MAX_PLAYERS = 8, MAX_STATE = 16000;

export class Room {
  constructor(state, env) { this.state = state; this.s = new Map(); }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Só websocket', { status: 426 });
    if (this.s.size >= MAX_PLAYERS) return new Response('Sala cheia', { status: 403 });
    const pair = new WebSocketPair(), client = pair[0], ws = pair[1]; ws.accept();
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 10), me = { ws, p: {} }; this.s.set(id, me);
    ws.send(JSON.stringify({ t: 'hi', me: id, peers: [...this.s].filter(([k]) => k !== id).map(([k, v]) => ({ peer: k, p: v.p })) }));
    ws.addEventListener('message', ev => {
      let m; try { m = JSON.parse(typeof ev.data === 'string' ? ev.data : ''); } catch (e) { return; }
      if (!m || m.t !== 'p' || !m.p || typeof m.p !== 'object') return;
      for (const [k, v] of Object.entries(m.p)) { if (v === null) delete me.p[k]; else me.p[k] = v; }
      if (JSON.stringify(me.p).length > MAX_STATE) me.p = {};
      this.cast(id, JSON.stringify({ t: 'p', peer: id, p: m.p }));
    });
    const bye = () => { if (this.s.delete(id)) this.cast(id, JSON.stringify({ t: 'bye', peer: id })); try { ws.close(); } catch (e) {} };
    ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: client });
  }
  cast(from, msg) { for (const [k, v] of this.s) if (k !== from) { try { v.ws.send(msg); } catch (e) {} } }
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/room\/([A-Za-z0-9_-]{1,48})$/);
    if (m) return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
    return env.ASSETS.fetch(req);
  },
};
