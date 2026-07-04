jest.mock('@/lib/home-path', () => ({ getHomePath: () => '/home/shelly-test' }));
// Empty mock: if the EVENT_QUEUE_ENABLED gate ever leaked, the shadow path
// would hit this stub, throw, and surface as a console.warn (asserted below).
jest.mock('expo-file-system/legacy', () => ({}));

import { EventQueue } from '@/lib/event-queue/event-queue';
import { InMemoryQueueStorage } from '@/lib/event-queue/storage-memory';
import { AGENT_RUN_TOPIC, buildScheduledFireEnqueue, EVENT_QUEUE_ENABLED } from '@/lib/event-queue/wiring';
import { shadowEnqueueScheduledFire, type ShadowDeps } from '@/lib/event-queue/shadow';
import { FakeClock, SeqIdGen } from '../support/event-queue-harness';

function makeDeps(): ShadowDeps {
  const adapter = new InMemoryQueueStorage();
  const queue = new EventQueue({ adapter, clock: new FakeClock(1000), idGen: new SeqIdGen() });
  return { adapter, queue };
}

const AGENT = { id: 'agent-42' };
const SCHEDULE = { intervalMs: 3600000, cron: '0 * * * *' };

describe('EVENT-001 Increment 0 shadow-producer — dormancy gate', () => {
  it('ships flag-OFF', () => {
    expect(EVENT_QUEUE_ENABLED).toBe(false);
  });

  it('shadowEnqueueScheduledFire is a silent no-op while EVENT_QUEUE_ENABLED=false', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      // If the gate leaked, the lazy expo port would be constructed over the
      // empty expo-file-system mock, throw, and be logged via console.warn.
      await expect(shadowEnqueueScheduledFire(AGENT, SCHEDULE)).resolves.toBeUndefined();
      expect(logSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      logSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });

  it('never touches an injected deps queue while the flag is false (no leak past the gate)', async () => {
    const deps = makeDeps();
    const enqueueSpy = jest.spyOn(deps.queue, 'enqueue');
    const loadSpy = jest.spyOn(deps.queue, 'load');
    await shadowEnqueueScheduledFire(AGENT, SCHEDULE, deps);
    expect(enqueueSpy).not.toHaveBeenCalled();
    expect(loadSpy).not.toHaveBeenCalled();
  });
});

describe('buildScheduledFireEnqueue (pure record-building logic)', () => {
  it('matches the shape shadowEnqueueScheduledFire would enqueue', () => {
    const input = buildScheduledFireEnqueue(AGENT.id, SCHEDULE.intervalMs, SCHEDULE.cron);
    expect(input.topic).toBe(AGENT_RUN_TOPIC);
    expect(input.source).toBe('schedule');
    expect(input.payload).toEqual({
      agentId: AGENT.id,
      intervalMs: SCHEDULE.intervalMs,
      cron: SCHEDULE.cron,
    });
    expect(input.dedupKey).toBe(`${AGENT_RUN_TOPIC}:${AGENT.id}`);
  });
});

// Exercises the enqueue mechanics the way shadowEnqueueScheduledFire would if
// EVENT_QUEUE_ENABLED were true — done directly against an injected in-memory
// queue (no flag flip, no expo-file-system) to prove the plumbing (load once,
// build via buildScheduledFireEnqueue, enqueue with the agent's dedupKey,
// re-arm collapses onto the same record) is correct ahead of any future
// flag-ON cutover.
describe('shadow enqueue mechanics (flag bypassed via direct queue use, no gate exercised)', () => {
  it('enqueues a record with the agent dedupKey and the built payload', async () => {
    const deps = makeDeps();
    await deps.queue.load();
    const input = buildScheduledFireEnqueue(AGENT.id, SCHEDULE.intervalMs, SCHEDULE.cron);
    const result = await deps.queue.enqueue(input);
    expect(result.deduped).toBe(false);

    const [rec] = deps.queue.peek();
    expect(rec.topic).toBe(AGENT_RUN_TOPIC);
    expect(rec.source).toBe('schedule');
    expect(rec.dedupKey).toBe(`agent.run:${AGENT.id}`);
    expect(rec.payload).toEqual({
      agentId: AGENT.id,
      intervalMs: SCHEDULE.intervalMs,
      cron: SCHEDULE.cron,
    });
  });

  it('a re-arm before the prior fire is consumed collapses onto the same record (dedup)', async () => {
    const deps = makeDeps();
    await deps.queue.load();
    const first = await deps.queue.enqueue(
      buildScheduledFireEnqueue(AGENT.id, SCHEDULE.intervalMs, SCHEDULE.cron)
    );
    const second = await deps.queue.enqueue(
      buildScheduledFireEnqueue(AGENT.id, 60000, '*/1 * * * *')
    );
    expect(second.deduped).toBe(true);
    expect(second.id).toBe(first.id);
    expect(deps.queue.peek()).toHaveLength(1);
  });
});

describe('shadowEnqueueScheduledFire is unreachable while EVENT_QUEUE_ENABLED=false', () => {
  it('documents the contract enforced at the agent-manager call-site', () => {
    // This module has no way to be reached from agent-manager except inside
    // `if (EVENT_QUEUE_ENABLED)` (see lib/agent-manager.ts materializeAgent),
    // so the guarantee lives in that gate plus this module's own internal
    // `if (!EVENT_QUEUE_ENABLED) return;` (belt-and-braces, mirrors MEMORY-001).
    expect(EVENT_QUEUE_ENABLED).toBe(false);
  });
});
