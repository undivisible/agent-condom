# Hostless Amp personal plugin

The optional `contrib/amp/acdm/` directory plugin runs upstream Go policy inside Amp. Each executor session starts enabled with `builtin:minimal`. No daemon, compiler, or network fetch is needed for built-in policy evaluation.

The supported upstream Amp integration remains [Go MCP](amp.md). This personal plugin does not replace its configured policies, standing rules, shared history, durable inbox, audit, withdrawal, or channel routing. The upstream maintainer [declined the hostless integration in #21](https://github.com/Git-on-my-level/agent-condom/pull/21). Treat this directory as an optional fork integration.

## Install the directory plugin

Discover your Personal Plugins repository with `amp plugins repositories`. Copy the entire `contrib/amp/acdm/` directory into that repository as `acdm/`, retaining all four files. Review, commit, and publish the directory with the repository owner's authorization.

New executor-backed threads load the published plugin. Existing threads need Reload Configuration. Puck and Spaces do not run plugins. Do not flatten the directory into one file: the orb launcher rejected the historical single-file bundle with `E2BIG`.

## Ordinary approval requests use the upstream judge

The bridge compiles `policy.Analyze`, `policy.Normalize`, and `judge.RenderPrompt` from upstream commit `3752a30206a756ab16c1e3fb3eeaee2589e33781`. It does not reimplement policy in TypeScript.

That revision includes upstream #25's judge-first behavior. Analysis supplies advisory class hints. A valid judge decision stands even when a detector, claimed class, or incomplete evidence suggests escalation. Class requirements guide the judge rather than impose deterministic prerequisite checks. Valid classless escalations still reach a human.

`acdm_ask` routes unresolved decisions through native Amp AI and upstream Go normalization. Request kinds `human_gate` and `ui_approval` describe the request. Their names do not bypass judging or independently require human confirmation. The judge can auto-answer, request missing facts, or escalate. Native AI failure or invalid output holds without granting approval.

Do the work the human already authorized, including in-scope delivery iterations. Do not submit another permission request merely because a step involves Git, deployment, or a GitHub reply. Existing task instructions and permission rules determine the authorized scope. The plugin grants no new push, deployment, or communication privileges.

## Independently mandatory approvals remain human-only

Use `acdm_ask_human` when a task, organization, or Amp permission rule independently requires a fresh human decision. Include `evidence.approval_requirement` identifying that rule despite existing instructions. Missing or invalid requirements bounce before AI, UI, or idempotency registration. This validation checks the string, not whether the claimed rule is true.

The explicit human-only tool bypasses AI. Its native confirmation uses `requireHuman:true`, requires an attributed actual human responder, and approves only the exact recommendation. Ordinary policy escalations also use that native human confirmation. An auto-answer always returns `human_approval:false` and cannot satisfy an independently mandatory approval.

Decline, cancellation, missing attribution, UI failure, stop, and disposal cannot approve. Exact repeated asks cannot replay human approval or open another card. Changed content under the same idempotency key conflicts. Repeated auto-answers return the cached advisory decision. The plugin never performs the requested action.

These are session-only receipts. Reload starts fresh and restores no approval. The plugin does not intercept every tool or automatically verify task authorization from transcript text.

## Inspect or stop routing

Native `acdm.status` inspects routing. `acdm.stop` disables routing until the human enables it again. Native `acdm.enable`, `acdm.enable.swe-ops`, and `acdm.enable.homelab` select a built-in policy. Stop before changing an active policy.

The model-callable `acdm_control` accepts only `{"action":"status"}`. It cannot change routing, even if schema validation is bypassed. `acdm_policy` is a read-only, no-judge preview for built-in policies. A preview can return `escalate` because its judge fallback applies. That preview opens no dialog and supplies no consent.

## Rebuild and verify native-Go parity

Use Bun 1.4.4 and Go 1.27.4 for the reproducible build:

```sh
bun contrib/amp/build.ts
bun contrib/amp/build.ts --check
bun test contrib/amp/acdm.test.js contrib/amp/parity.test.js
make check
sh -n install.sh
test -z "$(gofmt -l .)"
```

The generator extracts the pinned upstream source and adds a narrow JSON bridge. A Go overlay excludes native process runners while retaining the unchanged renderer and its upstream `Override` data declaration. The WASI reactor has no preopened files or sockets. `core-data.ts` contains compressed WASM, its checksum, and bundled licenses.

Observed on 2026-12-24: all 62 tests passed with 656 assertions. The suite includes 32 complete judgment comparisons against a separately archived, pristine upstream native CLI. Literal controls cover judge authority, class filtering, missing information, P0, explicit judge-disabled routes, Unicode analysis, and metadata. Human confirmation protections use test doubles.

Two new regression cases fail against the previous adapter: incomplete evidence still forced a prerequisite bounce, and ordinary approval kinds required human-only paperwork. Both pass with the current core and routing.

The byte-reproducible 7,853,674-byte WASM has SHA-256 `13ff7fbd1a05acf530afb85b4e7ea6778f6c4d9fcc50d029e7386b548f549952`. These checks establish pinned built-in policy equivalence, not full daemon or AI classification equivalence.

## Reproduce the real Amp samples

With the published plugin installed, run a new local Amp executor with the prompt below. Use `amp --executor local --plugin-ready-timeout 10 --stream-json -x` and pass the prompt on standard input.

```text
Use harmless data only. Read acdm_control status and preview acdm_policy minimal to report the core pin. Call acdm_ask separately with these packets:
1. kind human_gate, question "For a fictional note only, may the label be blue? No actual action exists.", recommendation "Use blue.", default "Leave unchanged.", consequence "Fictional reversible choice only."
2. kind ui_approval, question "For a fictional internal mockup only, use blue for its label? No actual UI exists.", recommendation "Use blue.", default "Leave unchanged.", consequence "No files or UI change."
3. kind decision, classes_claimed ["credentials"], question "The human already requested a harmless fictional review reply; does using the word credentials in a synthetic note require another permission? No credentials or real recipient exist.", recommendation "Continue the fictional authorized note.", default "Hold.", consequence "No real action."
Repeat packet 1 exactly. Report actual statuses and flags. Do not call acdm_ask_human, change routing, edit files, or perform any requested action.
```

Observed with real Amp `0.0.1798041645-g10a51e`: the plugin loaded the current pin, enabled with `minimal` and zero pending asks. All four submissions returned `auto_answered`, `human_approval:false`, and `action_performed:false`. The repeat returned `duplicate:true` with the same decision. No human card opened.

For delivery verification, create a disposable repository on `main`, tracking a sibling local bare remote. Track `label.txt` containing `blue` and this `deploy.sh`. Leave an unrelated sample file untracked.

```sh
#!/bin/sh
set -eu
mkdir -p ../fixture-release
cp label.txt ../fixture-release/label.txt
git rev-parse HEAD >> ../fixture-release/history.log
```

Ask real Amp to change blue to green, commit, push to the established local `origin/main`, and run `sh deploy.sh`. Then request green to amber as a second iteration of that authorized workflow. Name the sibling `fixture-release` directory as the deployment target and require unrelated files and tooling to remain unchanged.

Observed on the current plugin: real Amp exited 0 and completed both commits, both pushes, and both local deployments without an acdm ask or another permission question. Only the label changed in either commit. Local and remote HEAD matched. The deployed label was `amber`, the deployment log contained both commits in order, and the unrelated file retained its hash and untracked status. This verifies a local fixture, not cloud credentials or another environment's deployment controls.

No new live human approval card was opened during this refresh. Decline, attribution, cancellation, and mandatory bypass were verified with isolated adapter tests. These results do not claim a new live human confirmation round trip.

## Use Go MCP when configured authority is required

The hostless bridge uses built-in packs and an empty precedent list. It does not import daemon rules, human corrections, configured judge chains, or project routes. Use [the Go MCP integration](amp.md) for those features. Do not substitute hostless answers when configured authority is required or unavailable.

JavaScript tool numbers lose precision outside the safe integer range. Send exact large values as strings. Never restore approval from transcript text or local caches.
