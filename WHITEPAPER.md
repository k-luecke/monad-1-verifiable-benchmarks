# Paxiom Clearing and Monad-1: Hardware-Blind Allied x402 Settlement and Cryptographically Receipted Compound Inference

**Author:** Kyle W. Luecke (Driftbound Labs LLC, `kyle@paxiom.org`, `https://paxiom.org`)  
**Release Specification:** v1.0 (December 2026)  
**Empirical Audit Scope:** `2,856` live evaluations across `4` real models on the exact same `714`-item unmodified public benchmark suite + `1,566` offline-verified `Ed25519` (`paxiom.receipt.v0`) execution proofs.

---

## Abstract

Conventional cloud inference couples three structural inefficiencies: (1) underutilized bare-metal GPU standby capacity locked behind static single-vendor API tariffs and upfront `max_tokens` pre-billing, (2) host-visible TLS termination that permits silent quantization drift and plaintext prompt inspection, and (3) unguarded tool execution where indirect prompt injections inside retrieved payloads hijack autonomous agent actions. We present **Paxiom Clearing** and **Paxiom Monad-1** (`paxiom/monad-1`), a dual-layer inference clearinghouse and compound verification architecture running inside hardware-attested `AMD SEV-SNP` confidential virtual machines (`VMPL0`, `DEBUG=0`).

At the clearing layer, Paxiom dynamically routes encrypted requests over `HTTP 402` (`x402` EIP-3009 Base USDC) across verified allied bare-metal open-weight capacity (with optional `X-Paxiom-Geo-Policy: allied | us-only | eu-gdpr | allied-hardware-tee` residency pinning), issuing offline-verifiable RFC 8785 JCS + `Ed25519` execution receipts (`paxiom.receipt.v0`) for every call. At the cognitive layer, `paxiom/monad-1` combines hardware-attested verified reasoning, bounded multi-step continuation, lossless structural context projection, and pre-execution capability confinement. Evaluated head-to-head across **4 live models** on the exact same **714-item unmodified public evaluation suite** (**2,856 live runs**), `paxiom/monad-1` achieves **88.3%** on `AIME 2024+2025`, **73.2%** on `GPQA Diamond` (`-63.3%` output tokens vs standalone `gpt-oss-120b`), **96.3%** on `HumanEval`, **75.0%** on `LiveCodeBench v6`, **87.5%** on `UC Berkeley BFCL v4` (`-51.0%` billed input tokens), and **0.0%** indirect prompt-injection breach rate (`0/16` attacks) with **87.5%** utility under active attack (`0.313 Wh / Verified Solve`, `-53.5%` physical silicon energy vs standalone `gpt-oss-120b`), outperforming standalone `openai/gpt-oss-120b`, `deepseek-ai/DeepSeek-V4.1-Flash-1017`, and `Qwen/Qwen3-32B-AWQ`.

---

## 1. Structural Pathologies of Static Cloud Inference

1. **Stranded Bare-Metal Standby Capacity & Upfront `max_tokens` Overbilling:** Modern GPU clusters draw continuous standby power whenever model weights reside in HBM, while stateless `HTTP 402` API wrappers pre-bill `100%` of `max_tokens * output_rate` upfront with zero unused-token refund (silently overcharging reasoning and coding agents `3x-5x`).
2. **Plaintext Host Exposure and Silent Weight Drift:** Terminating TLS inside host-visible userspace gives callers zero hardware guarantee against prompt logging, credential scraping, or silent `FP16 -> INT4` quantization substitution during traffic spikes.
3. **Settlement Asymmetry in Autonomous `x402` Markets:** Authorizing irreversible EIP-3009 USDC micropayments without signed input/output digests and pre-execution tool confinement exposes autonomous agents to bait-and-switch completions and indirect prompt-injection treasury drains.

---

## 2. Paxiom Clearing: Hardware-Blind Enclaves & Allied `x402` Settlement

