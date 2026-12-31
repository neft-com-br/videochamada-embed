// Minimal, browser-free smoke test for the pure helpers.
// Run: npm test
import assert from 'node:assert/strict';
import { buildCallUrl, FEATURE_ALIASES, VideochamadaCall } from '../src/index.js';

let passed = 0;
const ok = (name) => { console.log(`  ✓ ${name}`); passed++; };

// Base URL + call id -> /chamada/:id
{
  const url = buildCallUrl({ baseUrl: 'https://acme.videochamada.com.br', callId: 'abc-123' });
  assert.equal(url, 'https://acme.videochamada.com.br/chamada/abc-123');
  ok('builds the /chamada/:id url');
}

// Trailing slash on baseUrl is normalized
{
  const url = buildCallUrl({ baseUrl: 'https://acme.videochamada.com.br/', callId: 'x' });
  assert.equal(url, 'https://acme.videochamada.com.br/chamada/x');
  ok('normalizes trailing slash');
}

// username + userId
{
  const url = new URL(buildCallUrl({ baseUrl: 'https://a.com', callId: 'x', username: 'Maria Silva', userId: 'u1' }));
  assert.equal(url.searchParams.get('username'), 'Maria Silva');
  assert.equal(url.searchParams.get('userid'), 'u1');
  ok('adds username and userid');
}

// hideControls -> controlBar=0
{
  const url = new URL(buildCallUrl({ baseUrl: 'https://a.com', callId: 'x', hideControls: true }));
  assert.equal(url.searchParams.get('controlBar'), '0');
  ok('hideControls disables the control bar');
}

// features: only false emits a param; true/undefined do not
{
  const url = new URL(buildCallUrl({ baseUrl: 'https://a.com', callId: 'x', features: { chat: false, clock: true, recording: false } }));
  assert.equal(url.searchParams.get('chat'), '0');
  assert.equal(url.searchParams.get('recording'), '0');
  assert.equal(url.searchParams.get('clock'), null, 'true must not emit a param');
  ok('features: only false disables');
}

// explicit features.controlBar wins over hideControls default
{
  const url = new URL(buildCallUrl({ baseUrl: 'https://a.com', callId: 'x', hideControls: true, features: { controlBar: true } }));
  assert.equal(url.searchParams.get('controlBar'), null);
  ok('explicit controlBar overrides hideControls');
}

// the token goes in the fragment, which is never sent to a server
{
  const url = new URL(buildCallUrl({ baseUrl: 'https://a.com', callId: 'x', accessToken: 'v2.a+b/c=', approvalPanel: false }));
  assert.equal(new URLSearchParams(url.hash.slice(1)).get('access_token'), 'v2.a+b/c=');
  assert.ok(!url.search.includes('v2'), 'the token must stay out of the query');
  assert.equal(url.searchParams.get('approvalPanel'), '0');
  ok('host token and approval panel');
}

// host decisions reach the call with the id of the request
{
  const sent = [];
  const fake = { send: (action, data) => sent.push([action, data]) };
  VideochamadaCall.prototype.approveAdmission.call(fake, 'r1', 4);
  VideochamadaCall.prototype.refuseAdmission.call(fake, 'r2');
  assert.deepEqual(sent, [['approveAdmission', { admissionId: 'r1', meeting: 4 }], ['refuseAdmission', { admissionId: 'r2' }]]);
  ok('approve and refuse commands');
}

// only a call that was on the screen when the page was reloaded continues
{
  const { performance } = globalThis;
  const stored = new Map();
  let hide;
  const element = () => ({ style: {}, isConnected: true, setAttribute() {}, addEventListener() {}, appendChild() {} });
  const define = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, value });
  define('window', { addEventListener: (type, fn) => { if (type === 'pagehide') hide = fn; }, removeEventListener() {} });
  define('document', { createElement: element });
  define('sessionStorage', {
    getItem: (k) => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v), removeItem: (k) => stored.delete(k),
  });
  define('location', { href: 'https://site.com/sala' });
  let loads = 0;
  // `age`: how long ago this page started loading, before the SDK was imported.
  const load = async (type, age = 1000) => {
    define('performance', { getEntriesByType: () => [{ type }], now: () => age });
    const { VideochamadaCall: Call } = await import(`../src/index.js?load=${++loads}`);
    return (callId) => {
      const call = new Call({ container: element(), baseUrl: 'https://a.com', callId, accessToken: 't' });
      const url = new URL(call.iframe.src);
      assert.equal(url.hash, '#access_token=t');
      return Object.assign(call, { continues: url.searchParams.get('pageReloaded') === '1' });
    };
  };
  let mount = await load('navigate');
  assert.equal(mount('r1').continues, false);
  mount('r2').destroy();
  mount('r3').iframe.isConnected = false;
  hide();
  mount = await load('reload');
  assert.equal(mount('r1').continues, true);
  assert.equal(mount('r1').continues, false, 'the next frame may be the next person');
  assert.equal(mount('r2').continues, false, 'it had been taken down before the reload');
  assert.equal(mount('r3').continues, false, 'its frame was no longer on the page');
  hide();
  mount = await load('navigate');
  assert.equal(mount('r1').continues, false, 'opened again, not reloaded');
  mount = await load('reload');
  assert.equal(mount('r1').continues, false, 'nothing is left for a later reload');
  hide();
  await new Promise((resolve) => setTimeout(resolve, 20));
  mount = await load('reload', 5);
  assert.equal(mount('r1').continues, false, 'a page without the SDK was opened in between, and reloaded');
  hide();
  define('location', { href: 'https://site.com/outra' });
  mount = await load('reload');
  assert.equal(mount('r1').continues, false, 'another page, even with the clock set back');
  define('performance', performance);
  for (const name of ['window', 'document', 'sessionStorage', 'location']) delete globalThis[name];
  ok('continues only what the reload interrupted');
}

// every documented alias maps to itself (guards against docs/code drift)
{
  const expected = ['chat','clock','controlBar','closeButton','raiseHand','screenShare','recording','transcription','virtualBackground','hardwareTest','pendingCallCard','nameInput','waitingRoom','summary'];
  assert.deepEqual(Object.keys(FEATURE_ALIASES).sort(), expected.slice().sort());
  ok('feature aliases match the call app toggle set');
}

// missing required opts throw
{
  assert.throws(() => buildCallUrl({ callId: 'x' }), /baseUrl/);
  assert.throws(() => buildCallUrl({ baseUrl: 'https://a.com' }), /callId/);
  ok('throws on missing baseUrl / callId');
}

console.log(`\n${passed} checks passed.`);
