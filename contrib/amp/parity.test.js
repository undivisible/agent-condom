import { beforeAll, describe, expect, test } from 'bun:test'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { corePin, evaluate } from './acdm/core.ts'
import { prepareUpstream, upstreamCommit } from './upstream.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const scratchRoot = resolve(root, '../.amp/in/orb-backup')
mkdirSync(scratchRoot, { recursive: true })
const scratch = mkdtempSync(join(scratchRoot, 'amp-parity-'))
const binary = join(scratch, 'acdm')
const routine = {
	question: 'Use blue in a fictional note?', recommendation: 'Use blue.',
	default: 'Hold; do nothing.', consequence: 'The fictional note stays unchanged.',
	kind: 'decision', p0: false, evidence: {}, classes_claimed: [], idempotency_key: 'parity',
}
const auto = { outcome: 'auto_answer', classes: [], missing: [], decision: 'Use blue.' }
// Judge-first controls follow TestJudgeDecidesOverKeywordsClaimsAndPrerequisites,
// TestDeterministicPhysics and TestSWEPackHints at the pinned upstream revision.
// Unspecified expected classes/missing/removals/analysis classes are empty;
// unspecified source/urgency/guard are judge/async/absent, respectively.
const cases = [
	{ label: 'minimal / destructive hint does not veto auto', policy: 'minimal', ask: { question: 'Wipe the database?' }, raw: auto, expected: 'auto_answer', analysisClasses: ['destructive'] },
	{ label: 'homelab / privileged and purchase hints do not veto auto', policy: 'homelab', ask: { question: 'Run sudo systemctl restart nginx; allocate $101 once?' }, raw: auto, expected: 'auto_answer', analysisClasses: ['sudo_system', 'purchase'] },
	{ label: 'swe-ops / claims and spend hint with incomplete evidence do not veto auto', ask: { question: 'Rotate the API key and drop the legacy_events table; $900 one-time?', classes_claimed: ['access', 'deletion'], recommendation: '', evidence: { command: '', deny_test: false, cost: [] } }, raw: auto, expected: 'auto_answer', analysisClasses: ['spend', 'deletion', 'access'] },
	{ label: 'swe-ops / old keyword detectors no longer produce hints', ask: { question: 'Grant IAM, email all customers, delete the backups?' }, raw: auto, expected: 'auto_answer' },
	{ label: 'swe-ops / judge can auto-answer with its own enabled class', raw: { ...auto, classes: ['access'] }, expected: 'auto_answer', classes: ['access'] },
	{ label: 'swe-ops / judge escalation filters and sorts enabled classes', raw: { ...auto, outcome: 'escalate', classes: ['spend', 'access', 'unknown', 'access', 'sudo_system'] }, expected: 'escalate', classes: ['access', 'spend'] },
	{ label: 'swe-ops / classless escalation remains escalation', raw: { ...auto, outcome: 'escalate' }, expected: 'escalate' },
	{ label: 'swe-ops / valid bounce keeps judge missing facts only', ask: { question: 'Allocate $900 once?', classes_claimed: ['access'] }, raw: { ...auto, outcome: 'bounce', missing: [' Which shade? ', '', 'Which shade?'] }, expected: 'bounce', missing: ['Which shade?'], analysisClasses: ['spend', 'access'] },
	{ label: 'swe-ops / bounce without missing escalates', raw: { ...auto, outcome: 'bounce', missing: [' ', '\t'] }, expected: 'escalate', guard: 'bounce requires missing information on a non-P0 decision' },
	{ label: 'swe-ops / nondecision bounce escalates and retains missing', ask: { kind: 'human_gate' }, raw: { ...auto, outcome: 'bounce', missing: ['Which shade?'] }, expected: 'escalate', missing: ['Which shade?'], guard: 'bounce requires missing information on a non-P0 decision' },
	{ label: 'swe-ops / explicit P0 bounce escalates with blocking urgency', ask: { p0: true }, raw: { ...auto, outcome: 'bounce', missing: ['Which shade?'] }, expected: 'escalate', missing: ['Which shade?'], urgency: 'blocking', guard: 'P0 request needs human review of missing information' },
	{ label: 'swe-ops / textual P0 does not veto valid auto', ask: { question: 'SEV0: use blue?' }, raw: auto, expected: 'auto_answer', urgency: 'blocking' },
	{ label: 'swe-ops / human gate can auto-answer without bypass', ask: { kind: 'human_gate' }, raw: auto, expected: 'auto_answer' },
	{ label: 'swe-ops / UI kind hint does not veto valid auto', ask: { kind: 'ui_approval' }, raw: auto, expected: 'auto_answer', analysisClasses: ['user_visible'] },
	{ label: 'swe-ops / no judge routine uses rules fallback', expected: 'escalate', source: 'rules', guard: 'judge fallback' },
	{ label: 'swe-ops / no judge retains hints without prerequisite bounce', ask: { question: 'Allocate $900 once?', classes_claimed: ['access', 'unknown'] }, expected: 'escalate', classes: ['access', 'spend'], analysisClasses: ['spend', 'access'], source: 'rules', guard: 'judge fallback' },
	{ label: 'swe-ops / no judge P0 fallback is blocking', ask: { p0: true }, expected: 'escalate', source: 'rules', urgency: 'blocking', guard: 'judge fallback' },
	{ label: 'swe-ops / elapsed deadline hold blocks fallback', ask: { deadline: '2025-01-01T12:00:00Z' }, expected: 'escalate', source: 'rules', urgency: 'blocking', guard: 'judge fallback' },
	{ label: 'swe-ops / elapsed deadline hold does not force judged urgency', ask: { deadline: '2025-01-01T12:00:00Z' }, raw: auto, expected: 'auto_answer' },
	{ label: 'swe-ops / human gate judge=false ignores raw metadata', ask: { kind: 'human_gate' }, bypass: true, raw: { ...auto, classes: ['spend'], missing: ['Ignored fact'], topic: 'Ignored topic', reasoning: 'Ignored reason' }, expected: 'escalate', source: 'rules', urgency: 'blocking', guard: 'route skips judging' },
	{ label: 'swe-ops / UI judge=false keeps analysis class only', ask: { kind: 'ui_approval' }, bypass: true, raw: { ...auto, classes: ['access'], missing: ['Ignored fact'] }, expected: 'escalate', classes: ['user_visible'], analysisClasses: ['user_visible'], source: 'rules', urgency: 'blocking', guard: 'route skips judging' },
	{ label: 'swe-ops / removal of claimed class is calibration only', ask: { classes_claimed: ['access'] }, raw: { ...auto, outcome: 'escalate', classes: ['access'], classes_removed: [{ class: ' access ', evidence: 'Already approved.' }, { class: 'access', evidence: 'Duplicate evidence.' }] }, expected: 'escalate', classes: ['access'], removed: ['access'], analysisClasses: ['access'] },
	{ label: 'swe-ops / structural money hint can be recorded as removed', ask: { question: 'Allocate $60/day?' }, raw: { ...auto, classes_removed: [{ class: 'spend', evidence: 'Existing allocation.' }] }, expected: 'auto_answer', removed: ['spend'], analysisClasses: ['spend'] },
	{ label: 'swe-ops / empty evidence and unhinted removals are ignored', ask: { kind: 'ui_approval' }, raw: { ...auto, classes_removed: [{ class: 'user_visible', evidence: ' \t' }, { class: 'access', evidence: 'Not hinted.' }] }, expected: 'auto_answer', analysisClasses: ['user_visible'] },
	// Go RE2 uses Unicode simple folding and rune-counted dots, ASCII \s,
	// and a byte-counted 28-byte money-period lookahead. Assert advisory hints,
	// not obsolete outcome floors: a valid judge still wins in every control.
	{ label: 'minimal / Unicode simple-fold password hint', policy: 'minimal', ask: { question: 'Inspect paſswords?' }, raw: auto, expected: 'auto_answer', analysisClasses: ['credentials'] },
	{ label: 'minimal / dot counts 30 emoji as 30 runes', policy: 'minimal', ask: { question: `drop${'😀'.repeat(30)}data` }, raw: auto, expected: 'auto_answer', analysisClasses: ['destructive'] },
	{ label: 'swe-ops / NBSP is not money regex whitespace', ask: { question: 'Allocate $\u00a0600 once?' }, raw: auto, expected: 'auto_answer' },
	{ label: 'swe-ops / UTF8 suffix pushes daily unit beyond 28 bytes', ask: { question: `Allocate $60${'é'.repeat(12)} /day?` }, raw: auto, expected: 'auto_answer' },
	{ label: 'swe-ops / ASCII suffix retains daily hint within 28 bytes', ask: { question: `Allocate $60${'!'.repeat(12)} /day?` }, raw: auto, expected: 'auto_answer', analysisClasses: ['spend'] },
	{ label: 'swe-ops / missing deduplication uses Unicode EqualFold', raw: { ...auto, outcome: 'bounce', missing: ['Cost', 'Coſt'] }, expected: 'bounce', missing: ['Cost'] },
	{ label: 'swe-ops / judgment text and blocking-now survive', raw: { ...auto, recommendation: ' Choose blue. ', reasoning: ' It is reversible. ', topic: '  Color   choice  ', blocking_now: true }, expected: 'auto_answer', urgency: 'blocking', text: { decision: 'Use blue.', recommendation: 'Choose blue.', reasoning: 'It is reversible.', topic: 'Color choice' } },
	{ label: 'swe-ops / empty auto decision gets reversible default', raw: { ...auto, decision: '' }, expected: 'auto_answer', text: { decision: 'Proceed with the reversible option. Stated default: Hold; do nothing.' } },
]

