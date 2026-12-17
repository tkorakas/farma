import type { NeedKind, NeedReport } from '../sim/lifecycle';

/** How a need hint looks. Pure, so the urgency mapping is tested without Pixi. */
export interface AlertStyle {
  color: number;
  /** A soft halo behind the icon, only when the need is critical. */
  glow: boolean;
  alpha: number;
}

export const ALERT_CALM = 0x0099db;
export const ALERT_CRITICAL = 0xe43b44;

export function alertStyle(need: NeedReport): AlertStyle {
  if (need.critical) return { color: ALERT_CRITICAL, glow: true, alpha: 1 };
  // Fades in as the deadline approaches, so a plant far from needing anything is not shouting.
  return { color: ALERT_CALM, glow: false, alpha: 0.6 + 0.4 * Math.min(1, need.urgency * 2) };
}

/** Icon per kind of need. A new kind of need adds one entry. */
export const ALERT_ICONS: Record<NeedKind, 'drop'> = { water: 'drop' };
