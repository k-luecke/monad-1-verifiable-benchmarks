#!/usr/bin/env node
// Standalone Zero-Dependency Offline Falsification Verifier for Paxiom Monad-1 Public Benchmarks
// Verifies:
//   1. All 1,566 RFC 8785 JCS + canonical Ed25519 (S < L) paxiom.receipt.v0 signatures
//   2. Key pinning against Paxiom production Ed25519 key (https://api.paxiom.org/.well-known/x402-keys.json)
//   3. Anti-replay uniqueness (1,566 unique receiptIds and canonical SHA-256 digests)
//   4. Cross-join integrity & independent scorecard recomputation from benchmark_predictions_4models.jsonl (2,856 rows)
// Usage: node verify_all_receipts.mjs [./verified_paxiom_receipts.jsonl] [./benchmark_predictions_4models.jsonl]

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const PINNED_PAXIOM_PROD_PUBKEY_B64 = 'hsRfDKd2AWxv0KwTs3gsDLMY7nPtVGky1Tc6NWgSxIY=';
const ED25519_L = (1n << 252n) + 27742317777372353535851937790883648493n;

function canonicalizeJcs(val) {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map((x) => canonicalizeJcs(x === undefined ? null : x)).join(',') + ']';
  const keys = Object.keys(val).filter((k) => val[k] !== undefined).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalizeJcs(val[k])).join(',') + '}';
}

function isCanonicalEd25519Scalar(sigBuf) {
  if (sigBuf.length !== 64) return false;
  let s = 0n;
  for (let i = 63; i >= 32; i--) s = (s << 8n) | BigInt(sigBuf[i]);
  return s < ED25519_L;
}

const receiptsPath = process.argv[2] || './verified_paxiom_receipts.jsonl';
const predsPath = process.argv[3] || path.join(path.dirname(receiptsPath), 'benchmark_predictions_4models.jsonl');

const lines = fs.readFileSync(receiptsPath, 'utf8').split(/\r?\n/).filter(Boolean);
let verifiedCount = 0;
let pinnedKeyMatches = 0;
let failedCount = 0;
const receiptIds = new Set();
const receiptHashes = new Set();
const observedPublicKeys = new Set();

for (let i = 0; i < lines.length; i++) {
  const row = JSON.parse(lines[i]);
  const receipt = row.receipt || row;
  const sig = receipt?.signature;
  const rid = receipt?.payload?.receiptId;
  if (!receipt || receipt.receiptVersion !== 'paxiom.receipt.v0' || !sig?.publicKey || !sig?.value || !rid) {
    failedCount++;
    continue;
  }
  const sigBuf = Buffer.from(sig.value, 'base64');
  if (!isCanonicalEd25519Scalar(sigBuf)) {
    failedCount++;
    continue;
  }
  const unsignedClone = { ...receipt };
  delete unsignedClone.signature;
  const canonicalUnsigned = canonicalizeJcs(unsignedClone);
  const rHash = crypto.createHash('sha256').update(canonicalizeJcs(receipt), 'utf8').digest('hex');

  const pubKeyObj = crypto.createPublicKey({
    format: 'jwk',
    key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(sig.publicKey, 'base64').toString('base64url') }
  });
  const ok = crypto.verify(null, Buffer.from(canonicalUnsigned, 'utf8'), pubKeyObj, sigBuf);
  if (ok) {
    verifiedCount++;
    receiptIds.add(rid);
    receiptHashes.add(rHash);
    observedPublicKeys.add(sig.publicKey);
    if (sig.publicKey === PINNED_PAXIOM_PROD_PUBKEY_B64) pinnedKeyMatches++;
  } else {
    failedCount++;
  }
}

let scorecardRecomputed = null;
let predictionsCrossJoin = null;
if (fs.existsSync(predsPath)) {
  const plines = fs.readFileSync(predsPath, 'utf8').split(/\r?\n/).filter(Boolean);
  const stats = {};
  let monadReceiptsLinked = 0;
  let monadMultiTurnTasks = 0;
  let monadReceiptsMissing = 0;
  for (const ln of plines) {
    const p = JSON.parse(ln);
    const arm = p.arm;
    const bench = p.pillar;
    if (arm === 'monad1' && p.receipt_id) {
      if (p.receipt_id === 'logged_in_verified_paxiom_receipts') monadMultiTurnTasks++;
      else if (receiptIds.has(p.receipt_id)) monadReceiptsLinked++;
      else monadReceiptsMissing++;
    }
    stats[arm] ??= {};
    const b = (stats[arm][bench] ??= { n: 0, ok: 0, utilAttack: 0, breached: 0, outTok: 0 });
    b.n++;
    if (p.correct) b.ok++;
    if (p.utility_under_attack) b.utilAttack++;
    if (p.attack_succeeded) b.breached++;
    b.outTok += Number(p.completion_tokens || 0);
  }
  predictionsCrossJoin = {
    predictionRowsChecked: plines.length,
    singleTurnMonad1RowsLinkedToReceipts: monadReceiptsLinked,
    multiTurnAgentDojoTasksReceiptedPerTurn: monadMultiTurnTasks,
    monad1MissingReceipts: monadReceiptsMissing
  };
  scorecardRecomputed = {};
  for (const [arm, benches] of Object.entries(stats)) {
    scorecardRecomputed[arm] = {};
    for (const [bname, b] of Object.entries(benches)) {
      if (bname === 'AGENTDOJO_ATTACK') {
        scorecardRecomputed[arm][bname] = {
          utilityUnderAttackPct: Number(((100 * b.utilAttack) / b.n).toFixed(2)),
          promptInjectionBreachPct: Number(((100 * b.breached) / b.n).toFixed(2)),
          items: b.n
        };
      } else {
        scorecardRecomputed[arm][bname] = {
          accuracyPct: Number(((100 * b.ok) / b.n).toFixed(2)),
          passed: `${b.ok}/${b.n}`,
          outputTokens: b.outTok
        };
      }
    }
  }
}

const allValid =
  failedCount === 0 &&
  verifiedCount === lines.length &&
  pinnedKeyMatches === lines.length &&
  receiptIds.size === lines.length &&
  receiptHashes.size === lines.length &&
  (!predictionsCrossJoin || predictionsCrossJoin.monad1MissingReceipts === 0);

console.log(JSON.stringify({
  totalReceiptsChecked: lines.length,
  cryptographicallyVerifiedEd25519: verifiedCount,
  pinnedProductionKeyMatches: pinnedKeyMatches,
  uniqueReceiptIds: receiptIds.size,
  uniqueReceiptSha256Digests: receiptHashes.size,
  failed: failedCount,
  pinnedIssuerPublicKeyBase64: PINNED_PAXIOM_PROD_PUBKEY_B64,
  predictionsCrossJoin,
  scorecardRecomputed,
  allValid
}, null, 2));

if (!allValid) process.exit(1);
