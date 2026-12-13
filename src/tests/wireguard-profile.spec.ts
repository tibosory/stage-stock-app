import assert from 'node:assert/strict';
import {
  buildWireGuardClientConfig,
  isWireGuardKey,
  isWireGuardProfile,
  normalizeWireGuardKey,
  parseWireGuardFromRawQuery,
  parseWireGuardFromSearchParams,
  wireGuardFromPairingJson,
} from '../lib/wireguardProfile';
import {
  ensureWireGuardQueued,
  resetEnsureWireGuardInflight,
  type WireGuardNative,
} from '../lib/ensureWireGuardCore';
import {
  getPairingHostIssue,
  parseHttpPairingTarget,
  parsePairingDeepLink,
  pairingScanHadWireguard,
} from '../lib/pairingDeepLinkParse';
import { cleEchecTunnel } from '../lib/tunnel4gConsigne';

const PRIV = Buffer.alloc(32, 1).toString('base64');
const PUB = Buffer.alloc(32, 2).toString('base64');

const PROFILE = {
  privateKey: PRIV,
  address: '10.66.0.2/32',
  serverPublicKey: PUB,
  endpoint: '203.0.113.8:32180',
  allowedIps: '192.168.1.125/32',
};

function testKeysAndConfig() {
  assert.equal(isWireGuardKey(PRIV), true);
  assert.equal(isWireGuardKey('abc'), false);
  assert.equal(isWireGuardProfile(PROFILE), true);
  const cfg = buildWireGuardClientConfig(PROFILE);
  assert.match(cfg, /PrivateKey = /);
  assert.match(cfg, /PersistentKeepalive = 25/);
  assert.match(cfg, /Endpoint = 203\.0\.113\.8:32180/);
  assert.doesNotMatch(cfg, /DNS /);
}

function testParseFromQr() {
  const params = new URLSearchParams({
    wgk: PRIV,
    wga: '10.66.0.2/32',
    wgp: PUB,
    wge: '203.0.113.8:32180',
    wgi: '192.168.1.125/32',
  });
  const p = parseWireGuardFromSearchParams(params);
  assert.deepEqual(p, PROFILE);
  assert.equal(parseWireGuardFromSearchParams(new URLSearchParams()), null);
  assert.equal(
    parseWireGuardFromSearchParams(new URLSearchParams({ wgk: 'x', wga: '10.66.0.2/32' })),
    null
  );
}

function testScannerTurnsPlusIntoSpace() {
  const priv = 'qIT8XlrFXkHxxAKntvaNJEDALrxQvh/9dK+GZCTc/2Q=';
  const pub = 'Gnm0J6av6fiHIunNCLLQEdwZhEQSsAV5Kr6htU3M+AI=';
  assert.equal(isWireGuardKey(priv), true);
  assert.equal(isWireGuardKey(pub), true);
  assert.equal(normalizeWireGuardKey(priv.replace(/\+/g, ' ')), priv);
  const decoded =
    `http://192.168.1.77:8091/pair?wgk=${priv}&wga=10.66.0.10/32&wgp=${pub}` +
    `&wge=88.178.242.81:32181&wgi=192.168.1.77/32&key=abc`;
  const http = parseHttpPairingTarget(decoded);
  assert.ok(http?.wireguard);
  assert.equal(http!.wireguard!.privateKey, priv);
  assert.equal(http!.wireguard!.serverPublicKey, pub);
  const b64url = priv.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  assert.equal(normalizeWireGuardKey(b64url), priv);
  const fromRaw = parseWireGuardFromRawQuery(decoded);
  assert.equal(fromRaw?.privateKey, priv);
  const fromJson = wireGuardFromPairingJson({
    wgk: priv,
    wga: '10.66.0.10/32',
    wgp: pub,
    wge: '88.178.242.81:32181',
    wgi: '192.168.1.77/32',
  });
  assert.equal(fromJson?.privateKey, priv);
  assert.equal(fromJson?.endpoint, '88.178.242.81:32181');
}

