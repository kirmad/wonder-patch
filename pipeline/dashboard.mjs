// Terminal dashboard for the pipeline. Usage: node pipeline/dashboard.mjs [--once]
// Reads the web panel's /status endpoint, so start pipeline/panel.mjs first.
import fs from 'node:fs';
import { exec } from 'node:child_process';
import { at } from './lib.mjs';

const URL_ = process.env.PANEL_URL || 'http://localhost:4322';
const ONCE = process.argv.includes('--once');
const C = { ink: '236;226;242', dim: '139;121;150', track: '66;49;78', sun: '255;201;77', coral: '255;143;112', green: '142;208;180', blue: '169;184;245', red: '255;120;120' };
const fg = (c, s) => `\x1b[38;2;${C[c]}m${s}\x1b[39m`;
const bold = s => `\x1b[1m${s}\x1b[22m`;
const STAGE = { write: ['coral', 'Written'], check: ['sun', 'Checked'], picture: ['blue', 'Pictured'], spanish: ['green', 'Finished'] };
const VERB = { write: 'writing', check: 'fact-checking', picture: 'finding pictures', spanish: 'translating' };
const SPIN = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
const clean = s => String(s ?? '').replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
const cut = (s, n) => { s = clean(s); return n < 1 ? '' : s.length > n ? s.slice(0, n - 1) + '…' : s; };
const fit = (s, n) => cut(s, n).padEnd(Math.max(0, n));
const visible = s => s.replace(/\x1b\[[0-9;]*m/g, '').length;
const span = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}s`; };

let data = null, problem = '', frame = 0;
async function load() {
  try {
    data = await (await fetch(URL_ + '/status', { signal: AbortSignal.timeout(15000) })).json();
    problem = '';
  } catch { problem = 'Waiting for the panel server on ' + URL_; }
}

// Each stage only counts topics that finished the stages before it, so the layers nest.
function bar(stages, total, width) {
  const order = ['spanish', 'picture', 'check', 'write'];
  let used = 0, out = '';
  for (const k of order) {
    const n = stages[k] || 0;
    const end = !total || !n ? used : Math.min(width, Math.max(used, 1, Math.round(n / total * width)));
    if (end > used) { out += fg(STAGE[k][0], '█'.repeat(end - used)); used = end; }
  }
  return out + fg('track', '█'.repeat(width - used));
}

function box(title, lines, w) {
  const inner = w - 4, head = cut(title, inner - 2);
  return [
    fg('dim', '╭─ ') + bold(fg('ink', head)) + fg('dim', ' ' + '─'.repeat(Math.max(0, w - head.length - 5)) + '╮'),
    ...lines.map(l => fg('dim', '│ ') + l + ' '.repeat(Math.max(0, inner - visible(l))) + fg('dim', ' │')),
    fg('dim', '╰' + '─'.repeat(w - 2) + '╯')
  ];
}

function render(cols, rows) {
  const w = Math.max(38, Math.min(cols - 1, 130)), inner = w - 4, out = [];
  const logo = fg('sun', '■') + fg('coral', '●') + fg('green', '▲') + fg('blue', '◆');
  if (!data) return [`${logo} ${bold('Wonder Patch')}`, '', fg('dim', problem || 'Loading')];
  const sum = k => data.rows.reduce((n, r) => n + (k ? r.stages[k] : r.total), 0);
  const all = { write: sum('write'), check: sum('check'), picture: sum('picture'), spanish: sum('spanish') }, total = sum();
  const pct = total ? Math.round((all.write + all.check + all.picture + all.spanish) / (total * 4) * 100) : 0;
  const [tone, word] = data.paused ? ['sun', '‖ Paused'] : data.alive ? ['green', SPIN[frame % SPIN.length] + ' Running'] : ['red', '■ Stopped'];
  const left = `${logo} ${bold(fg('ink', 'Wonder Patch'))}`;
  out.push(left + ' '.repeat(Math.max(1, w - visible(left) - word.length)) + fg(tone, word), '');
  const label = ` ${pct}%`;
  out.push(bar(all, total, w - label.length) + bold(fg('ink', label)));
  const legend = Object.entries(STAGE).map(([k, [c, n]]) => fg(c, '■ ') + fg('ink', String(all[k])) + fg('dim', ' ' + n.toLowerCase()));
  let line = '';
  for (const part of legend) {
    if (line && visible(line) + visible(part) + 3 > w) { out.push(line); line = ''; }
    line += (line ? '   ' : '') + part;
  }
  out.push(line, '');

  const nameW = Math.min(26, Math.max(12, Math.floor(inner * .36))), countW = 7, active = new Set(data.running.map(r => r.batch.replace(/-\d+$/, '')));
  const subjects = data.rows.map(r => {
    const mark = active.has(r.id) ? fg('sun', '▸ ') : r.total && r.stages.spanish === r.total ? fg('green', '✓ ') : '  ';
    return mark + fg('ink', fit(r.name, nameW - 2)) + ' ' + bar(r.stages, r.total, inner - nameW - countW - 2) + ' ' + fg('dim', `${r.stages.check}/${r.total}`.padStart(countW));
  });
  out.push(...box('Subjects (fact-checked / total)', subjects.length ? subjects : [fg('dim', 'No topic plan yet')], w));

  const levels = data.levels;
  if (levels) out.push(...box(`Levels 2–3 · ${levels.error ? 'unavailable' : data.paused ? 'paused' : levels.alive ? 'running' : 'stopped'}`,
    levels.error ? [fg('coral', cut(levels.error, inner))] :
      levels.rows.map(r => fg('ink', cut(`${r.name}: ${r.stages.write} written · ${r.stages.check}/${r.total} checked`, inner))), w));
  const running = [...data.running, ...(levels?.running || []).map(r => ({ ...r, batch: `Levels: ${r.batch}` }))];
  const workers = running.flatMap(r => {
    const c = STAGE[r.stage]?.[0] || 'ink', time = span(Date.now() - r.since), n = inner - time.length - 3;
    return [
      fg(c, SPIN[(frame + r.batch.length) % SPIN.length]) + ' ' + bold(fg('ink', fit(r.batch, n))) + ' ' + fg('dim', time),
      '  ' + fg(c, VERB[r.stage] || r.stage) + fg('dim', cut(` with ${r.model}${r.attempt > 1 ? `, try ${r.attempt}` : ''}`, inner - 2 - (VERB[r.stage] || r.stage).length))
    ];
  });
  out.push(...box(`Workers (${running.length})`, workers.length ? workers : [fg('dim', 'Nobody is working right now')], w));

  const helpers = data.agents.filter(a => a.status === 'working').map(a => fg('blue', '◆ ') + fg('ink', cut(a.task, inner - 2)));
  if (helpers.length) out.push(...box('Subagents', helpers, w));

  const room = rows - out.length - 4;
  const log = [...data.log, ...(levels?.log || []).map(x => ({ ...x, text: `Levels: ${x.text}` }))].sort((a, b) => b.at - a.at);
  if (room > 0 && log.length) {
    out.push(...box('Activity', log.slice(0, Math.min(room, 10)).map(x => {
      const time = new Date(x.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const c = /needs|failed|timed out|attention/i.test(x.text) ? 'coral' : /finished|complete|live/i.test(x.text) ? 'green' : 'ink';
      return fg('dim', time + ' ') + fg(c, cut(x.text, inner - time.length - 1));
    }), w));
  }
  const keys = problem || `p ${data.paused ? 'resume' : 'pause'}   o open web panel   q close`;
  const body = out.slice(0, Math.max(1, rows - 1));
  return [...body, fg(problem ? 'red' : 'dim', cut(keys, w))];
}

const paint = () => {
  const lines = render(process.stdout.columns || 80, process.stdout.rows || 45);
  process.stdout.write('\x1b[H' + lines.map(l => l + '\x1b[0m\x1b[K').join('\n') + '\x1b[J');
};

await load();
if (ONCE) {
  console.log(render(Number(process.env.COLS) || 80, Number(process.env.ROWS) || 45).join('\n'));
} else {
  const leave = () => { process.stdout.write('\x1b[?25h\x1b[?1049l'); process.exit(0); };
  process.stdout.write('\x1b[?1049h\x1b[?25l');
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on('data', async key => {
      const k = key.toString().toLowerCase();
      if (k === 'q' || k === '\x03') leave();
      if (k === 'o') exec(`start "" "${URL_}"`);
      if (k === 'p') {
        const file = at('pipeline', 'PAUSE');
        if (fs.existsSync(file)) fs.rmSync(file); else fs.writeFileSync(file, 'Paused from the dashboard\n');
        if (data) data.paused = fs.existsSync(file);
        paint();
      }
    });
  }
  process.on('SIGINT', leave);
  process.on('SIGTERM', leave);
  process.stdout.on('resize', paint);
  setInterval(load, 5000);
  setInterval(() => { frame++; paint(); }, 250);
  paint();
}
