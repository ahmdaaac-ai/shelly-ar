jest.mock('@/lib/home-path', () => ({
  getHomePath: () => '/home/shelly-test',
}));

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as crypto from 'crypto';
import { spawn } from 'child_process';
import { PLAN_SPEC_KIND, PLAN_SPEC_SCHEMA_VERSION } from '@/lib/agent-plan-spec';

// Executor-side of b-2 inc2: a plan with tool.type:'codex' dispatches through the
// broker `codex.exec` op (not modelRequest/brokerHttp). Real codex is device/quota-
// gated; the codex-absent path is cross-platform, and the mock-success path uses a
// POSIX shebang mock (Linux CI / device), skipped on win32 like capability-codex-exec.
const root = path.resolve(__dirname, '..');
const executor = path.join(root, 'scripts', 'shelly-plan-executor.js');
const broker = path.join(root, 'scripts', 'shelly-capability-broker.js');

function makeHome(): string {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-codex-'));
  fs.mkdirSync(path.join(home, '.shelly/agents/plans'), { recursive: true });
  fs.mkdirSync(path.join(home, '.shelly/tmp'), { recursive: true });
  return home;
}

function makeCodexPlan(
  home: string,
  agentId: string,
  opts: { needsWeb?: boolean; action?: { type: string } } = {},
) {
  const plan = {
    kind: PLAN_SPEC_KIND,
    schemaVersion: PLAN_SPEC_SCHEMA_VERSION,
    generatedAt: 1,
    agent: { id: agentId, name: 'Codex Esc', autonomous: true, autonomyLevel: 'L2' },
    prompt: 'collect the latest release notes with sources',
    tool: { type: 'codex', label: 'Codex' },
    action: opts.action ?? { type: 'draft' },
    needsWeb: opts.needsWeb ?? true,
    paths: { home },
    output: {
      outputDir: path.join(home, 'agent-output'),
      outputNameTemplate: '{date}-{slug}',
      slug: 'codex',
      useGlobalOutput: true,
      suggestedRoots: [],
    },
    limits: { timeoutSeconds: 30, maxConcurrent: 2 },
    policy: { level: 'L2', workspaceRoot: home, secretPaths: [], policyPath: '.shelly/agents/policy.json', denyPatterns: [], allowPatterns: [] },
    routeDecision: { route: 'cloud', toolType: 'codex', toolLabel: 'Codex', guard: 'escalation', why: 'test' },
  };
  const planFile = path.join(home, `.shelly/agents/plans/plan-agent-${agentId}.json`);
  fs.writeFileSync(planFile, JSON.stringify(plan, null, 2));
  return planFile;
}

function writeEnv(home: string, lines: Record<string, string>) {
  const body = Object.entries(lines).map(([k, v]) => `${k}='${String(v).replace(/'/g, "'\\''")}'`).join('\n') + '\n';
  fs.writeFileSync(path.join(home, '.shelly/agents/.env'), body);
}

function runExecutor(args: string[], home: string): Promise<{ status: number | null; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { env: { ...process.env, HOME: home }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (c) => (stderr += c));
    child.on('close', (status) => resolve({ status, stderr }));
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// Attended draft actions request approval; auto-accept the first one.
async function approveNextAction(home: string): Promise<void> {
  const requestDir = path.join(home, '.shelly/agents/action-approvals');
  const replyDir = path.join(home, '.shelly/agents/action-approval-replies');
  for (let i = 0; i < 120; i += 1) {
    const requests = fs.existsSync(requestDir)
      ? fs.readdirSync(requestDir).filter((n) => n.startsWith('action-') && n.endsWith('.json'))
      : [];
    if (requests.length > 0) {
      const bytes = fs.readFileSync(path.join(requestDir, requests[0]));
      const request = JSON.parse(bytes.toString('utf8'));
      const requestSha256 = crypto.createHash('sha256').update(bytes).digest('hex');
      fs.mkdirSync(replyDir, { recursive: true });
      fs.writeFileSync(
        path.join(replyDir, `action-${request.runId}.reply.json`),
        JSON.stringify({ runId: request.runId, decision: 'accept', by: 'test', requestSha256, ts: new Date().toISOString() }) + '\n',
      );
      return;
    }
    await delay(50);
  }
}

function latestRunLog(home: string, agentId: string): any | null {
  const dir = path.join(home, `.shelly/agents/logs/${agentId}`);
  if (!fs.existsSync(dir)) return null;
  const logs = fs.readdirSync(dir).filter((n) => /^\d+\.json$/.test(n)).sort();
  if (!logs.length) return null;
  return JSON.parse(fs.readFileSync(path.join(dir, logs[logs.length - 1]), 'utf8'));
}

function brokerAudit(home: string, agentId: string): any[] {
  const f = path.join(home, `.shelly/agents/logs/${agentId}/agent-driver-audit.jsonl`);
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

function countMd(dir: string): number {
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) n += countMd(path.join(dir, e.name));
    else if (e.name.endsWith('.md')) n += 1;
  }
  return n;
}

