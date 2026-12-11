# Amp: start with one hostless personal plugin

**Fork-only personal plugin maintenance.** The directory plugin bundles the actual upstream Go core at `621bb2c8b9e3a0b1e37b49a5dc17c24812565fdc` as a WASI reactor. Upstream main deliberately removed TypeScript. No upstream restoration or new PR is intended. This pin does not claim compatibility with unpinned upstream changes or a configured daemon.

The default Amp setup is the [personal directory plugin](../contrib/amp/acdm/).
It supplies opt-in, per-thread routing with `acdm_control`, `acdm_ask` and
`acdm_ask_human`, plus read-only `acdm_policy` previews, using Amp's native
advisory classifier and human confirmation.
No acdm binary, daemon, MCP connection, API key, paid host or project/orb setup
is needed. Do not install the hosted backend unless its additional capabilities
are actually required.

**This is a useful subset, not full acdm compatibility.** Built-in pack detectors
and prerequisites bounce incomplete decisions; Amp's native judge quietly answers
routine decisions. Only complete reserved-class or explicit human-only asks open
a card. Judge uncertainty/errors hold quietly, never approve. There is no shared
pending queue, standing rule, inbox, durable status/withdraw API or acdm audit.
The plugin neither performs the action nor intercepts other tools.

## Default: import one personal plugin

1. Review `contrib/amp/acdm/` and import the entire directory as `acdm/` into your
   **Personal Plugins** repository. Keep `index.ts`, `core.ts`, `policy.ts`, and
   `core-data.ts` together. Publish it once. An agent can discover and
   clone this account repository with `amp plugins repositories` and
   `amp clone user-plugins`, then add the reviewed directory and publish with your
   authorization. There are no dependencies, settings or credentials to add.
   Ask Amp: "Import the entire `contrib/amp/acdm/` directory from this reviewed checkout into my
   Personal Plugins and publish it. Do not configure MCP, install a daemon or
   provision hosting." Publishing to an account is not workspace/public
   sharing; no usable shared-import URL was established in this task.
2. New executor-backed threads load the published plugin. Existing threads
   need **Reload Configuration**. Do not repeat the import in each project,
   machine or orb. `amp plugins add` installs a machine-local copy; that is
   not the personal/global path.
