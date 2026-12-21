import { MAX_SCORE, TIERS, tierFor } from '../../shared/score';
import type { Play } from './store';

export function shareText(p: Play, site: string) {
  const dots = p.picks.map((x) => TIERS[tierFor(x.points)].emoji).join('');
  const head = p.number > 0 ? `Silly Point No. ${p.number}` : 'Silly Point practice';
  return `${head} · ${p.total.toLocaleString('en-US')}/${MAX_SCORE.toLocaleString('en-US')}\n${dots}\n${site.replace(/^https?:\/\//, '')}`;
}

export function verdict(total: number) {
  if (total >= 950) return 'A flawless innings.';
  if (total >= 850) return 'Top-order class.';
  if (total >= 700) return 'A very tidy knock.';
  if (total >= 550) return 'Plenty of runs on the board.';
  if (total >= 400) return 'Batted through some tricky spells.';
  if (total >= 250) return 'A few edges, a few boundaries.';
  return 'A tough day on a turning pitch.';
}
