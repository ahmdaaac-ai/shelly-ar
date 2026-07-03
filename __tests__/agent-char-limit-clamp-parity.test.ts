/**
 * G6: parity test between enforceCharLimit()/clampCharLimit() (TS, used to build
 * the SOFT in-prompt hint + by any TS caller) and CHAR_LIMIT_CLAMP_JS (the raw
 * node script embedded into the generated agent .sh via buildCharLimitClampScript,
 * lib/agent-executor.ts — the HARD save-path guarantee). The embedded script runs
 * as a standalone node process outside the app bundle, so it cannot import the TS
 * implementation and is a hand-kept mirror instead. This test executes the actual
 * embedded JS (via node, exactly as the generated bash invokes it:
 * `shelly_node - "$file" "$limit" <<'EOF' ... EOF`) against the same inputs as
 * enforceCharLimit() and asserts byte-identical output — any hand-edit drift
 * between the two implementations fails here instead of silently shipping a
 * clamp that disagrees with the documented/tested TS behaviour.
 */
jest.mock('@/lib/home-path', () => ({
  getHomePath: () => '/home/shelly-test',
}));

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { enforceCharLimit } from '@/lib/agent-pipeline-presets';
import { CHAR_LIMIT_CLAMP_JS } from '@/lib/agent-executor';

/** Run the embedded clamp script exactly as the generated bash does: node reads
 *  the script from stdin (`-`), with [file, limit] as the extra positional args. */
function runEmbeddedClamp(text: string, limit: number): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'char-limit-clamp-'));
  const file = path.join(dir, 'result.md');
  try {
    fs.writeFileSync(file, text, 'utf8');
    const out = execFileSync('node', ['-', file, String(limit)], {
      input: CHAR_LIMIT_CLAMP_JS,
      encoding: 'utf8',
    });
    return out;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('G6 char-limit clamp — TS/embedded-JS parity', () => {
  it('short text (no clamp needed)', () => {
    const text = '短い文です。';
    expect(runEmbeddedClamp(text, 280)).toBe(enforceCharLimit(text, 280));
  });

  it('long text with a sentence terminator inside the ≥60% budget window (cuts at the boundary)', () => {
    const text = 'あ'.repeat(250) + '。' + 'い'.repeat(100);
    const ts = enforceCharLimit(text, 300);
    expect(ts.endsWith('。')).toBe(true);
    expect(runEmbeddedClamp(text, 300)).toBe(ts);
  });

  it('long text with no usable boundary (hard cut + ellipsis)', () => {
    const text = 'あ'.repeat(500);
    const ts = enforceCharLimit(text, 100);
    expect(ts.endsWith('…')).toBe(true);
    expect(runEmbeddedClamp(text, 100)).toBe(ts);
  });

  it('Japanese multi-byte text is counted in code points, not UTF-8 bytes', () => {
    // Every 'あ' is 3 bytes in UTF-8 but exactly 1 code point — a byte-based
    // clamp would cut this text roughly 3x earlier than the code-point clamp.
    const text = 'あ'.repeat(500);
    const ts = enforceCharLimit(text, 280);
    expect(Array.from(ts).length).toBeLessThanOrEqual(280);
    expect(runEmbeddedClamp(text, 280)).toBe(ts);
  });

  it('an out-of-range limit is clamped identically (too low and too high)', () => {
    const text = 'テスト本文。'.repeat(50);
    for (const limit of [5, 50000]) {
      expect(runEmbeddedClamp(text, limit)).toBe(enforceCharLimit(text, limit));
    }
  });
});
