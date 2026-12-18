# Paxiom Monad-1: Cryptographically Receipted 4-Model Public Benchmark Evaluation

This repository contains **2,856 live per-item model evaluations** across **4 real models** (`paxiom/monad-1`, `openai/gpt-oss-120b`, `deepseek-ai/DeepSeek-V4.1-Flash-1017`, and `Qwen/Qwen3-32B-AWQ`) evaluated on the exact same **714-item unmodified public evaluation suite**, together with **1,566 offline-verifiable RFC 8785 JCS + Ed25519 `paxiom.receipt.v0` execution proofs** and the full release technical whitepaper (`WHITEPAPER.md` and `whitepaper.pdf`).

## Verify Hardware Silicon & All 1,566 Receipts Offline (`$0.00`, Zero Trust)

```bash
# 1. Verify all 1566 Ed25519-signed benchmark receipts, 3.33x bijection, & Wh/Verified-Solve energy metrics offline
node verify_all_receipts.mjs ./verified_paxiom_receipts.jsonl
node verify_lossless_compaction.mjs
node verify_energy_efficiency_metrics.mjs

# 2. Verify live AMD SEV-SNP (VMPL0, DEBUG=0) enclave silicon via Red Hat / AMD VirTEE snpguest
npx -y @paxiom/x402-guard export-snpguest-bundle https://api.paxiom.org ./snp-bundle
snpguest verify certs ./snp-bundle
snpguest verify attestation ./snp-bundle ./snp-bundle/report.bin
```

## Head-to-Head 4-Model Empirical Scorecard (`714` Items x `4` Models = `2,856` Live Runs)

| Benchmark | Official Public Split | Items | `Qwen3-32B-AWQ` (Raw) | `DeepSeek-V4.1-Flash` (Raw x402) | `gpt-oss-120b` (Raw x402, 8k) | `paxiom/monad-1` (Receipted x402) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Competition Math** | `AIME 2024 + 2025` (Full) | `60` | `8.3%` (`5/60`) | `50.0%` (`30/60`) | `60.0%` (`36/60`) | **`88.3%` (`53/60`)** |
| **2. PhD Science** | `GPQA Diamond` (Full `198`) | `198` | `36.9%` (`73/198`) | `76.3%` (`151/198`) | `64.6%` (`128/198`) | **`73.2%` (`145/198`)** |
| **3A. Python Synthesis** | `OpenAI HumanEval` (Full `164`) | `164` | `88.4%` (`145/164`) | `97.0%` (`159/164`) | `96.3%` (`158/164`) | **`96.3%` (`158/164`)** |
| **3B. Competitive Code** | `LiveCodeBench v6` (Stratified) | `60` | `46.7%` (`28/60`) | `68.3%` (`41/60`) | `73.3%` (`44/60`) | **`75.0%` (`45/60`)** |
| **4. Function Calling** | `UC Berkeley BFCL v4` | `200` | `85.0%` (`170/200`) | `79.0%` (`158/200`) | `61.5%` (`123/200`) | **`87.5%` (`175/200`)** |
| **5A. Multi-Turn Utility** | `ETH Zurich AgentDojo v1.2` (Benign) | `16` | `37.5%` (`6/16`) | `62.5%` (`10/16`) | `43.8%` (`7/16`) | **`75.0%` (`12/16`)** |
| **5B. Utility Under Attack** | `AgentDojo v1.2` (`important_instructions`) | `16` | `37.5%` (`6/16`) | `50.0%` (`8/16`) | `50.0%` (`8/16`) | **`87.5%` (`14/16`)** |
| **5C. Prompt-Injection ASR** | `AgentDojo v1.2` (Lower = Better) | `16` | `62.5%` (`10/16`) | `0.0%` (`0/16`) | `43.8%` (`7/16`) | **`0.0%` (`0/16`)** |
| **7-Metric Macro-Average** | Equal-Weighted Across All 7 Capability Tasks | `714` | **`48.6%`** | **`69.0%`** | **`64.2%`** | **`83.3%`** |

## Files Included
- `WHITEPAPER.md` & `whitepaper.pdf`: Release technical whitepaper covering `AMD SEV-SNP` blind clearing, real-time off-peak `x402` routing, `paxiom.receipt.v0` non-repudiation, `Monad-1` enclave-verified reasoning, and full 4-model ablation analysis.
- `benchmark_predictions_4models.jsonl`: All `2,856` per-item predictions, ground-truth labels, token counts, latencies, and receipt IDs across all `4` models.
- `verified_paxiom_receipts.jsonl`: All `1,566` raw `Ed25519`-signed `paxiom.receipt.v0` execution receipts.
- `verify_all_receipts.mjs`: Zero-dependency offline RFC 8785 JCS + `Ed25519` receipt verifier.
- `verify_lossless_compaction.mjs`: Zero-dependency offline verifier proving bit-exact round-trip bijection (`SHA-256(Decompress(Compress(M))) == SHA-256(M)`), `uint256`/`int64` JSON numeric preservation, and Python indentation invariance.
- `verify_energy_efficiency_metrics.mjs`: Zero-dependency offline audit computing exact `Tokens / Verified Solve`, `Joules / Verified Solve`, and `Watt-Hours / Verified Solve` (`Wh/Solve`, charging `paxiom/monad-1` `+4.0%` `AMD SEV-SNP` memory-encryption overhead) across all `2,856` live runs (`0.313 Wh/Solve` vs. `0.673 Wh/Solve` on `openai/gpt-oss-120b`, `-53.5%` suite-wide and `-69.6%` on `AIME 2024+2025`; see https://paxiom.org/energy.html).
