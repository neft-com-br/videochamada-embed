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

// only the first frame of a page that was just reloaded continues who was there
{
  const { performance } = globalThis;
  const page = { type: 'reload', now: 900 };
  const element = () => ({ style: {}, setAttribute() {}, addEventListener() {}, appendChild() {} });
  Object.assign(globalThis, {
    window: { addEventListener() {} },
    document: { createElement: element },
  });
  Object.defineProperty(globalThis, 'performance', {
    configurable: true,
    value: { now: () => page.now, getEntriesByType: () => [{ type: page.type }] },
  });
  const frame = (callId) => new URL(new VideochamadaCall({
    container: element(), baseUrl: 'https://a.com', callId, accessToken: 't',
  }).iframe.src);
  const continues = (callId) => frame(callId).searchParams.get('pageReloaded') === '1';
  assert.equal(frame('hash').hash, '#access_token=t');
  assert.equal(continues('r1'), true);
  assert.equal(continues('r1'), false, 'the next frame may be the next person');
  page.now = 31000;
  assert.equal(continues('r2'), false, 'the page has been in use for a while');
  page.now = 900;
  page.type = 'navigate';
  assert.equal(continues('r3'), false);
  Object.defineProperty(globalThis, 'performance', { configurable: true, value: performance });
  delete globalThis.window;
  delete globalThis.document;
  ok('continues only after a reload of the page');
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