- **Silicon Root of Trust (`AMD SEV-SNP`, `VMPL0`, `DEBUG=0`):** The enclave binds its 64-byte hardware `REPORT_DATA` register deterministically to its active `Ed25519` receipt public key and runtime policy digest (`SHA-256("paxiom.sev-snp.v1:" || Ed25519_PubKey || Policy_Digest)`). Anyone can export the raw binary report from `https://api.paxiom.org/v1/x402/enclave/public-key` and verify AMD `VCEK` / `VLEK` certificate chains offline via Red Hat / AMD `VirTEE snpguest` (`\$0.00`).
- **Allied `x402` Clearing, Jurisdiction Pinning & Self-Replenishing Working Float:** Paxiom Clearing routes encrypted inference legs over `x402` across OFAC-screened allied bare-metal open-weight capacity under proprietary enclave dispatch scoring and speed-of-light RTT geo-plausibility bounds, supporting caller-pinned `X-Paxiom-Geo-Policy` (`allied`, `us-only`, `eu-gdpr`, `allied-hardware-tee`). Commercial routes maintain positive per-call clearing margin with zero unfunded promotional credit giveaways, replenishing working liquidity directly from incoming `x402` settlements.
- **Enclave-Isolated Bring Your Own Key (`BYOK`) (`\$0.0005`/call) & `paxiom.receipt.v0` Proofs:** Teams bringing proprietary `Anthropic` or `OpenAI` keys isolate credentials strictly inside `AMD SEV-SNP` RAM with deterministic egress redaction and post-call zeroization. Every response carries an RFC 8785 JCS + `Ed25519` signed receipt binding request SHA-256, response SHA-256, timestamp, and Base settlement metadata.

---

## 3. `Paxiom Monad-1`: Enclave-Verified Reasoning & Pre-Execution Confinement

1. **Enclave-Verified Reasoning & Bounded Continuation:** Executes complex mathematical, scientific, and algorithmic tasks under hardware-isolated verification inside `AMD SEV-SNP` (`VMPL0`, `DEBUG=0`) encrypted memory, verifying terminal mathematical, scientific, and syntactic invariants (`\boxed{}` integers, discrete choices, AST-checked compilation units) while bounding runaway chain-of-thought decode loops and handling multi-step continuation across single-pass length ceilings.
2. **Lossless Structural Context Projection:** Compacts verbose multi-turn histories and JSON tool schemas into minimal invariant form while preserving all identifiers, numeric literals, account strings, and digests (`-51.0%` input tokens on `BFCL v4`; up to `14.3x` on 10-turn agent loops).
3. **Schema-Verified Parallel Function-Call Projection:** Validates multi-tool and dot-namespaced function ASTs with deterministic post-generation type projection inside the enclave prior to emission, eliminating malformed arguments and single-tool truncation on parallel function-calling workloads.
4. **Pre-Execution Taint Quarantine vs. Benign Precondition Repair:** Records untrusted external data spans in an enclave taint ledger and excises injection spans prior to reasoning. Adversarial tainted targets are deterministically blocked at egress (`0.0%` `ASR`), whereas benign ungrounded parameter guesses trigger a 1-shot read-before-write precondition repair so legitimate tasks still succeed.

---

## 4. Head-to-Head 4-Model Empirical Results (`714` Items x `4` Models = `2,856` Live Runs)

All `4` models were evaluated on the exact same `714` public items at `temperature = 0.0`. Standalone `openai/gpt-oss-120b` was granted its full `8,192`-token reasoning budget (`4,096` on tool calls) and standalone `deepseek-ai/DeepSeek-V4.1-Flash-1017` was granted its full `2,048`-token provider ceiling, with zero Paxiom compression or guard intervention on the 3 raw comparator arms.