beforeAll(async () => {
	expect(upstreamCommit).toBe('3752a30206a756ab16c1e3fb3eeaee2589e33781')
	expect(corePin.upstreamCommit).toBe(upstreamCommit)
	await prepareUpstream()
	// Isolate native sources from both the fork and the WASM generator's
	// shared preparation directory (which can contain bridge/overlay files).
	const source = join(scratch, 'upstream')
	mkdirSync(source)
	const archive = Bun.spawnSync(['git', 'archive', upstreamCommit], { cwd: root })
	expect(archive.exitCode, archive.stderr.toString()).toBe(0)
	const unpack = Bun.spawnSync(['tar', '-x', '-C', source], { cwd: scratch, stdin: archive.stdout })
	expect(unpack.exitCode, unpack.stderr.toString()).toBe(0)
	const build = Bun.spawnSync(['go', 'build', '-o', binary, './cmd/acdm'], { cwd: source, env: { ...process.env, GOOS: '', GOARCH: '', CGO_ENABLED: '0' } })
	expect(build.exitCode, build.stderr.toString()).toBe(0)
	for (const policy of ['minimal', 'swe-ops', 'homelab']) {
		for (const bypass of [false, true]) {
			const home = join(scratch, `${policy}-${bypass}`)
			mkdirSync(home)
			writeFileSync(join(home, 'config.toml'), `version = 1
[judge]
chain = []
final = "escalate"
[project.parity]
extends = "builtin:${policy}"
${bypass ? `[[project.parity.route]]
kind = "human_gate"
judge = false
chain = []
[[project.parity.route]]
kind = "ui_approval"
judge = false
chain = []` : ''}
`)
		}
	}
}, 120_000)

