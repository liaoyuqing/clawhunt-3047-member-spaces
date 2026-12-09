import type { CapacityFilter, Filters } from './types';
import { SPACE_TYPES } from './spaces';

export const CAPACITY_OPTIONS: { value: CapacityFilter; label: string }[] = [
  { value: '1-10', label: '1–10' },
  { value: '11-30', label: '11–30' },
  { value: '31-100', label: '31–100' },
  { value: '100+', label: '100 以上' },
];

export const CAPACITY_VALUES: CapacityFilter[] = CAPACITY_OPTIONS.map((o) => o.value);

export const EMPTY_FILTERS: Filters = { types: [], capacity: undefined };

function asSearchParams(input: URLSearchParams | string): URLSearchParams {
  return input instanceof URLSearchParams ? input : new URLSearchParams(input);
}

export function parseFilters(input: URLSearchParams | string): Filters {
  const params = asSearchParams(input);
  const filters: Filters = { types: [], capacity: undefined };

  const knownTypes = new Set(SPACE_TYPES.map((t) => t.code));
  const rawTypes = params.get('types');
  if (rawTypes) {
    for (const code of rawTypes.split(',')) {
      const trimmed = code.trim();
      if (!trimmed) continue;
      if (!knownTypes.has(trimmed)) {
        console.warn('[spaces] 忽略未知的空间类型：', trimmed);
        continue;
      }
      if (!filters.types.includes(trimmed)) {
        filters.types.push(trimmed);
      }
    }
  }

  const rawCapacity = params.get('capacity');
  if (rawCapacity && (CAPACITY_VALUES as string[]).includes(rawCapacity)) {
    filters.capacity = rawCapacity as CapacityFilter;
  } else if (rawCapacity) {
    console.warn('[spaces] 忽略非法的 capacity 筛选值：', rawCapacity);
  }

  return filters;
}

export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.types.length > 0) {
    params.set('types', filters.types.join(','));
  }
  if (filters.capacity) {
    params.set('capacity', filters.capacity);
  }
  return params;
}

export function filtersEqual(a: Filters, b: Filters): boolean {
  const aKey = JSON.stringify(a);
  return aKey === JSON.stringify(b);
}

export function filtersKey(filters: Filters): string {
  return JSON.stringify(filters);
}

export function capacityLabel(min: number, max: number): string {
  if (min === max) return `${min} 人`;
  return `${min}–${max} 人`;
}
