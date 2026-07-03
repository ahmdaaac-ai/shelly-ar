import { execFile } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// Integration test for the broker `codex.exec` op (b-2 inc1). Real codex is
// device/quota-gated, so we point --codex-bin at a mock node script that behaves
// like `codex exec <prompt>` (prints, exits with a chosen code / usage-limit
// text). This exercises the broker's spawn wiring, combined-output capture,
// failure classification, and the unmediated audit — everything except the real
// on-device linker64/LD_PRELOAD spawn, which the device-verify harness covers.
const BROKER = path.resolve(__dirname, '..', 'scripts', 'shelly-capability-broker.js');

interface CodexRunResult {
  code: number;
  out: string;
  audit: any[];
}

function makeDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'cap-codex-'));
}

// A mock `codex` launcher: `node mock-codex.js exec <prompt>`. It echoes a
// marker + the prompt, then optionally prints usage-limit text and exits with a
// configured code, so we can drive each classification branch.
function writeMockCodex(dir: string, opts: { exit: number; body?: string }): string {
  const p = path.join(dir, 'mock-codex.js');
  fs.writeFileSync(
    p,
    [
      '#!/usr/bin/env node',
      'const args = process.argv.slice(2);',
      "if (args[0] !== 'exec') { process.stderr.write('bad subcommand\\n'); process.exit(2); }",
      'process.stdout.write("CODEX_RAN prompt=" + (args[1] || "") + "\\n");',
      opts.body ? `process.stdout.write(${JSON.stringify(opts.body)} + "\\n");` : '',
      `process.exit(${opts.exit});`,
    ].join('\n') + '\n',
  );
  return p;
}

// These tests spawn a real codex-like child (a POSIX shebang mock). CI and the
// target device are both Linux; on Windows a shebang script isn't directly
// spawnable, so the suite is skipped there. The real on-device linker64/
// LD_PRELOAD codex spawn is covered separately by the device-verify harness.
const describeCodex = process.platform === 'win32' ? describe.skip : describe;