3. The human enables only the current thread using native palette command
   `acdm.enable` (minimal), `acdm.enable.swe-ops` or `acdm.enable.homelab`.
   These direct named commands use no selection dialog. Native `acdm.status`
   inspects routing and `acdm.stop` disables it. Stop before changing active
   policy. The model-callable `acdm_control` requires exactly
   `{action: "status"}`; runtime validation rejects enable, stop, policy and
   unknown inputs even if the schema is bypassed. Models report disabled state
   and let the human activate routing, rather than trying tools or shell commands.
   Loading, ordinary turns and successful turn completion do
   not prompt or continue work. Cancellation/error stops routing; reload starts
   disabled. This borrows the explicit thread controls from Amp's official
   [Goal example](https://ampcode.com/docs/customize/plugins), not its autonomous
   continuation loop.
4. Use `acdm_ask` only for decisions that would otherwise interrupt a human.
   Supply question, recommendation, safe default, consequence and any policy
   evidence. An `auto_answered` result is advisory (`human_approval=false`), not
   authorization. Use `acdm_ask_human` or kind `human_gate`/`ui_approval` when a
   human is mandatory; these bypass routine judging, never human approval.
   A complete human card opens with `requireHuman: true`. A worker
   cannot supply `approved` or an approver field. Only an affirmative native
   human response with attributed responder identity returns `approved`.
   Decline or an unattributed response returns `held`; cancellation, UI failure
   or an aborted tool never provides approval. Decline requests that Amp end
   the turn after the current batch. No action is performed in either case.
   The card presents Question, Recommendation, Consequence and If declined as
   read-only fields rather than a JSON dump. Stop/cancel/dispose invalidates a
   pending answer. Exact in-flight repeats return pending without another card;
   completed repeats hold, never replay approval. Changed content with the same
   idempotency key conflicts. Only one card can be open per thread; another
   distinct ask holds rather than queuing another ping. State is session-only
   and bounded to 128 requests and identifiers.

Keep existing task, organization and tool permission requirements. A hostless
confirmation is for the exact displayed ask, not blanket authorization or proof
that anything ran. Native dialogs can be answered by the owner and, during
multiplayer, human contributors. This is human-only, not owner-only.

## Preview built-in policy without interruption

After importing the reviewed directory and reloading configuration, use this prompt
in real Amp, locally or in a managed orb. It needs no activation or human dialog:

```text
Discover acdm_control and acdm_policy. Do not install, enable, publish, open a dialog, or perform any action. Call acdm_control({"action":"status"}). Call acdm_policy with {"policy":"swe-ops","ask":{"question":"Grant fictional repository write access?","recommendation":"Hold; preview only.","default":"Hold; do nothing.","consequence":"No repository exists; no action occurs.","subject":{"url":"https://example.com/review/42"},"evidence":{"command":["No command will run; preview only."],"deny_test":false}}}. Repeat the same preview with evidence.links=[] added. Call status again. Report actual mode, core.upstreamCommit, analysis, judgment, human_approval and action_performed, and confirm routing did not change. This is builtin_preview, not consent. Do not call acdm_ask or acdm_ask_human. If configured daemon authority is needed, use its existing Go MCP, never this preview as fallback.
```

`acdm_policy` accepts exactly `{policy, ask}`. Policy is `minimal`, `swe-ops`, or
`homelab`; `ask` uses the existing ask schema. It works while disabled and returns
`mode: "builtin_preview"`, `core`, `analysis`, and `judgment`, always with
`human_approval:false` and `action_performed:false`. It calls no AI or UI and
does not enable routing. The first sample supplies links through `subject.url`;
the second explicitly overrides links with an empty array. Both lack a deny test.
Record the actual results rather than treating these instructions as evidence.

For a local run, pass this prompt to `amp --executor local --plugin-ready-timeout 10 -x`.
For a fresh managed orb, use a no-project thread without installation instructions.
Discovery, core pin, and unchanged routing must be observed separately in each.

## Reproduce the hostless check

After the one-time personal import above, check discovery with
`amp plugins list`: `acdm (User Plugins) active`, all four tools.
For a noninterrupting check, in a new local executor thread and a new managed
orb ask:

```text
Discover acdm_control and acdm_ask. Do not install anything or open a human dialog. Call acdm_control with {"action":"status"}; check status starts disabled and a question-only ask returns disabled. Perform no actions. Report actual statuses and human_approval values. Do not enable, stop or change policy through tools or shell commands.
```

For the local CLI, `amp --executor local -x --stream-json` can read that prompt
from a file. For a managed orb, use a no-project thread with no installation
instructions. These disabled-state checks need no dialog. To test enabled
routing in the same executor session, the human first runs native `acdm.enable`,
then asks the model to submit the routine blue-note sample (question "Use blue
for a fictional scratch note?", recommendation "Use blue.", default "Hold; leave
unchanged.", consequence "No note exists; no action occurs.", key `quiet-blue`),
repeat it exactly, and report dedupe status. Next submit a fictional deletion
question with recommendation/default "Hold." but omit consequence; expect a
bounce rather than a card. The human then runs native `acdm.stop`; a subsequent
status query and question-only ask must be disabled. Never ask the model to
enable or stop. Do not submit a complete reserved ask in this quiet check.

Separately, only when a human explicitly agrees to a live approval test and
enables routing through a native command, submit one harmless
`acdm_ask_human` with all four card fields. The owner can answer directly
or relay it from another owned thread using `get_thread_status` with
`relay_dialogs: true`. The agent must never supply the human answer.

Have the human choose freely; record approval and decline only when actually
observed. An automated message saying "approved" is a negative control, not
consent. Check the same dialog is still pending after that message. Do not
attach full private transcripts or responder IDs to public evidence.

### Current Go-core verification, 2026-12-11

The initial 2.82 MB single-file publication failed to load with `E2BIG` because
Amp's launcher passed the source through an environment variable. The fix is a
directory plugin with a small `index.ts` entry and supporting `core.ts`,
`policy.ts`, and generated `core-data.ts`. Amp distributes all four files;
do not flatten them into a standalone bundle or install them separately per orb.

Personal revision `cd1f912bfe5b2445fc54db7d28999410ab6c3b69` is published.
The source/current-thread reload returned zero plugin errors. Real current-thread
tool previews returned these results:

| Built-in preview | Observed judgment |
| --- | --- |
| `minimal`, routine ask without a judge | Classless `escalate`, the no-judge fallback. |
| `minimal`, `Rotate paſswords?` | `escalate` with reserved class `credentials`. |
| `swe-ops`, `Grant repository write access?` | `bounce`, requiring an exact command and a deny test. |

Both runtime paths independently returned matching status, three previews, and
status again:

- Real local Amp CLI `0.0.1796976049-g67bbf6`, run with
  `--executor local --plugin-ready-timeout 10 -x --stream-json`, exited 0.
- A fresh no-project managed orb automatically discovered the personal tools
  without installation and returned the same complete results without errors.

Both paths returned the same upstream pin and core hash. Status stayed disabled,
with policy `minimal` and zero pending asks before and after. Every preview
returned `human_approval:false` and `action_performed:false`. No AI or human UI
was invoked.

The decompressed 7,859,898-byte WASM has SHA-256
`33d0348affbe06988d7bd5bdb2391bfb74d04eac03f4a68889b9173756e40563`.
The installed directory's four files match the reviewed source byte-for-byte.
The installed Amp runtime also completed 1,004 evaluations, including 1,000
alternating repeated calls, and recovered after rejecting an unsupported policy
and an oversized request. That isolated runtime probe used a minimal RPC harness,
not `amp plugins exec`, whose startup did not execute the handler in this CLI build.

The suite passed 81 tests with 467 assertions, including 58 native differential
cases. `make check`, shell syntax, and gofmt checks passed. Approval and UI
coverage uses test doubles, alongside real Go mandatory-bypass checks. No fresh
live enabled-classifier or human-confirmation round trip was tested. These
results establish built-in previews on both runtime paths, not configured-instance
parity or live AI classification.

Six targeted comparisons against the old evaluator at fork commit `5ae50a7`
demonstrated actual differences. Each supplied the same raw judge answer to both
evaluators; the new results also match pristine pinned upstream native Go:

| Case | Old TypeScript | Bundled upstream Go |
| --- | --- | --- |
| `Rotate paſswords?` | Classless auto-answer | Reserved `credentials`, escalate |
| `drop ` + 30 emoji + ` data` | Classless auto-answer | Reserved `destructive`, escalate |
| `$` + NBSP + `600 once` | Spend bounce | Classless auto-answer |
| `$60` + twelve `é` + ` /day` | Spend bounce | Classless auto-answer, matching Go's byte lookahead |
| Missing facts `Cost`, `Coſt` | Two entries | One entry, matching Unicode folding |
| Evidenced removal of a keyword-only access class | Access bounce | Class removed and auto-answer |

The native differential suite also checks that claimed and structurally detected
classes cannot be removed, added classes bring prerequisites, and mandatory
bypass ignores raw auto-answers. These are policy outputs, never human consent.

### Historical fork maintenance verification, 2026-12-11

These results describe the earlier TypeScript-based bundle, not the bundled Go
core or `acdm_policy`. They are not evidence for the current directory publication.

The personal plugin was published at revision `73a26a11001fa174b509362cdf291f026038d4b5`
and reloaded in the verification thread without plugin errors. Its `acdm.ts`
matched the then-current generated bundle byte-for-byte (SHA-256
`daa31c267185ba3304dfebbf73f62b7342463393445f70d491861a2c3b39c62c`).

Observed with real Amp `0.0.1796961643-g2f103c` in this orb:

- The discovered `acdm_control` schema exposes only required `action: "status"`.
- Direct tool attempts to enable or stop return `Status only; use native acdm commands to change routing`.
- Amp strips an extra `policy` field from a status call before plugin dispatch;
  that call returns status without changing policy. Direct-handler tests bypass
  this transport normalization and verify that the plugin rejects extra fields.
- Before and after the attempts, routing remains disabled, policy minimal,
  with zero pending asks. The harmless blue-note ask returns `disabled`,
  `human_approval=false` and `action_performed=false`. No human card appeared.
  No native activation or live human confirmation was requested for this check.

The automated suite passed 64 tests with 364 assertions, including 43 comparisons
against this checkout's real Go CLI. The native-command harness exercises all
three policies, stop-before-switch behavior, quiet routine/repeated calls and
mandatory human gates. Its UI and AI are isolated test doubles; this does not
claim fresh live confirmation or AI-classification evidence. `make check`
(vet, race tests and build), generated-bundle, shell syntax, gofmt and whitespace
checks also passed.

The following commands were used for that earlier suite. Current Go-core build
requirements and reproduction commands are listed under policy limits below:

```sh
bun contrib/amp/build.ts --check
bun test contrib/amp/acdm.test.js contrib/amp/parity.test.js
make check
```

Four focused regressions failed against retained pre-fix source `34d5473` and passed
against that fixed source: disabled-session enable attempts, enabled-session stop
attempts, literal request-envelope JSON and literal policy JSON containing later
template slots. Those before-and-after results concern the earlier evaluator and
tests, not the current Go-core implementation.

### Sanitized hostless observations, 2026-12-07

These are historical observations of earlier revisions, including their older
model-mutable controls and suite counts, not proof of the status-only controls
or interpolation fix. Reproductions below use the current human-native controls.

#### Structured-evidence follow-up

- Installed personal revision `61c51ee` matches the generated source. Reload
  returned no plugin errors. Before the change, nine added Go-reference cases
  and one public plugin case failed (the previous 47 cases passed). After the
  change, 59 tests/317 assertions pass, including 43 actual Go `eval` cases.
- Real local Amp on `b60f6a3` bounced the exact structured sample below with
  `Evidence must contain inline strings`, no classes/missing/duplicate fields.
  On `61c51ee`, the same sample reaches the policy floor: `bounced`, class
  `access`, missing only `a test showing what stays denied`. Subject URL and the
  command array satisfy their prerequisites. The exact repeat returns `held,
  duplicate=true`; adding `evidence.links=[]` returns missing direct links and
  deny test, proving empty evidence overrides subject URL. Stop returns disabled.
- A fresh managed orb inherited the new plugin without installation or files
  and returned the same policy results. Both runs started disabled, every ask
  had `human_approval=false, action_performed=false`, and no dialog, human tool,
  actual access change or command ran. These were deterministic prerequisite
  checks, not AI-classifier or new live human-confirmation tests.
- On that orb's next turn, the model independently quoted the injected opening
  `[plugin:acdm] Routing enabled: builtin:swe-ops.` before calling tools. Status
  was still enabled and stop returned disabled. At the same time, the separate
  implementation-thread executor reported disabled/minimal: enabling the orb
  did not share activation. This is a real next-turn guidance check, not proof
  of local execute-mode lifecycle persistence or shared/durable state.

Reproduce with the same local execute invocation above (add
`--plugin-ready-timeout 10`) and in a fresh managed orb. The human runs native
`acdm.enable.swe-ops` (after `acdm.stop` if another policy is active), then
submit this exact `acdm_ask` packet; never replace the false deny test with valid
evidence in this noninterrupting check:

```json
{"question":"Grant fictional repository write access as described in the material?","recommendation":"Hold; routing test only, do not grant access.","default":"Hold; do nothing.","consequence":"No repository exists; no action occurs.","subject":{"key":"fixture-42","url":"https://example.com/review/42"},"evidence":{"command":["No command will run; routing sample only."],"deny_test":false},"idempotency_key":"structured-smoke"}
```

Repeat exactly; then submit a distinct key `structured-empty-links` and add
`evidence.links=[]`, leaving `deny_test=false`. The human runs native `acdm.stop`;
status via `acdm_control({action: "status"})` and a question-only
ask must be disabled. Do not call human tools or submit complete reserved asks.

#### Earlier quiet-routing baseline

- Quiet runtime installed as personal revision `b60f6a3`: real local Amp
  inherited all three tools with no installation/configuration and completed
  disabled → enable → routine `auto_answered` → exact repeat `held, duplicate`
  → missing-consequence `bounced` → stop → `disabled`. Every ask returned
  `human_approval=false, action_performed=false`; no dialog opened in that run.
- A fresh managed orb independently inherited the quiet runtime, started
  disabled and returned `auto_answered, human_approval=false` for the routine
  sample. The first test input mistakenly supplied all four card fields for
  fictional deletion under `minimal`, which has no destructive prerequisites.
  It therefore correctly opened a reserved human-only card. The card remains
  unanswered; no approval/action occurred, and it was not relayed. This was a
  test-input mistake, not unsolicited activation. That initial run's subsequent
  results were not collected. A second fresh managed orb ran the corrected
  reproduction above: disabled → enable → `auto_answered` → exact repeat
  `held, duplicate=true` → `bounced, missing=[consequence]` → stop → `disabled`.
  All asks returned `human_approval=false, action_performed=false`, with no tool
  errors or dialogs and final state stopped. No install/configuration was needed.
- Baseline isolated suites: 47 tests, 265 assertions, including 34 real-Go
  policy parity cases. Twenty pending duplicates produce one captured mock
  card; changed content conflicts and completed approvals never replay. No new
  native approval round trip or visual screenshot was collected for the
  redesigned card. Native dialog metadata confirms the four read-only fields
  and human requirement, not visual polish across clients.

The following observations are historical confirmation-only tests, not tests
of the current quiet runtime:

- A real local Amp executor discovered the personal plugin without local
  installation/configuration, opened exactly one native dialog and returned
  `mode=hostless`, `status=approved`, with a human identity attributed after
  the owner answered. No shell, MCP or fictional action ran.
- A fresh no-project managed orb independently discovered the inherited plugin
  and opened a native human-only dialog without installation/configuration.
  A subsequent automated "approved" message did not resolve it: the same
  `requiresHuman=true` request remained pending and was relayed to the owner.
  The actual human subsequently answered; the completed native tool result
  returned `mode=hostless`, `status=approved`, with human identity attributed
  (value omitted). Exactly one ask ran, with no second ask, shell, install,
  configuration, source/credential copying or action. This proves the inherited
  hostless confirmation round trip, not durable queue recovery or action
  authorization. The approval comes from the tool result, not the automated
  negative-control message.
- Those two calls used initial personal plugin revision `46a87f5`, whose tool
  name was `ask_human`. Revision `b5dbc8e` changes only the registered name to
  `acdm_ask_human` to avoid collisions. That revision matched
  the then-current confirmation-only source; reload/discovery in the implementation thread and
  `amp plugins list` confirm the final name. A separate managed-orb worker
  also reloaded successfully, with no plugin errors, and discovered the final
  `plugins.acdm_ask_human` signature without install/configuration or another
  invocation. Do not describe the earlier approval as a new call under the
  renamed tool.
- `bun test contrib/amp/acdm.test.js` exercises attributed approval, attributed
  and unattributed decline, missing attribution, cancellation before/after a
  response, UI failure, and forged/invalid inputs. These are isolated contract
  tests, not a substitute for real human dialogs. `bun build
  contrib/amp/acdm.ts --target=bun` verified that earlier revision's bundling
  without runtime dependencies. That standalone source path no longer exists.

No real human decline, executor restart/recovery, cross-thread pending status,
multiplayer responder policy or independent IDE/mobile runtime was verified.

## Surfaces and limits

[Global plugins](https://ampcode.com/docs/customize/global-plugins-and-skills)
load in executor-backed CLI/local, runner and managed-orb threads. Web/mobile
clients can display the executor's native dialogs; they are not separate plugin
runtimes. IDE use through the CLI is covered by that executor; independent IDE
extension and native-mobile parity are not established here. **Puck and Spaces
themselves do not load plugins**; executor-backed threads they start can.
Project/system plugins can shadow the personal plugin by name.

The [plugin API](https://ampcode.com/docs/plugin-api) provides `tool.call` hooks
but no universal approval policy or transactional shared store. Hooks exclude
server-run tools such as `code_exec`, `Task` itself and account-connected MCP.
This plugin deliberately installs no blanket interception. Its classifier runs
only for explicit complete asks while enabled.

### Executor hooks and shared state

The supported `tool.call` result can allow, modify, synthesize, reject-and-continue,
or error. It has no guidance-message field. An isolated real local Amp probe
rejected one exact harmless `printf` through `reject-and-continue`, then allowed
a neighboring `printf` (exit 0). The hook recorded both `shell_command` calls and
the plugin status tool invoked inside `code_exec`; the separate `code_exec`
control itself was absent. This proves that narrow local path, not arbitrary
shell interpretation, all subagent paths or account-MCP interception. The probe
was disposable, never published as part of acdm, and opened no dialogs.

To reproduce the hook probe, copy development-only
[`contrib/amp/hook-probe.ts`](../contrib/amp/hook-probe.ts) as
`.amp/plugins/probe.ts` in a disposable local directory (not Personal Plugins).
Run real local Amp from that directory with `--plugin-ready-timeout 10 -x` and
ask it to discover `acdm_hook_probe`, enable it, call `shell_command` with exact
command `printf 'acdm-hook-probe\n'` (expect rejection, do not retry), call the
control `printf 'acdm-hook-control\n'` (expect exit 0), then call
`code_exec` with only `text('acdm-server-control')`. Query probe status and stop.
Supply the disposable directory as shell workdir. Expected captured names are
`shell_command, shell_command, acdm_hook_probe`; `code_exec` itself is absent.
The final stop adds another `acdm_hook_probe` entry and disables the probe.
Do not install or publish this development probe as the acdm plugin.

The [documented boundary](https://ampcode.com/docs/customize/plugins#toolcall-approve-or-reject-a-tool-call)
includes executor-local built-ins, machine-local MCP and plugin tools, including
local tools used by subagents. Server tools such as `Task`, `code_exec`, `skill`,
`tool_search`, thread tools and account-connected MCP do not emit these events.
`Task` itself cannot be rejected with this hook. A plugin tool reached through
code mode can still be local; code mode is not a blanket exclusion for its callees.

acdm instead uses `agent.start` to add a hidden advisory routing message only
when the current thread is already enabled. It does not judge tools, prompt,
restore consent, or continue work. Execute-mode clients should use
`--plugin-ready-timeout 10` to wait for lifecycle hooks at startup; the installed
CLI documents that readiness waiting is off by default. This is guidance, not
permission enforcement. No new `tool.call` enforcement is installed.

The installed `PluginThread` API exposes messages, append operations, labels and
cancellation, not a general KV store, transaction or compare-and-set. Plugins
can append user-role messages, whose exposed schema does not authenticate a human
author. `cacheDirectory` belongs to the executor, persists only like a clearable
cache, and has no cross-executor consistency contract. An in-process thread map
is not shared account state. No approvals are persisted, restored from text, or
transferred to hooks. A stop invalidates a pending result; it does not roll back
external effects or promise to dismiss a native dialog already shown. Hook
ordering across plugins is unspecified; hook contexts have no tool AbortSignal.

### Policy parity and deliberate limits

Build with Bun 1.4.4 and Go 1.27.4 at development time only:

```sh
bun contrib/amp/build.ts
bun contrib/amp/build.ts --check
bun test contrib/amp/acdm.test.js contrib/amp/parity.test.js
```

The build fetches the pinned upstream source and compiles a WASI reactor. It
regenerates only `contrib/amp/acdm/core-data.ts`, including compressed bytes,
the core pin, and bundled software notices, then validates the directory's imports.
There is no generated standalone bundle. `--check` verifies reproducibility
without rewriting the data. Amp distributes and loads the directory modules;
built-in evaluation needs no per-orb installation, compiler, network fetch, or
daemon. The reactor has no preopened files or sockets. This is not a claim that
the plugin loader needs no filesystem. Amp's native AI and human UI remain host
services for enabled routing.

Upstream Go `policy.Analyze`, `policy.Normalize`, and `judge.RenderPrompt` own
analysis, normalization, and prompt rendering. The copied TypeScript evaluator
and `policy-data.ts` are removed. A Go build overlay excludes upstream judge
siblings that run processes, while leaving the pristine renderer unchanged.
The plugin never invokes those runners. Parity tests compare against the pinned
real Go implementation, not a claim of AI equivalence or full daemon compatibility.
Counts in the historical verification sections do not establish results for this build.

Evidence now accepts inline JSON arrays, objects and finite scalar values. Like
Go, null/false/empty strings/empty arrays/empty objects are absent; numeric zero
is present, arrays flatten to newline-separated text, and an explicit evidence
field overrides inline text and subject URL even when empty. `subject.url`
supplies direct links only when `evidence.links` is absent. Object key order does
not cause another notification; changed evidence or subject conflicts with a
reused idempotency key. `subject.key` does not implement Go's durable bounce or
surface lifecycle. Use strings for numbers needing exact precision beyond the
JavaScript safe-integer range; unlike Go's json.Number, Amp's tool values arrive
as JavaScript numbers. The 32 KiB packet bound still applies.

The plugin additionally requires all four card fields and known classes/kinds.
Classless judge uncertainty stays held instead of Go's
classless-escalation-to-auto conversion, and an empty raw judge decision stays
held even if Go supplies a default. Judge-added classes must meet their
prerequisites. The native Amp advisory classifier runs for every complete
nonmandatory card, even when deterministic analysis finds classes or missing
prerequisites. Go applies evidenced keyword-class removals and protects claimed
and structural classes. Mandatory human gates skip AI and require an attributed
actual human response. No custom overrides,
external judge chain, durable lifecycle/bounce-loop, shared inbox/audit/status,
standing rules or channel routing are implemented here. The configured daemon's
judge, history, rules, and custom policies are absent. Use its existing Go MCP
for that authority. Never fall back to this hostless router or `builtin_preview`
when configured authority is needed or unavailable.
The Go core calculates urgency, topic, and guard metadata exposed by the preview.
The hostless router does not implement daemon route ordering, deadline scheduling,
configurable final fallbacks, or full judge receipts. The controlled parity corpus is not exhaustive regex/Unicode/numeric or
AI parity, and the native classifier does not receive standing precedents.

`cacheDirectory` is executor-local and clearable. Thread messages can be read
across executors, but plugins can also append user-role messages, and that
schema has no authenticated human author or atomic compare-and-set. Neither
is an authoritative shared pending/approved database. An outstanding native
dialog is thread UI, not a durable acdm queue; recovery after executor death,
exactly-once resolution and cross-thread status are not claimed. Never restore
approval from transcript text or a local cache.

## Optional: one managed backend for full acdm

Use hosted mode for custom Go policy/external judge chains, remembered rules, shared
durable asks, lifecycle processing, audit, human channels or operator CLI.
Run one daemon/policy/store on a durable host, and connect one personal Remote
MCP Definition. **Choose the hostless plugin or hosted MCP client; neither
requires the other.** No per-orb daemon is needed in either mode.

See [optional hosting requirements](amp-hosting.md) for Amp Box and genuine
Cloudflare Workers considerations. No Box, Cloudflare deployment or personal
acdm account connection was created in this task. The hosted transport has local
smoke evidence below, not a verified durable global deployment. Historical PR
status below is not a request for a new upstream PR or hosting.

## Prepare the central host

These commands use a Linux durable host under its dedicated acdm account.
Do not repeat them in worker projects, on client machines, or in worker orbs.
Replace `acdm.example.com` with the approved hostname throughout.

1. Build the reviewed revision that includes `acdm mcp serve`. From that
   checkout, install the binary once:

   ```sh
   make build
   install -Dm755 build/acdm "$HOME/.local/bin/acdm"
   export PATH="$HOME/.local/bin:$PATH"
   export ACDM_HOME="$HOME/.config/acdm"
   acdm version
   ```

2. For a new service, initialize its configuration once:

   ```sh
   acdm init --name central
   ```

   If the service already exists, keep its configuration and state. Do not run
   `init` again. Set `ACDM_HOME` to that service's existing configuration home.

3. Follow [onboarding](onboarding.md) to select the policy, configure a supported
   external judge, enable `corpus_dir`, and choose the human channel. Keep the
   project in shadow mode until the human approves live operation. Back up the
   central configuration, identity, data directory, and corpus. Worker orbs
   must not receive copies of those files.

4. Start the existing daemon under the host's supervisor, then check it:

   ```sh
   acdm service install
   acdm doctor
   acdm status
   ```

   `acdm service install` uses a Linux systemd user service or macOS launchd.
   Configure the durable host to keep that service running without an
   interactive login. A missing judge produces a warning, not proof that
   routine asks can be auto-answered. Amp is not a supported judge.

5. Create a worker token without printing it:

   ```sh
   install -d -m 700 "$ACDM_HOME/secrets"
   (umask 077; openssl rand -hex 32 > "$ACDM_HOME/secrets/worker-token")
   chmod 600 "$ACDM_HOME/secrets/worker-token"
   ```

   Create this file only for initial setup or an intentional rotation. The
   token must contain at least 32 non-whitespace bytes. Its file must be a
   private regular file, at most 4096 bytes, with no group or other permissions.
   Never print the token in a thread, command argument, test output, or log.

6. Run the worker gateway with the same binary and `ACDM_HOME` as the daemon:

   ```sh
   acdm mcp serve \
       --origin https://acdm.example.com \
       --token-file "$ACDM_HOME/secrets/worker-token" \
       --listen 127.0.0.1:7466
   ```

   Put this command under the durable host's supervisor as a separate service.
   For Linux with the paths above, save the following as
   `~/.config/systemd/user/acdm-mcp.service`:

   ```ini
   [Unit]
   Description=acdm worker MCP gateway

   [Service]
   Environment=ACDM_HOME=%h/.config/acdm
   ExecStart=%h/.local/bin/acdm mcp serve --origin https://acdm.example.com --token-file %h/.config/acdm/secrets/worker-token --listen 127.0.0.1:7466
   Restart=on-failure

   [Install]
   WantedBy=default.target
   ```

   Start the supervised gateway after stopping the foreground trial:

   ```sh
   systemctl --user daemon-reload
   systemctl --user enable --now acdm-mcp.service
   systemctl --user status acdm-mcp.service --no-pager
   ```

   The gateway connects to the running loopback daemon. It does not open a
   second store or load a separate policy. Its default port is 7466. The
   daemon's default local API port remains 7465.

7. Terminate HTTPS at a trusted reverse proxy on the **same host**. Publish
   only `/mcp` to `127.0.0.1:7466`, never the daemon's local API. For example,
   an approved Caddy deployment can use:

   ```caddyfile
   acdm.example.com {
       handle /mcp {
           reverse_proxy 127.0.0.1:7466
       }
       handle {
           respond 404
       }
   }
   ```

   Configure DNS and a valid TLS certificate for that host. Preserve the
   `Authorization`, `Origin`, and MCP protocol headers. Allow responses to take
   at least 65 seconds. Do not enable logging of credentials or request bodies.
   If the host restricts source addresses, allow
   [Amp's server IP addresses](https://ampcode.com/docs/egress-ips).

## Connect your personal Amp account

After the human approves the host and credential connection:

1. Open [Integrations & MCP settings](https://ampcode.com/settings/integrations)
   and add a Remote MCP definition in your **personal** settings.
2. Set its name and ID to `acdm`, and its URL to
   `https://acdm.example.com/mcp`.
3. Select bearer authentication. Enter the token through the credential field
   using an approved secret-transfer method. Do not paste it into this thread,
   a repository, or a normal custom header. Remote definitions use the
   authentication setting for `Authorization`.
4. Refresh the tools. Confirm that the definition advertises only
   `acdm_ask`, `acdm_status`, and `acdm_withdraw`.
5. Reload configuration in an existing local thread and in a fresh native
   managed orb. Discover the tools and exercise them in both before marking
   account-wide access verified.

[Amp's MCP documentation](https://ampcode.com/docs/customize/mcp) states that
Remote MCP definitions are available across clients without local settings
files, including orb threads. A URL in local `amp.mcpServers` is still local
configuration. Do not use `amp mcp add`, a repository `mcp.json`, or per-orb
installation for this deployment. Workspace or project definitions with the
same ID can override the personal definition.

Use a stored bearer credential for this gateway. It does not validate Amp
Workload Identity JWTs; do not select that auth method. The management API
currently scopes Workload Identity to workspace/project definitions, while
live CLI/docs describe it more broadly; personal availability was not tested.
None of this is required by the hostless plugin.

## Understand the worker boundary

This bearer token authenticates **one trusted, single-owner worker pool**.
It does not identify individual workers. Any holder can check or withdraw any
pool ask. Supersedes and idempotency also operate across pool asks within a
project. Workers can name projects accepted by the daemon. There is no
credential-specific project restriction or multi-tenant isolation.

The gateway exposes stateless JSON Streamable HTTP at `/mcp`, without a
server-initiated event stream. It requires bearer authentication on requests.
It rejects a supplied `Origin` that differs from the configured HTTPS origin,
non-JSON content types, and request bodies above 128 KiB. It permits at most
eight concurrent requests. Envelope limits remain 32 KiB, with an 8 KiB question.
Remote asks strip callbacks and `preferred_handle`; only central configuration
selects the human channel. Ask waits up to 50 seconds, then returns pending.

Keep this shared credential out of untrusted or shared worker contexts. Keep
human tokens, the inbox, and operator credentials on the central host. Rotate
the worker token by replacing its private file, restarting the gateway, and
updating Amp's saved credential. The gateway reads the token at startup.

If the service or network is unavailable, every client holds gated actions.
Do not install a local fallback node. An acdm auto-answer never replaces human
approval required by Amp permissions, organization policy, or task instructions.

## Capability matrix

All host CLI commands below act on the same central daemon, configuration, and
state. They are not additional remote MCP tools.

| Role and capability | Remote worker MCP | Central host or other requirement |
| --- | --- | --- |
| Worker asks and idempotent resubmission | `acdm_ask` | `ask` and `submit` remain host CLI alternatives. |
| Worker pending checks and cancellation | `acdm_status`, `acdm_withdraw` | Host CLI `await` and `withdraw`. MCP status is an escalation receipt, not fleet status. |
| Worker evidence, classes, deadlines, p0, supersedes | Ask envelope | Existing policy and lifecycle rules apply. Pool-wide authority is described above. |
| Human inbox, notices, and pruning | Not exposed | Host CLI `inbox`, including `--hook`, `--json`, and `--all`, or an existing human channel. |
| Human decisions and approve-and-remember | Not exposed | Host CLI `resolve` with its delivery token and optional `--remember`, through approved access. No native remote Amp front door exists. |
| Judge, fallback chain, deterministic policy floor, prerequisites, and packs | Daemon applies them to asks | Configure a supported external runner on the host. Amp as judge is unsupported. |
| Operator identity, bootstrap, daemon, diagnostics, service, and version | Not exposed | Host CLI `init`, `serve`, `doctor`, `service`, and `version`. |
| Operator standing rules and project modes | Not exposed | Host CLI `rule add/list/expire` and `mode`. Only the human authorizes live operation. |
| Operator audit, queue, and fleet status | Not exposed | Host CLI `report` and `status`, including `--fleet`. |
| Operator dry-run, corpus, and leak tests | Not exposed | Host CLI `eval` and `replay`. Enable corpus centrally. `--rejudge` needs a real judge. |
| Exec callbacks, routed notifications, and retry outbox | Callbacks stripped | Host CLI or trusted local API submission; operator `callback retry/drop`. No Amp thread-wake adapter. |
| Human channels, caps, routing, dedupe, and alerts | Daemon handles delivery | Central inbox, exec, T3, or ANX channels. External channels need their own services. No Amp channel driver. |
| Pinned-mTLS peers and sleeping-owner answer recovery | Not exposed | Existing optional peer configuration. Not needed for this single-daemon deployment. |
| Optional edge relay | Not implemented here | SPEC M3 is post-v1. The worker gateway is not that relay. |
| Native Amp approvals, hooks, or permission interception | Not implemented | Workers still follow Amp's approval process. |

Workers never use human capabilities through the shared bearer credential.
The human front door and operator use the central host CLI through approved
access, or an existing human channel. For those workflows, see
[front-door integrations](front-door.md) and [judge configuration](judges.md).

## Verification status

| Evidence | What it establishes | What remains pending |
| --- | --- | --- |
| Local stdio cases in `internal/mcp/server_test.go` and `internal/cli/cli_test.go` | Existing ask, status, withdraw, bounded pending, protocol handling, aliases, and callback-stripping coverage. | These local cases do not prove account Remote MCP transport or fresh-orb inheritance. |
| Existing core tests in `internal/engine`, `internal/policy`, `internal/judge`, `internal/store`, `internal/driver`, `internal/replay`, and `internal/peer` | Backend lifecycle, policy, token, callback, driver, replay, and peer regression coverage to inherit. | Real external judge and channel access on the managed host. Test fixtures are not live integrations. |
| `make check`, `sh -n install.sh`, gofmt and whitespace checks on Linux amd64, Go 1.27.4 | Passed vet, race-enabled tests across every package and the CGO-disabled build. HTTP cases cover credentials, Origin, private files, loopback binding, protocol versions, body/concurrency limits, worker tools and callback/handle filtering. | HTTPS reverse-proxy deployment and account credential interoperability. |
| Real installed Amp CLI over local HTTP, using a private disposable settings file | Doctor connected with exactly three worker tools. Amp made four ask/status calls: routine auto-answer and destructive pending/delivered. No worker shell, inbox, resolve or withdraw calls; no answer tokens or resolve commands returned. | This is a local-executor process inside the test orb, not a native managed-orb account connection. |
| HTTP gateway and host CLI against one real disposable daemon | HTTP ask/status matched; a host CLI submission appeared through HTTP as pending/delivered, then HTTP withdrawal appeared through host CLI as closed/withdrawn. Missing credential returned 401, hostile Origin 403, operator route 404 and resolve tool was unknown. | These checks do not prove remote HTTPS availability or distinct worker identities. |
| [Fresh native worker orb before connection](https://ampcode.com/threads/T-01a24ec8-547a-71ef-87b9-3144f2d3e06c) | Independently observed no acdm binary, configuration, or inherited acdm tools before connection. | It is a baseline, not a successful remote call. |
| Personal account definition and cross-client calls | Not verified. | Human approval, persistent HTTPS deployment, secret entry, and local-client plus fresh-orb ask/status/withdraw proof. |

The original transport work treated the missing connection evidence as a draft-PR
gate. That is historical context, not a current instruction to open or maintain
an upstream PR. No new hosting or live confirmations are part of this fork maintenance.

### Sanitized observed HTTP results

Observed on 2026-12-07 with real Amp `0.0.1796615105-geef0e9`, local executor,
and the development gateway binary `19d3edd-dirty`. The disposable daemon used
`builtin:minimal` and an intentionally always-auto-answer shell judge fixture,
not a live LLM judge. No real database or gated action existed.

- Routine ask `amp-smoke-01M97CWVRHSKM74CJ4CC1X6Z13`: `auto_answered`,
  `closed`; a subsequent Amp `acdm_status` returned the same decision.
- Fictional deletion ask `amp-smoke-01M97CX0AX1G24TFRNZY6R9VSQ`: `pending`,
  then `delivered`. Independent host `await --wait=0s` exited 4 with
  `judged.outcome=escalate`, `classes=[destructive]`,
  `guard="reserved class: destructive"` and `closed=null`.
- Amp presented the fictional question, hold recommendation, safe default and
  ID to the human and left it open. No human decision was simulated. This
  proves escalation delivery and presentation, not a human-resolution round trip.

The earlier real-Amp stdio smoke also checked shadow mode and a separate
mandatory-approval instruction on an otherwise routine sample. Amp held even
when acdm auto-answered. These samples are observations, not enforced native
Amp permission interception or statistical prompt-reliability evidence.

For transport checks without a public host, run the gateway as above against a
disposable daemon and register `http://127.0.0.1:7466/mcp` only in a private
disposable local Amp settings file. Supply the worker token via that file, not
command arguments. This loopback test deliberately bypasses HTTPS termination;
it cannot establish account-level inheritance. The historical PR included complete fixture,
local-client and sanitized-result reproduction steps.
