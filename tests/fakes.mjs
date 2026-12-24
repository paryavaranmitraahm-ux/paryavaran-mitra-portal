import crypto from 'node:crypto'; import vm from 'node:vm'; import fs from 'node:fs';
const signed = b => [...b].map(x => x > 127 ? x - 256 : x);
const buf = a => Buffer.from(a.map(x => x & 255));
export const ADMIN_PASSCODE = '24681357';
export function makeEnv({ swallow = true } = {}) {
  const st = { props: {}, cache: new Map(), locked: false, waits: 0, releases: 0, lockBusy: false, now: 0, logs: [], used: 4e9, limit: 15 * 1024 ** 3, failWrite: 0, unlockedWrites: 0, cellWrites: 0 };
  const guard = () => { st.cellWrites++; if (!st.locked) st.unlockedWrites++; if (st.failWrite && --st.failWrite === 0) throw new Error('boom'); };
  class Sheet { constructor(n) { this.n = n; this.c = {}; this.f = {}; this.mr = 1000; this.mc = 26; this.frozen = 0; this.bold = false; }
    k(r, c) { return r + ',' + c; }
    getLastRow() { return Math.max(0, ...Object.keys(this.c).filter(k => this.c[k] !== '').map(k => +k.split(',')[0])); }
    getLastColumn() { return Math.max(0, ...Object.keys(this.c).filter(k => this.c[k] !== '').map(k => +k.split(',')[1])); }
    getMaxRows() { return this.mr; } getMaxColumns() { return this.mc; }
    insertRowsAfter(a, n) { this.mr += n; } insertColumnsAfter(a, n) { this.mc += n; }
    setFrozenRows(n) { this.frozen = n; }
    getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
    deleteRow(r) { guard(); const n = {}; for (const k in this.c) { const [a, b] = k.split(',').map(Number); if (a < r) n[k] = this.c[k]; if (a > r) n[(a - 1) + ',' + b] = this.c[k]; } this.c = n; }
    put(r, c, v) { guard(); const fmt = this.f[this.k(r, c)];
      if (typeof v === 'string') { if (v[0] === '=') throw new Error('FORMULA INJECTION ' + v);
        if (v[0] === "'" && swallow) v = v.slice(1);
        else if (fmt !== '@' && r > 1 && v !== '') { if (!isNaN(Number(v))) v = Number(v); else if (/^\d{4}-\d\d-\d\d/.test(v)) v = new Date(v); } if (v.length > 50000) throw new Error('cell'); }
      this.c[this.k(r, c)] = v; }
    getRange(r, c, h = 1, w = 1) { const s = this; if (r < 1 || c < 1 || r + h - 1 > s.mr || c + w - 1 > s.mc) throw new Error('range oob');
      const R = { getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => s.c[s.k(r + i, c + j)] ?? '')),
        setValues(v) { if (v.length !== h || v[0].length !== w) throw new Error('dim'); v.forEach((row, i) => row.forEach((x, j) => s.put(r + i, c + j, x))); return R; },
        setValue(v) { s.put(r, c, v); return R; },
        setNumberFormat(f) { for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) s.f[s.k(r + i, c + j)] = f; return R; },
        setNumberFormats(f) { f.forEach((row, i) => row.forEach((x, j) => { s.f[s.k(r + i, c + j)] = x; })); return R; },
        setFontWeight() { s.bold = true; return R; } }; return R; } }
  const sheets = {}; const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new Sheet(n)), getId: () => 'SS1', getUrl: () => 'https://docs.google.com/spreadsheets/d/SS1/edit', getSpreadsheetTimeZone: () => 'Asia/Kolkata' };
  let seq = 0; const nodes = {};
  const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  const mk = (name, parent, kind, blob) => { const id = kind + (++seq); const n = { id, name, parent, kind, blob, trashed: false, sharing: null,
      getId: () => id, getName: () => name, getUrl: () => 'https://drive.google.com/' + kind + '/' + id, isTrashed: () => n.trashed, setTrashed(v) { n.trashed = v; return n; }, setSharing(a, p) { n.sharing = a + '/' + p; return n; },
      createFolder: x => mk(x, n, 'folder'), getFoldersByName: x => iter(Object.values(nodes).filter(k => k.parent === n && k.kind === 'folder' && k.name === x)),
      createFile: b => mk(b.name, n, 'file', b), makeCopy: (nm, f) => mk(nm, f, 'file', blob) }; nodes[id] = n; return n; };
  const root = mk('My Drive', null, 'folder');
  const get = id => { if (!nodes[id]) throw new Error('no item ' + id); return nodes[id]; };
  const g = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, flush() { } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => st.props[k] ?? null, setProperty(k, v) { st.props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => { const e = st.cache.get(k); return e && e.x > env.clock() ? e.v : null; }, put(k, v, t) { if (k.length > 250 || !(t >= 1 && t <= 21600)) throw new Error('cache limit'); st.cache.set(k, { v, x: env.clock() + t * 1000 }); }, remove(k) { st.cache.delete(k); } }) },
    LockService: { getScriptLock: () => ({ waitLock(ms) { if (ms !== 15000) throw new Error('ms'); if (st.lockBusy || st.locked) throw new Error('Lock timeout'); st.locked = true; st.waits++; }, releaseLock() { st.locked = false; st.releases++; } }) },
    Utilities: { Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 'sha256' }, getUuid: () => crypto.randomUUID(),
      computeDigest: (a, s) => signed(crypto.createHash('sha256').update(s, 'utf8').digest()), computeHmacSha256Signature: (v, k) => signed(crypto.createHmac('sha256', k).update(v, 'utf8').digest()),
      base64EncodeWebSafe: s => (typeof s === 'string' ? Buffer.from(s) : buf(s)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), base64DecodeWebSafe: s => signed(Buffer.from(s, 'base64url')),
      base64Decode: s => { if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('b64'); return signed(Buffer.from(s, 'base64')); },
      newBlob: (b, m, name) => ({ b, m, name, getDataAsString: () => buf(b).toString('utf8') }), formatDate: (d) => d.toISOString().slice(0, 10) },
    DriveApp: { Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' }, Permission: { VIEW: 'VIEW' }, getRootFolder: () => root, getFolderById: get, getFileById: get, getStorageUsed: () => st.used, getStorageLimit: () => st.limit },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) }, Logger: { log: m => st.logs.push(String(m)) },
  };
  const env = { st, sheets, nodes, root, offset: 0, clock: () => Date.now() + env.offset };
  const ctx = vm.createContext(g); vm.runInContext('const __D=Date; globalThis.__off=0; Date.now=(n=>()=>n()+globalThis.__off)(Date.now);', ctx);
  const dir = new URL('../gas/', import.meta.url);
  vm.runInContext(fs.readFileSync(new URL('Setup.gs', dir), 'utf8'), ctx, { filename: 'Setup.gs' }); vm.runInContext(fs.readFileSync(new URL('Code.gs', dir), 'utf8'), ctx, { filename: 'Code.gs' });
  env.advance = ms => { env.offset += ms; ctx.__off = env.offset; };
  env.ctx = ctx; env.setup = () => ctx.setupPortal(); env.configureAdmin = (p = ADMIN_PASSCODE) => { st.props.ADMIN_PASSCODE = p; };
  env.raw = c => JSON.parse(ctx.doPost({ postData: { contents: c } }).t);
  env.call = (action, payload = {}, token = '') => env.raw(JSON.stringify({ action, token, payload }));
  return env;
}
