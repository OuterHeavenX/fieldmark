import { readFileSync } from 'node:fs';

/** Load the generated Scriptable file in a mocked Scriptable runtime. */
export async function loadWidget(env: { location?: any; widgetFamily?: string; runsInWidget?: boolean; run?: boolean } = {}) {
  const src = readFileSync(new URL('../scriptable/FieldmarksScanner.js', import.meta.url), 'utf8');
  const made: any[] = [];
  class Stack { kids: any[] = []; addStack() { const s = new Stack(); this.kids.push(s); return s; } addText(t: string) { const x = { text: t } as any; this.kids.push(x); return x; } addSpacer() {} centerAlignContent() {} layoutVertically() {} setPadding() {} }
  class ListWidget extends Stack { url = ''; refreshAfterDate: Date | null = null; backgroundGradient: any; constructor() { super(); made.push(this); } async presentMedium() {} }
  class Color { constructor(public hex: string) {} }
  class LinearGradient { colors: any[] = []; locations: number[] = []; }
  class DateFormatter { useNoDateStyle() {} useShortTimeStyle() {} string(d: Date) { return d.toISOString().slice(11, 16); } }
  const Font = new Proxy({}, { get: () => () => ({}) });
  const Location = { setAccuracyToHundredMeters() {}, current: async () => { if (env.location === 'throw') throw new Error('denied'); return env.location ?? null; } };
  const Timer = { schedule: (_ms: number, _r: boolean, fn: () => void) => setTimeout(fn, 5) };
  let widget: any = null;
  const Script = { setWidget: (w: any) => { widget = w; }, complete() {} };
  const config = { runsInWidget: env.runsInWidget ?? true, widgetFamily: env.widgetFamily ?? 'medium' };
  const module = { __fmTest: !env.run };
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const fn = new AsyncFunction('module', 'ListWidget', 'Color', 'LinearGradient', 'DateFormatter', 'Font', 'Location', 'Timer', 'Script', 'config',
    src + '\nreturn { computeLeads, FMCore, GAME_URL, SCAN_URL };');
  const api = await fn(module, ListWidget, Color, LinearGradient, DateFormatter, Font, Location, Timer, Script, config);
  return { ...api, widget: () => widget, made };
}

export function texts(node: any): string[] {
  const out: string[] = [];
  const walk = (n: any) => { if (n.text !== undefined) out.push(n.text); (n.kids ?? []).forEach(walk); };
  walk(node);
  return out;
}