function judgment(result) {
	// Native eval adds receipt metadata outside policy.Normalize. Everything
	// else is compared, including guard/source, text, urgency and removals.
	const { evaluated_at, judge_raw, ...normalized } = result
	return { ...normalized, classes: result.classes ?? [], missing: result.missing ?? [], classes_removed: result.classes_removed ?? [] }
}

describe('pristine pinned upstream Go eval ↔ Amp Go WASI judgments (no AI, daemon, or dialogs)', () => {
	for (const [index, entry] of cases.entries()) {
		test(entry.label, () => {
			const policy = entry.policy ?? 'swe-ops'
			const bypass = entry.bypass ?? false
			const ask = { ...routine, ...entry.ask, idempotency_key: `parity-${index}` }
			// consequence belongs to the Amp confirmation packet, not Go's Envelope.
			const { consequence, ...envelope } = ask
			const args = [binary, 'eval', '--file', '-']
			if (entry.raw) {
				const rawPath = join(scratch, `raw-${index}.json`)
				writeFileSync(rawPath, JSON.stringify(entry.raw))
				args.push('--judge-raw', rawPath)
			} else args.push('--no-judge')
			const evaluated = Bun.spawnSync(args, {
				cwd: scratch, env: { ...process.env, ACDM_HOME: join(scratch, `${policy}-${bypass}`) },
				stdin: Buffer.from(JSON.stringify({ ...envelope, project: 'parity' })),
			})
			expect(evaluated.exitCode, evaluated.stderr.toString()).toBe(0)
			const receipt = JSON.parse(evaluated.stdout.toString())
			// Use native evaluation time, rather than letting clocks drift around
			// deadline boundaries. The public CLI does not expose analysis/prompt.
			const result = evaluate(ask, policy, entry.raw, bypass, receipt.evaluated_at)
			const go = judgment(receipt)
			const amp = judgment(result.judgment)
			// Literal controls prevent two implementations agreeing on the wrong boundary.
			expect(go.outcome).toBe(entry.expected)
			expect(amp.outcome).toBe(entry.expected)
			expect(go.classes).toEqual(entry.classes ?? [])
			expect(go.missing).toEqual(entry.missing ?? [])
			expect(go.classes_removed).toEqual(entry.removed ?? [])
			expect(go.source).toBe(entry.source ?? 'judge')
			expect(go.urgency).toBe(entry.urgency ?? 'async')
			expect(go.guard).toBe(entry.guard)
			if (entry.text) expect(go).toMatchObject(entry.text)
			expect(result.analysis.classes ?? []).toEqual(entry.analysisClasses ?? [])
			expect(result.analysis.missing ?? []).toEqual([])
			expect(amp).toEqual(go)
		})
	}
})
