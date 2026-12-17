import { describe, expect, it } from 'vitest';
import type { NeedReport } from '../sim/lifecycle';
import { ALERT_CALM, ALERT_CRITICAL, alertStyle } from './plantAlerts';

const need = (o: Partial<NeedReport>): NeedReport => ({ kind: 'water', urgency: 0, overdue: false, critical: false, ...o });

describe('alertStyle', () => {
  it('is calm and unglowing while approaching', () => {
    const s = alertStyle(need({ urgency: 0.4 }));
    expect(s).toMatchObject({ color: ALERT_CALM, glow: false });
  });
  it('fades in as urgency rises', () => {
    expect(alertStyle(need({ urgency: 0.4 })).alpha).toBeLessThan(alertStyle(need({ urgency: 0.5, overdue: true })).alpha);
  });
  it('stays calm while merely overdue', () => {
    expect(alertStyle(need({ urgency: 0.6, overdue: true })).glow).toBe(false);
  });
  it('turns red and glows once critical', () => {
    expect(alertStyle(need({ urgency: 0.9, overdue: true, critical: true }))).toMatchObject({
      color: ALERT_CRITICAL,
      glow: true,
      alpha: 1,
    });
  });
});
