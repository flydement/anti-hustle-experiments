import '../styles/main.css';
import { CATEGORIES, CURATED_EXPERIMENTS } from '../data/experiments';
import { drawExperiment } from '../domain/experiments';
import { computeStats } from '../domain/stats';
import { loadState } from '../state/store';
import { experimentCard, progressRing, stampWall } from '../ui/components';
import { renderShell, toast } from '../ui/shell';

renderShell();
const loaded = loadState();
const state = loaded.state;
if (loaded.warning) toast(loaded.warning, 'error');

const params = new URLSearchParams(location.search);
if (params.get('draw') === '1') {
  const result = drawExperiment(state);
  if (result) location.replace(`${import.meta.env.BASE_URL}experiment.html?id=${result.exp.id}${result.replay ? '&replay=1' : ''}`);
  else toast('实验室还没有实验，请先自创一个。', 'info');
}

const stats = computeStats(state);
const percent = Math.round((stats.curatedDoneCount / CURATED_EXPERIMENTS.length) * 100);
document.getElementById('progress-ring')!.innerHTML = progressRing(percent);
document.getElementById('stamp-wall')!.innerHTML = stampWall(state);
document.getElementById('hero-status')!.textContent = stats.totalDone
  ? `已收藏 ${stats.totalDone} 枚快乐印章，平均快乐指数 ${stats.avgHappiness.toFixed(1)}/10。`
  : '实验室已备好 30 枚空白印章格，今天的第一件无用小事正在等你。';
document.getElementById('progress-copy')!.textContent = stats.curatedDoneCount < 30
  ? `已完成 ${stats.curatedDoneCount} / 30 个策展实验，还剩 ${30 - stats.curatedDoneCount} 个温柔的小惊喜。`
  : '30 天策展实验已全部集齐，随时可以重温或提交新实验。';

document.getElementById('theme-links')!.innerHTML = Object.values(CATEGORIES).map((category) =>
  `<a class="theme-pill" style="--accent:${category.color};--soft:${category.softBg}" href="experiments.html?category=${category.id}"><b aria-hidden="true">${category.glyph}</b>${category.name}<span aria-hidden="true">↗</span></a>`
).join('');

const pending = CURATED_EXPERIMENTS.filter((exp) => !state.logs[exp.id]);
const featured = (pending.length ? pending : CURATED_EXPERIMENTS).slice(0, 3);
document.getElementById('featured-grid')!.innerHTML = featured.map((exp) => experimentCard(exp, state)).join('');
