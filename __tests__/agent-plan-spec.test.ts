jest.mock('@/lib/home-path', () => ({
  getHomePath: () => '/home/shelly-test',
}));

import { buildAgentPlanSpec, PLAN_SPEC_KIND, PLAN_SPEC_SCHEMA_VERSION, validateAgentPlanSpec } from '@/lib/agent-plan-spec';
import type { Agent } from '@/store/types';

function agent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: 'agent-plan-test',
    name: 'Plan Test',
    description: 'plan',
    prompt: 'say hello',
    schedule: null,
    tool: { type: 'local' },
    autonomous: true,
    autonomyLevel: 'L1',
    workspaceRoot: '/tmp/work',
    outputPath: '~/agent-output',
    outputTemplate: null,
    action: { type: 'draft' },
    enabled: true,
    lastRun: null,
    lastResult: null,
    createdAt: 1,
    version: 1,
    ...overrides,
  };
}

describe('Agent PlanSpec v1', () => {
  it('builds a versioned sidecar without raw API secret fields', () => {
    const spec = buildAgentPlanSpec(agent({ autonomous: false, tool: { type: 'perplexity', model: 'sonar' } }));

    expect(spec.kind).toBe(PLAN_SPEC_KIND);
    expect(spec.schemaVersion).toBe(PLAN_SPEC_SCHEMA_VERSION);
    expect(spec.tool).toMatchObject({ type: 'perplexity', authRef: 'perplexity' });
    expect(spec.policy.level).toBe('L1');
    expect(spec.output.suggestedRoots).toEqual(expect.arrayContaining([expect.stringContaining('/agent-output')]));

    const serialized = JSON.stringify(spec);
    expect(serialized).not.toContain('PERPLEXITY_API_KEY');
    expect(serialized).not.toContain('Authorization');
    expect(serialized).not.toContain('Bearer ');
  });

  it('marks unsupported tools fail-closed while preserving broker-supported actions', () => {
    const spec = buildAgentPlanSpec(agent({
      autonomous: false,
      tool: { type: 'ab-article-eval' },
      action: { type: 'cli', command: 'rm -rf /' },
    }));

    expect(spec.tool.type).toBe('unsupported');
    expect(spec.tool.unsupportedReason).toContain('does not support ab-article-eval tools yet');
    expect(spec.action.type).toBe('cli');
    expect(spec.action.command).toBe('rm -rf /');
    expect(spec.action.safety?.level).toBe('CRITICAL');
  });

  it('maps the escalation-ladder codex tool to a codex PlanSpec tool without an authRef (b-2)', () => {
    // The ladder pins CODEX ({type:'cli', cli:'codex'}) for a web→Codex escalation.
    // toPlanTool maps it to a 'codex' PlanSpec tool the executor runs via codex.exec.
    // codex reads its own ~/.codex/auth.json, so there is NO broker authRef.
    const spec = buildAgentPlanSpec(agent({
      tool: { type: 'cli', cli: 'codex' },
      prompt: 'collect the latest release notes with sources',
    }));

    expect(spec.tool.type).toBe('codex');
    expect((spec.tool as { authRef?: string }).authRef).toBeUndefined();
    const serialized = JSON.stringify(spec);
    expect(serialized).not.toContain('Authorization');
    expect(serialized).not.toContain('Bearer ');
  });

  it('serializes webhook and cli actions without raw authorization material', () => {
    const webhook = buildAgentPlanSpec(agent({
      action: { type: 'webhook', webhookUrl: 'https://hooks.example.test/incoming' },
    }));
    expect(webhook.action).toMatchObject({
      type: 'webhook',
      webhookUrl: 'https://hooks.example.test/incoming',
    });

    const cli = buildAgentPlanSpec(agent({
      action: { type: 'cli', command: 'printf ok' },
    }));
    expect(cli.action).toMatchObject({
      type: 'cli',
      command: 'printf ok',
    });
    expect(cli.action.safety?.level).toBe('SAFE');

    const serialized = JSON.stringify({ webhook, cli });
    expect(serialized).not.toContain('Authorization');
    expect(serialized).not.toContain('Bearer ');
  });

  it('bakes the shared research-collection contract (incl. Japanese output directive) for needsWeb agents (C-3 parity)', () => {
    // The PlanSpec executor prompt must match the legacy .sh contract so research output
    // is equivalent under the C-3 default flip (buildExecutorPrompt reuses the shared
    // buildResearchCollectionPrompt helper).
    const jp = buildAgentPlanSpec(agent({ prompt: '最新のAIニュースを出典URL付きで収集して' }));
    expect(jp.prompt).toContain('OUTPUT LANGUAGE (REQUIRED)');
    expect(jp.prompt).toContain('research-collection agent. EXECUTE this task NOW using live web search');
    expect(jp.prompt).toContain('最新のAIニュースを出典URL付きで収集して');

    const en = buildAgentPlanSpec(agent({ prompt: 'collect the latest AI news with source URLs' }));
    expect(en.prompt).toContain('research-collection agent. EXECUTE this task NOW');
    expect(en.prompt).not.toContain('OUTPUT LANGUAGE'); // English task → no JP directive

    const nonWeb = buildAgentPlanSpec(agent({ prompt: 'say hello' }));
    expect(nonWeb.prompt).toBe('say hello'); // non-needsWeb → raw prompt, no contract
  });

  it('validates schema version and agent id', () => {
    const spec = buildAgentPlanSpec(agent());
    expect(validateAgentPlanSpec(spec).ok).toBe(true);
    expect(validateAgentPlanSpec({ ...spec, schemaVersion: 99 }).ok).toBe(false);
    expect(validateAgentPlanSpec({ ...spec, agent: { ...spec.agent, id: '../../bad' } }).ok).toBe(false);
  });
});