describeCodex('broker codex.exec op (b-2 inc1, dormant)', () => {
  // The broker runs `<codex-bin> exec <prompt>`. The mock is a shebang node script
  // used directly as codex-bin (CI is Linux, so the shebang resolves); it stands in
  // for the real device codex, whose linker64/LD_PRELOAD spawn the device-verify
  // harness covers separately.
  function runWithMock(dir: string, prompt: string, mockOpts: { exit: number; body?: string }, timeoutSeconds?: number) {
    const mock = writeMockCodex(dir, mockOpts);
    fs.chmodSync(mock, 0o755);
    const outFile = path.join(dir, 'result.txt');
    const auditFile = path.join(dir, 'audit.jsonl');
    const promptFile = path.join(dir, 'prompt.txt');
    fs.writeFileSync(promptFile, prompt);
    const argv = [
      BROKER,
      '--op', 'codex.exec',
      '--prompt-file', promptFile,
      '--out', outFile,
      '--audit-log', auditFile,
      '--agent-id', 'agent-b2test',
      '--timeout-seconds', String(timeoutSeconds ?? 30),
      '--codex-bin', mock,
    ];
    return new Promise<CodexRunResult>((resolve) => {
      execFile('node', argv, { encoding: 'utf8' }, (err: any) => {
        const code = err ? (typeof err.code === 'number' ? err.code : 1) : 0;
        const read = (f: string) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
        const auditText = read(auditFile).trim();
        const audit = auditText ? auditText.split('\n').map((l) => JSON.parse(l)) : [];
        resolve({ code, out: read(outFile), audit });
      });
    });
  }

  it('spawns codex, captures combined output, exits 0 on a clean run', async () => {
    const dir = makeDir();
    const r = await runWithMock(dir, 'summarize the latest release notes', { exit: 0, body: 'done https://example.com/a' });
    expect(r.code).toBe(0);
    expect(r.out).toContain('CODEX_RAN prompt=summarize the latest release notes');
    expect(r.out).toContain('https://example.com/a');
  });

  it('passes the prompt via file (never through a shell) so shell metacharacters are literal', async () => {
    const dir = makeDir();
    const evil = 'news; rm -rf $HOME `id` && echo pwned';
    const r = await runWithMock(dir, evil, { exit: 0 });
    // The whole string arrives as one argv token, verbatim — no expansion/splitting.
    expect(r.out).toContain('CODEX_RAN prompt=' + evil);
    expect(r.code).toBe(0);
  });

  it('classifies a non-zero exit as permanent (22)', async () => {
    const dir = makeDir();
    const r = await runWithMock(dir, 'x', { exit: 1, body: 'some hard error' });
    expect(r.code).toBe(22);
    const entry = r.audit[r.audit.length - 1];
    expect(entry.class).toBe('permanent');
    expect(entry.exitCode).toBe(1);
  });

  it('classifies a non-zero exit as permanent (22) EVEN with usage-limit text (.sh parity)', async () => {
    // .sh parity: `mark_http_failure "$CODEX_EXIT"` on a non-zero exit is permanent;
    // the usage-limit grep is an `elif` reached only on exit 0. So a non-zero exit
    // stays permanent regardless of the banner text.
    const dir = makeDir();
    const r = await runWithMock(dir, 'x', { exit: 1, body: 'You have hit your usage limit, try later' });
    expect(r.code).toBe(22);
    expect(r.audit[r.audit.length - 1].class).toBe('permanent');
  });

  it('classifies a usage-limit refusal on a zero exit as transient (23)', async () => {
    const dir = makeDir();
    const r = await runWithMock(dir, 'x', { exit: 0, body: 'Error 429: too many requests' });
    expect(r.code).toBe(23);
    expect(r.audit[r.audit.length - 1].class).toBe('transient-usage-limit');
  });

  it('classifies an absent codex binary (ENOENT) as permanent (22) — retry cannot help', async () => {
    const dir = makeDir();
    const outFile = path.join(dir, 'result.txt');
    const auditFile = path.join(dir, 'audit.jsonl');
    const promptFile = path.join(dir, 'prompt.txt');
    fs.writeFileSync(promptFile, 'x');
    const argv = [
      BROKER, '--op', 'codex.exec', '--prompt-file', promptFile, '--out', outFile,
      '--audit-log', auditFile, '--agent-id', 'a', '--timeout-seconds', '10',
      '--codex-bin', path.join(dir, 'does-not-exist-codex'),
    ];
    const r = await new Promise<CodexRunResult>((resolve) => {
      execFile('node', argv, { encoding: 'utf8' }, (err: any) => {
        const code = err ? (typeof err.code === 'number' ? err.code : 1) : 0;
        const read = (f: string) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
        const auditText = read(auditFile).trim();
        const audit = auditText ? auditText.split('\n').map((l) => JSON.parse(l)) : [];
        resolve({ code, out: read(outFile), audit });
      });
    });
    expect(r.code).toBe(22);
    expect(r.audit[r.audit.length - 1].class).toBe('permanent');
    expect(r.audit[r.audit.length - 1].reason).toBe('ENOENT');
  });

  it('audits the egress as unmediated and never records the prompt or codex output', async () => {
    const dir = makeDir();
    const secretish = 'sk-ant-SECRETSECRETSECRETSECRET1234567890 https://private.example/leak';
    const r = await runWithMock(dir, 'collect news about ' + secretish, { exit: 0, body: secretish });
    const auditText = JSON.stringify(r.audit);
    // Honest label: this egress did NOT pass through the broker.
    expect(r.audit[r.audit.length - 1].egress).toBe('unmediated-codex');
    expect(r.audit[r.audit.length - 1].kind).toBe('codex.exec');
    // Metadata only — prompt text / URLs / secrets must not be in the audit.
    expect(auditText).not.toContain('private.example');
    expect(auditText).not.toContain('collect news');
    expect(auditText).not.toContain('sk-ant-');
  });
});