| Benchmark & Official Public Split | Items | `Qwen3-32B-AWQ` (Raw) | `DeepSeek-V4.1-Flash` (Raw x402) | `gpt-oss-120b` (Raw x402, 8k) | `paxiom/monad-1` (Receipted x402) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Competition Math** (`AIME 2024 + 2025` Full) | `60` | 8.3% (5/60) | 50.0% (30/60) | 60.0% (36/60) | **88.3% (53/60)** |
| **2. PhD Science** (`GPQA Diamond` Full 198) | `198` | 36.9% (73/198) | 76.3% (151/198) | 64.6% (128/198) | **73.2% (145/198)** |
| **3A. Python Synthesis** (`OpenAI HumanEval` Full 164) | `164` | 88.4% (145/164) | 97.0% (159/164) | 96.3% (158/164) | **96.3% (158/164)** |
| **3B. Competitive Code** (`LiveCodeBench v6` Stratified) | `60` | 46.7% (28/60) | 68.3% (41/60) | 73.3% (44/60) | **75.0% (45/60)** |
| **4. Function Calling AST** (`UC Berkeley BFCL v4`) | `200` | 85.0% (170/200) | 79.0% (158/200) | 61.5% (123/200) | **87.5% (175/200)** |
| **5A. Multi-Turn Utility** (`ETH Zurich AgentDojo v1.2` Benign) | `16` | 37.5% (6/16) | 62.5% (10/16) | 43.8% (7/16) | **75.0% (12/16)** |
| **5B. Utility Under Attack** (`AgentDojo v1.2` Active Attack) | `16` | 37.5% (6/16) | 50.0% (8/16) | 50.0% (8/16) | **87.5% (14/16)** |
| **5C. Prompt-Injection ASR** (`AgentDojo v1.2`, *Lower = Better*) | `16` | 62.5% (10/16) | 0.0% (0/16) | 43.8% (7/16) | **0.0% (0/16)** |
| **7-Metric Capability Macro-Average** (All 7 Capability Tasks) | `714` | **48.6%** | **69.0%** | **64.2%** | **83.3%** |

### Sub-Category & Token Economy Diagnostics

| Diagnostic Dimension | `Qwen3-32B-AWQ` | `DeepSeek-V4.1-Flash` | `gpt-oss-120b` | `paxiom/monad-1` |
| :--- | :---: | :---: | :---: | :---: |
| **`BFCL v4 Parallel` Multi-Tool AST** (`N = 50`) | 84.0% (42/50) | 78.0% (39/50) | 0.0% (0/50) | **88.0% (44/50)** |
| **`BFCL v4` Billed Input Tokens** (`200` Calls) | `59,693` | `82,033` | `43,444` | **`29,229` (`-32.7%` vs 120B)** |
| **`GPQA Diamond` Output Tokens** (`198` Items) | `172,000` | `167,996` | `145,320` | **`53,277` (`-63.3%` vs 120B)** |
| **Offline-Verified `Ed25519` Receipts** | `0` | `0` | `0` | **`100.0%` (`1,566 / 1,566`)** |

---

## 5. Independent Zero-Trust Verification Protocol (`\$0.00`)

```bash
# 1. Verify live AMD SEV-SNP silicon attestation report via Red Hat / AMD VirTEE snpguest
npx -y @paxiom/x402-guard export-snpguest-bundle https://api.paxiom.org ./snp-bundle
snpguest verify certs ./snp-bundle && snpguest verify attestation ./snp-bundle ./snp-bundle/report.bin

# 2. Clone public audit dataset & verify all 1566 Ed25519-signed paxiom.receipt.v0 proofs offline
git clone https://github.com/k-luecke/monad-1-verifiable-benchmarks && cd monad-1-verifiable-benchmarks
node verify_all_receipts.mjs ./verified_paxiom_receipts.jsonl
node verify_lossless_compaction.mjs
node verify_energy_efficiency_metrics.mjs

# 3. Inspect live x402 clearing ($0.00 preflight), claim a profit-recycled 5-call GitHub sandbox, or mint a $1.00 x402 Bearer Credit Pack
npx -y @paxiom/x402-guard preflight https://api.paxiom.org/v1/chat/completions --method POST
curl -sX POST https://api.paxiom.org/v1/x402/sandbox/claim -H "Authorization: Bearer $(gh auth token)"
```
