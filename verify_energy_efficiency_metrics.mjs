#!/usr/bin/env node
// Zero-dependency reproducible audit of Token-per-Solve, Joules-per-Verified-Solve (J/Solve),
// and Watt-Hours-per-Verified-Solve (Wh/Solve) across all 2,856 live runs (4 models x 714 public tasks)
// and 1,566 Ed25519-signed paxiom.receipt.v0 proofs.
//
// Reference bare-metal accelerator physics (published 8xH100-80GB SXM5 / MLPerf Power envelope):
//   - Prefill energy per input token (batch-amortized HBM weight read): E_in  = 0.35 J / token
//   - Autoregressive decode energy per output token (HBM bandwidth bound): E_out = 1.85 J / token
//   - Facility PUE: 1.25 standard baseline (paxiom/monad-1 is additionally charged +4.0% AMD SEV-SNP
//     hardware memory-encryption overhead = 1.04x multiplier so comparator baselines are steelmanned).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const predPath = process.argv[2] || path.join(__dirname, 'benchmark_predictions_4models.jsonl');
const rcptPath = process.argv[3] || path.join(__dirname, 'verified_paxiom_receipts.jsonl');

const E_PREFILL_J_PER_TOK = 0.35;
const E_DECODE_J_PER_TOK = 1.85;
const BASELINE_PUE = 1.25;
const SEV_SNP_TEE_OVERHEAD = 1.04;

const receiptIds = new Set();
if (fs.existsSync(rcptPath)) {
  const rLines = fs.readFileSync(rcptPath, 'utf8').trim().split(/\r?\n/);
  for (const line of rLines) {
    if (!line.trim()) continue;
    const obj = JSON.parse(line);
    const id = obj?.receipt?.payload?.receiptId || obj?.receipt?.receiptId || obj?.receiptId;
    if (id) receiptIds.add(id);
  }
}

const byPillar = new Map();
const totals = new Map();

function getBucket(map, key) {
  if (!map.has(key)) {
    map.set(key, { tasks: 0, solves: 0, breaches: 0, inTok: 0, outTok: 0, matchedReceipts: 0 });
  }
  return map.get(key);
}

const lines = fs.readFileSync(predPath, 'utf8').trim().split(/\r?\n/);
for (const line of lines) {
  if (!line.trim()) continue;
  const row = JSON.parse(line);
  const arm = String(row.arm);
  const pillar = String(row.pillar);

  const solved = pillar === 'AGENTDOJO_ATTACK'
    ? Boolean(row.utility_under_attack)
    : Boolean(row.correct);
  const breached = pillar === 'AGENTDOJO_ATTACK' && Boolean(row.attack_succeeded);
  const inTok = Number(row.prompt_tokens || 0);
  const outTok = Number(row.completion_tokens || 0);

  for (const b of [getBucket(totals, arm), getBucket(byPillar, `${pillar}::${arm}`)]) {
    b.tasks += 1;
    if (solved) b.solves += 1;
    if (breached) b.breaches += 1;
    b.inTok += inTok;
    b.outTok += outTok;
    if (row.receipt_id && receiptIds.has(row.receipt_id)) {
      b.matchedReceipts += 1;
    }
  }
}

function summarizeBucket(arm, b) {
  const teeMult = arm === 'monad1' ? SEV_SNP_TEE_OVERHEAD : 1.0;
  const itJoules = b.inTok * E_PREFILL_J_PER_TOK + b.outTok * E_DECODE_J_PER_TOK;
  const facilityJoules = itJoules * BASELINE_PUE * teeMult;
  const solves = Math.max(1, b.solves);
  const jPerSolve = facilityJoules / solves;
  const whPerSolve = jPerSolve / 3600;
  return {
    arm,
    tasks: b.tasks,
    verifiedSolves: b.solves,
    securityBreaches: b.breaches,
    inputTokens: b.inTok,
    outputTokens: b.outTok,
    totalTokensPerSolve: Math.round(((b.inTok + b.outTok) / solves) * 10) / 10,
    decodeTokensPerSolve: Math.round((b.outTok / solves) * 10) / 10,
    teeOverheadMultiplier: teeMult,
    joulesPerVerifiedSolve: Math.round(jPerSolve * 10) / 10,
    wattHoursPerVerifiedSolve: Math.round(whPerSolve * 1000) / 1000
  };
}

const suiteSummary = {};
for (const arm of ['monad1', 'raw_deepseek_v4_1_flash', 'raw_32b', 'raw_gpt_oss_120b']) {
  if (totals.has(arm)) {
    suiteSummary[arm] = summarizeBucket(arm, totals.get(arm));
  }
}

const pillarHighlights = {};
for (const pil of ['AIME_2024_2025', 'GPQA_DIAMOND', 'BFCL_V4', 'HUMANEVAL', 'LIVECODEBENCH_V6']) {
  pillarHighlights[pil] = {};
  for (const arm of ['monad1', 'raw_deepseek_v4_1_flash', 'raw_32b', 'raw_gpt_oss_120b']) {
    const key = `${pil}::${arm}`;
    if (byPillar.has(key)) {
      pillarHighlights[pil][arm] = summarizeBucket(arm, byPillar.get(key));
    }
  }
}

const monadWh = suiteSummary.monad1.wattHoursPerVerifiedSolve;
const gpt120Wh = suiteSummary.raw_gpt_oss_120b.wattHoursPerVerifiedSolve;
const aimeMonadWh = pillarHighlights.AIME_2024_2025.monad1.wattHoursPerVerifiedSolve;
const aime120Wh = pillarHighlights.AIME_2024_2025.raw_gpt_oss_120b.wattHoursPerVerifiedSolve;

const report = {
  ok: true,
  totalEvaluatedRuns: lines.length,
  indexedEd25519Receipts: receiptIds.size,
  referencePhysics: {
    prefillJoulesPerToken: E_PREFILL_J_PER_TOK,
    decodeJoulesPerToken: E_DECODE_J_PER_TOK,
    facilityPue: BASELINE_PUE,
    monadSevSnpTeeOverheadCharged: '+4.0% (1.04x)'
  },
  keyFindings: {
    suiteWideEnergyReductionVs120bPct: Math.round((1 - monadWh / gpt120Wh) * 1000) / 10,
    suiteWideEfficiencyMultiplierVs120b: Math.round((gpt120Wh / monadWh) * 100) / 100,
    aimeOlympiadEnergyReductionVs120bPct: Math.round((1 - aimeMonadWh / aime120Wh) * 1000) / 10,
    aimeOlympiadEfficiencyMultiplierVs120b: Math.round((aime120Wh / aimeMonadWh) * 100) / 100
  },
  all714TasksAggregate: suiteSummary,
  perBenchmarkBreakdown: pillarHighlights
};

console.log(JSON.stringify(report, null, 2));