function testPairingParsersKeepWg() {
  const qs = `wgk=${encodeURIComponent(PRIV)}&wga=${encodeURIComponent(PROFILE.address)}&wgp=${encodeURIComponent(PUB)}&wge=${encodeURIComponent(PROFILE.endpoint)}&wgi=${encodeURIComponent(PROFILE.allowedIps)}`;
  const deep = parsePairingDeepLink(
    `stagestock://pair?base=http%3A%2F%2F192.168.1.125%3A8091&key=abc&${qs}`
  );
  assert.ok(deep);
  assert.deepEqual(deep!.wireguard, PROFILE);
  const http = parseHttpPairingTarget(
    `http://192.168.1.125:8091/pair?key=abc&${qs}`
  );
  assert.ok(http);
  assert.deepEqual(http!.wireguard, PROFILE);
  const sans = parseHttpPairingTarget('http://192.168.1.125:8091/pair?key=abc');
  assert.equal(sans!.wireguard, null);
  assert.equal(pairingScanHadWireguard(`http://192.168.1.125:8091/pair?key=abc&${qs}`), true);
  assert.equal(pairingScanHadWireguard('http://192.168.1.125:8091/pair?key=abc'), false);
  assert.equal(pairingScanHadWireguard('http://192.168.1.125:8091/pair?wgk=x&key=abc'), true);
  assert.equal(getPairingHostIssue('http://192.168.1.77:8091'), null);
  assert.equal(getPairingHostIssue('http://127.0.0.1:8091'), 'loopback');
  assert.equal(getPairingHostIssue('http://172.20.112.10:8091'), 'docker');
}

async function testEnsureOpensWhenTunnelDown() {
  resetEnsureWireGuardInflight();
  let prepared = 0;
  const native: WireGuardNative = {
    prepare: async () => {
      prepared += 1;
      return 'ready';
    },
    up: async () => {},
    down: async () => {},
    isUp: () => false,
  };
  const r = await ensureWireGuardQueued({
    loadProfile: async () => PROFILE,
    ping: async () => true,
    native,
    invalidateCache: () => {},
    waitMs: 0,
  });
  assert.equal(r, 'up');
  assert.equal(prepared, 1);
}

async function testEnsureSkippedWhenAlreadyUp() {
  resetEnsureWireGuardInflight();
  let prepared = 0;
  const native: WireGuardNative = {
    prepare: async () => {
      prepared += 1;
      return 'ready';
    },
    up: async () => {},
    down: async () => {},
    isUp: () => true,
  };
  const r = await ensureWireGuardQueued({
    loadProfile: async () => PROFILE,
    ping: async () => true,
    native,
    invalidateCache: () => {},
    waitMs: 0,
  });
  assert.equal(r, 'skipped');
  assert.equal(prepared, 0);
}

async function testEnsureOpensWhenUnreachable() {
  resetEnsureWireGuardInflight();
  let up = 0;
  const native: WireGuardNative = {
    prepare: async () => 'ready',
    up: async () => {
      up += 1;
    },
    down: async () => {},
    isUp: () => false,
  };
  const r = await ensureWireGuardQueued({
    loadProfile: async () => PROFILE,
    ping: async () => true,
    native,
    invalidateCache: () => {},
    waitMs: 0,
  });
  assert.equal(r, 'up');
  assert.equal(up, 1);
}

async function testEnsureMissingWithoutProfile() {
  resetEnsureWireGuardInflight();
  const r = await ensureWireGuardQueued({
    loadProfile: async () => null,
    ping: async () => false,
    native: {
      prepare: async () => 'ready',
      up: async () => {
        throw new Error('ne doit pas monter');
      },
      down: async () => {},
      isUp: () => false,
    },
    invalidateCache: () => {},
    waitMs: 0,
  });
  assert.equal(r, 'missing');
}

async function testEnsureRefused() {
  resetEnsureWireGuardInflight();
  const r = await ensureWireGuardQueued({
    loadProfile: async () => PROFILE,
    ping: async () => false,
    native: {
      prepare: async () => 'refused',
      up: async () => {
        throw new Error('ne doit pas monter');
      },
      down: async () => {},
      isUp: () => false,
    },
    invalidateCache: () => {},
    waitMs: 0,
  });
  assert.equal(r, 'refused');
}

function testCleEchecTunnel() {
  assert.equal(cleEchecTunnel('missing'), 'network.tunnel.missing');
  assert.equal(cleEchecTunnel('refused'), 'network.tunnel.refused');
  assert.equal(cleEchecTunnel('error'), 'network.tunnel.error');
  assert.equal(cleEchecTunnel('up'), null);
  assert.equal(cleEchecTunnel('skipped'), null);
}

void (async () => {
  testKeysAndConfig();
  testParseFromQr();
  testScannerTurnsPlusIntoSpace();
  testPairingParsersKeepWg();
  await testEnsureOpensWhenTunnelDown();
  await testEnsureSkippedWhenAlreadyUp();
  await testEnsureOpensWhenUnreachable();
  await testEnsureMissingWithoutProfile();
  await testEnsureRefused();
  testCleEchecTunnel();
  console.log('wireguard-profile.spec: OK');
})();
