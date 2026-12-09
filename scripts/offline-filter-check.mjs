#!/usr/bin/env node
// offline-filter-check.mjs —— 自包含离线自检：纯 Node、无依赖、不联网，node scripts/offline-filter-check.mjs 直接跑。
// parseFilters ← lib/query.ts:19-47；capacityBucket/matchesFilters/filterSpaces ← lib/spaces.ts:198-218，函数体逐字一致。
import assert from 'node:assert/strict';
const SPACE_TYPES = ['meeting', 'event', 'lounge', 'studio'].map((code) => ({ code, name: code }));
const CAPACITY_OPTIONS = ['1-10', '11-30', '31-100', '100+'].map((value) => ({ value, label: value }));
const CAPACITY_VALUES = CAPACITY_OPTIONS.map((o) => o.value);
const asSearchParams = (i) => (i instanceof URLSearchParams ? i : new URLSearchParams(i));
// 逐字对应 lib/query.ts:19-47 parseFilters
function parseFilters(input) {
  const params = asSearchParams(input);
  const filters = { types: [], capacity: undefined };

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
  if (rawCapacity && CAPACITY_VALUES.includes(rawCapacity)) {
    filters.capacity = rawCapacity;
  } else if (rawCapacity) {
    console.warn('[spaces] 忽略非法的 capacity 筛选值：', rawCapacity);
  }

  return filters;
}
// 逐字对应 lib/spaces.ts:198-218 capacityBucket / matchesFilters / filterSpaces
function capacityBucket(min, max) {
  if (max <= 10) return '1-10';
  if (min >= 11 && max <= 30) return '11-30';
  if (min >= 31 && max <= 100) return '31-100';
  if (min >= 101) return '100+';
  return undefined;
}
function matchesFilters(space, filters) {
  if (filters.types.length > 0 && !filters.types.includes(space.type)) {
    return false;
  }
  if (filters.capacity) {
    return capacityBucket(space.capacity_min, space.capacity_max) === filters.capacity;
  }
  return true;
}
function filterSpaces(spaces, filters) {
  return spaces.filter((s) => matchesFilters(s, filters));
}
const SPACES = [
  { slug: 'aurora-meeting-room-a', name: '极光会议室 A', type: 'meeting', capacity_min: 6, capacity_max: 10 },
  { slug: 'riverside-meeting-suite', name: '江畔会议套间', type: 'meeting', capacity_min: 15, capacity_max: 30 },
  { slug: 'riverside-event-pavilion', name: '江畔活动亭', type: 'event', capacity_min: 60, capacity_max: 90 },
];
const checks = [
  ['URL types=meeting,event', () => { const f = parseFilters(new URLSearchParams('types=meeting,event')); assert.deepEqual(f.types, ['meeting', 'event']); assert.equal(f.capacity, undefined); }],
  ['URL capacity=11-30', () => { const f = parseFilters('capacity=11-30'); assert.equal(f.capacity, '11-30'); assert.deepEqual(f.types, []); }],
  ['非法 capacity 9999 回退', () => { assert.equal(parseFilters('capacity=9999').capacity, undefined); }],
  ['未知 type 忽略', () => { assert.deepEqual(parseFilters('types=meeting,unknown').types, ['meeting']); }],
  ['类型筛选 meeting=2', () => { assert.equal(filterSpaces(SPACES, parseFilters('types=meeting')).length, 2); }],
  ['容量筛选 1-10=1', () => { assert.equal(filterSpaces(SPACES, parseFilters('capacity=1-10')).length, 1); }],
  ['组合 meeting+11-30=1', () => { assert.equal(filterSpaces(SPACES, parseFilters('types=meeting&capacity=11-30')).length, 1); }],
  ['无筛选=全部', () => { assert.equal(filterSpaces(SPACES, parseFilters('')).length, SPACES.length); }],
];
let failed = 0;
for (const [name, run] of checks) {
  try { run(); console.log('PASS  ' + name); }
  catch (e) { failed += 1; console.error('FAIL  ' + name + ' -> ' + e.message); }
}
console.log('断言汇总：' + (checks.length - failed) + '/' + checks.length + ' 通过');
process.exit(failed > 0 ? 1 : 0);