describe('plan-executor codex dispatch (b-2 inc2)', () => {
  it('dispatches tool.type:codex through the broker codex.exec op, not HTTP', async () => {
    // codex absent -> broker codex.exec ENOENT -> permanent(22) -> executor soft-fails
    // (handled). Cross-platform. Proves the codex plan takes the codex.exec path (a
    // codex.exec audit entry) and never drafts a sourceless result.
    const home = makeHome();
    const agentId = 'agent-codex-absent';
    const planFile = makeCodexPlan(home, agentId);
    writeEnv(home, { SHELLY_CODEX_BIN: path.join(home, 'no-such-codex') });

    const result = await runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker], home);

    expect(result.status).toBe(0); // handled soft-failure exits 0
    const log = latestRunLog(home, agentId);
    expect(log && log.status).toBe('error');
    const audit = brokerAudit(home, agentId);
    const codexEntry = audit.find((e) => e.kind === 'codex.exec');
    expect(codexEntry).toBeTruthy();
    expect(codexEntry.egress).toBe('unmediated-codex');
    expect(countMd(path.join(home, 'agent-output'))).toBe(0);
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });

  // Mock-success path spawns a POSIX shebang codex; skipped on win32 (shebang not
  // directly spawnable there). Runs on Linux CI / device.
  const itPosix = process.platform === 'win32' ? it.skip : it;
  itPosix('completes a codex draft when codex returns primary-source URLs', async () => {
    const home = makeHome();
    const agentId = 'agent-codex-ok';
    const planFile = makeCodexPlan(home, agentId);
    const mock = path.join(home, 'mock-codex');
    fs.writeFileSync(
      mock,
      ['#!/usr/bin/env node',
       "if (process.argv[2] !== 'exec') { process.exit(2); }",
       'process.stdout.write("# Release notes\\n- item https://example.com/a\\n- item https://example.com/b\\n");',
       'process.exit(0);'].join('\n') + '\n',
    );
    fs.chmodSync(mock, 0o755);
    writeEnv(home, { SHELLY_CODEX_BIN: mock });

    const run = runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker], home);
    void approveNextAction(home);
    const result = await run;

    expect(result.status).toBe(0);
    const log = latestRunLog(home, agentId);
    expect(log && log.status).toBe('success');
    const audit = brokerAudit(home, agentId);
    const codexEntry = audit.find((e) => e.kind === 'codex.exec');
    expect(codexEntry).toBeTruthy();
    expect(codexEntry.egress).toBe('unmediated-codex');
    expect(codexEntry.class).toBe('ok');
    expect(countMd(path.join(home, 'agent-output'))).toBe(1);
    // The audit must not carry the codex prompt or output URLs.
    expect(JSON.stringify(audit)).not.toContain('example.com');
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });

  // --- unattended trust gate (b-2 inc3) ---

  function unattendedArgs(agentId: string, withEscalation: boolean): string[] {
    const base = [
      '--unattended', '1',
      '--trusted-autonomous-agent-id', agentId,
      '--trusted-autonomous-action', 'draft',
      '--trusted-tool-type', 'codex',
    ];
    return withEscalation ? [...base, '--trusted-codex-escalation', '1'] : base;
  }

  function writeSucceedingMock(home: string): string {
    const mock = path.join(home, 'mock-codex');
    fs.writeFileSync(
      mock,
      ['#!/usr/bin/env node',
       "if (process.argv[2] !== 'exec') { process.exit(2); }",
       'process.stdout.write("# News\\n- item https://example.com/a\\n");',
       'process.exit(0);'].join('\n') + '\n',
    );
    try { fs.chmodSync(mock, 0o755); } catch (_) { /* win32 */ }
    return mock;
  }

  it('unattended codex fails closed WITHOUT --trusted-codex-escalation (no egress, no draft)', async () => {
    // Load-bearing: an alarm-fired codex plan must NOT reach OpenAI without the native
    // escalation grant. Cross-platform — it fails at the pre-IO gate before any spawn.
    const home = makeHome();
    const agentId = 'agent-codex-unatt-deny';
    const planFile = makeCodexPlan(home, agentId);
    writeEnv(home, { SHELLY_CODEX_BIN: writeSucceedingMock(home) }); // present but must NOT run

    const result = await runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker, ...unattendedArgs(agentId, false)], home);

    expect(result.status).toBe(0);
    expect((latestRunLog(home, agentId) || {}).status).toBe('skipped');
    // codex.exec never ran → no audit entry, no draft.
    expect(brokerAudit(home, agentId).find((e) => e.kind === 'codex.exec')).toBeFalsy();
    expect(countMd(path.join(home, 'agent-output'))).toBe(0);
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });

  it('unattended codex fails closed WITH the grant but needsWeb=false (defense-in-depth)', async () => {
    // The escalation grant is scoped to research (needsWeb). A tampered non-research
    // codex plan carrying the flag must still fail closed before egress.
    const home = makeHome();
    const agentId = 'agent-codex-unatt-nonweb';
    const planFile = makeCodexPlan(home, agentId, { needsWeb: false });
    writeEnv(home, { SHELLY_CODEX_BIN: writeSucceedingMock(home) });

    const result = await runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker, ...unattendedArgs(agentId, true)], home);

    expect(result.status).toBe(0);
    expect((latestRunLog(home, agentId) || {}).status).toBe('skipped');
    expect(brokerAudit(home, agentId).find((e) => e.kind === 'codex.exec')).toBeFalsy();
    expect(countMd(path.join(home, 'agent-output'))).toBe(0);
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });

  itPosix('unattended codex runs WITH --trusted-codex-escalation on a needsWeb plan (draft auto-approved)', async () => {
    const home = makeHome();
    const agentId = 'agent-codex-unatt-ok';
    const planFile = makeCodexPlan(home, agentId);
    writeEnv(home, { SHELLY_CODEX_BIN: writeSucceedingMock(home) });

    const result = await runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker, ...unattendedArgs(agentId, true)], home);

    expect(result.status).toBe(0);
    expect((latestRunLog(home, agentId) || {}).status).toBe('success');
    const codexEntry = brokerAudit(home, agentId).find((e) => e.kind === 'codex.exec');
    expect(codexEntry && codexEntry.egress).toBe('unmediated-codex');
    // Draft auto-approved (trusted) — no interactive approval needed for unattended.
    expect(countMd(path.join(home, 'agent-output'))).toBe(1);
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });

  // b-2 Finding 1 (independent cloud-CC review): a __suppressed__ non-final
  // orchestration step still spends its tool. The __suppressed__ fast-path in
  // unattendedPreflightFailure previously returned before the codex trust check,
  // so a stale unattended suppressed+codex plan (orchestration interrupted before
  // the post-run restore) could egress to OpenAI with NO grant. The gate now
  // requires the same codex escalation grant for suppressed codex steps.
  it('unattended SUPPRESSED codex fails closed WITHOUT the grant (no egress, no draft)', async () => {
    const home = makeHome();
    const agentId = 'agent-codex-suppressed-nogrant';
    const planFile = makeCodexPlan(home, agentId, { needsWeb: true, action: { type: '__suppressed__' } });
    // The gate refuses before any spawn, so no mock codex is needed.
    const result = await runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker, ...unattendedArgs(agentId, false)], home);

    expect(result.status).toBe(0);
    expect((latestRunLog(home, agentId) || {}).status).toBe('skipped');
    expect(brokerAudit(home, agentId).find((e) => e.kind === 'codex.exec')).toBeFalsy();
    expect(countMd(path.join(home, 'agent-output'))).toBe(0);
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });

  itPosix('unattended SUPPRESSED codex WITH the grant on a needsWeb plan still runs (legit orchestration step)', async () => {
    const home = makeHome();
    const agentId = 'agent-codex-suppressed-ok';
    const planFile = makeCodexPlan(home, agentId, { needsWeb: true, action: { type: '__suppressed__' } });
    writeEnv(home, { SHELLY_CODEX_BIN: writeSucceedingMock(home) });

    const result = await runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker, ...unattendedArgs(agentId, true)], home);

    expect(result.status).toBe(0);
    // Suppressed step saves a draft for the next step but never notifies; the
    // grant lets the codex egress proceed, so codex.exec IS invoked.
    const codexEntry = brokerAudit(home, agentId).find((e) => e.kind === 'codex.exec');
    expect(codexEntry && codexEntry.egress).toBe('unmediated-codex');
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });

  itPosix('soft-fails a needsWeb codex draft when codex returns no URL (no essay drafted)', async () => {
    const home = makeHome();
    const agentId = 'agent-codex-nourl';
    const planFile = makeCodexPlan(home, agentId);
    const mock = path.join(home, 'mock-codex');
    fs.writeFileSync(
      mock,
      ['#!/usr/bin/env node',
       "if (process.argv[2] !== 'exec') { process.exit(2); }",
       'process.stdout.write("A workflow description with no sources.\\n");',
       'process.exit(0);'].join('\n') + '\n',
    );
    fs.chmodSync(mock, 0o755);
    writeEnv(home, { SHELLY_CODEX_BIN: mock });

    const result = await runExecutor([executor, '--plan-file', planFile, '--home', home, '--agent-id', agentId, '--broker', broker], home);

    expect(result.status).toBe(0);
    const log = latestRunLog(home, agentId);
    expect(log && log.status).toBe('error');
    expect(String(log.errorMessage || '')).toMatch(/no primary-source links/i);
    expect(countMd(path.join(home, 'agent-output'))).toBe(0);
    try { fs.rmSync(home, { recursive: true, force: true }); } catch (_) {}
  });
});
