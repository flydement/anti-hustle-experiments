import '../styles/main.css';
import { CURATED_EXPERIMENTS } from '../data/experiments';
import { computeStats } from '../domain/stats';
import { stampWall } from '../ui/components';
import { boot } from '../ui/boot';

const loaded = boot();
const state = loaded.state;
const stats = computeStats(state);
document.getElementById('stamp-wall')!.innerHTML = stampWall(CURATED_EXPERIMENTS, state);
document.getElementById('stamp-copy')!.textContent = `已盖下 ${stats.curatedDoneCount} / 30 枚策展印章。`;
const customs = state.customExperiments;
document.getElementById('custom-copy')!.textContent = customs.length ? `${customs.filter((exp) => state.logs[exp.id]).length} / ${customs.length} 件已盖章` : '还没有自创实验。';
const customWall = document.getElementById('custom-wall')!;
const customEmpty = document.getElementById('custom-empty')!;
if (customs.length) customWall.innerHTML = stampWall(customs, state);
customWall.hidden = customs.length === 0;
customEmpty.hidden = customs.length !== 0;
