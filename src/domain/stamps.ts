import { CATEGORIES, MONTHS } from '../data/experiments';
import type { CategoryId, Experiment } from '../types';

export function experimentsInMonth(list: Experiment[], month: number): Experiment[] {
  return list.filter((exp) => exp.month === month);
}

export function groupByCategory(list: Experiment[]): Array<{ id: CategoryId; items: Experiment[] }> {
  return Object.values(CATEGORIES)
    .map((category) => ({ id: category.id, items: list.filter((exp) => exp.category === category.id) }))
    .filter((group) => group.items.length > 0);
}

export function groupByMonth(list: Experiment[]): Array<{ id: number; items: Experiment[] }> {
  return MONTHS
    .map((month) => ({ id: month.id, items: list.filter((exp) => exp.month === month.id) }))
    .filter((group) => group.items.length > 0);
}
