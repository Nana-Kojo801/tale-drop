import raw from '../../../../config/schedule.json';

export interface Schedule {
  /** Milliseconds since epoch, or null while the next game is being written. */
  nextDropAt: number | null;
  cadence: string;
}

function parse(): Schedule {
  const r = raw as { nextDropAt: string | null; cadence?: string };
  let at: number | null = null;
  if (typeof r.nextDropAt === 'string') {
    const t = Date.parse(r.nextDropAt);
    if (Number.isNaN(t)) throw new Error(`config/schedule.json: nextDropAt "${r.nextDropAt}" is not an ISO date`);
    at = t;
  }
  return { nextDropAt: at, cadence: r.cadence ?? 'weekly' };
}

export const schedule = parse();

export function splitDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}
