#!/usr/bin/env node
// offline-filter-check.mjs —— 自包含离线自检：纯 Node、无依赖、不联网。
// 全部实现从 scripts/offline-core.mjs 导入（与 lib/* 同源，由 tests/parity.test.ts 逐例比对）。
import assert from 'node:assert/strict';
import {
  parseFilters,
  capacityBuckets,
  filterSpaces,
  sanitizeRichText,
} from './offline-core.mjs';

const SPACES = [{ slug: 'aurora-meeting-room-a', type: 'meeting', capacity_min: 6, capacity_max: 10 }, { slug: 'riverside-meeting-suite', type: 'meeting', capacity_min: 15, capacity_max: 30 }, { slug: 'riverside-event-pavilion', type: 'event', capacity_min: 60, capacity_max: 90 }, { slug: 'cross-bucket-studio', type: 'studio', capacity_min: 10, capacity_max: 20 }];
const pick = (q) => filterSpaces(SPACES, parseFilters(q)).map((s) => s.slug);
const has = (q, slug) => pick(q).includes(slug);

// 39 条断言 = 5 张表铺开：筛选解析 4 + 结果 4 + 档位 4 + 跨档 3 + 净化 23。
const FILTERS = [
  ['types=meeting,event', ['meeting', 'event'], undefined],
  ['capacity=11-30', [], '11-30'],
  ['capacity=9999', [], undefined],
  ['types=meeting,unknown', ['meeting'], undefined],
];
const PICKS = [
  ['types=meeting', ['aurora-meeting-room-a', 'riverside-meeting-suite']],
  ['capacity=1-10', ['aurora-meeting-room-a', 'cross-bucket-studio']],
  ['types=meeting&capacity=11-30', ['riverside-meeting-suite']],
  ['', ['aurora-meeting-room-a', 'riverside-meeting-suite', 'riverside-event-pavilion', 'cross-bucket-studio']],
];
const BUCKETS = [
  [10, 20, ['1-10', '11-30']],
  [120, 200, ['100+']],
  [2, 6, ['1-10']],
  [35, 50, ['31-100']],
];
const CROSS = [
  ['capacity=1-10', true],
  ['capacity=11-30', true],
  ['capacity=31-100', false],
];
const SANITIZE = [
  ['<p>ok</p><script>alert(1)</script>', '<p>ok</p>'],
  ['<img src=x onerror=alert(1)>', ''],
  ['<a href="javascript:alert(1)">x</a>', '<a>x</a>'],
  ['<p style="color:red">t</p>', '<p>t</p>'],
  ['<a href="https://example.com">ok</a>', '<a href="https://example.com">ok</a>'],
  ['<a href="/spaces">in</a>', '<a href="/spaces">in</a>'],
  ['<div><img src=x onerror=alert(1)></div>', ''],
  ['<p>hello</p>', '<p>hello</p>'],
  ['<p>a<b>bold</b>c</p>', '<p>aboldc</p>'],
  ['<img src=x=y onerror=alert(1)>', ''],
  ['<script><script></script>', ''],
  ['<p><script>x</script></p>', '<p></p>'],
  ['<SCRIPT>alert(1)</SCRIPT>', ''],
  ['&amp;', '&amp;'],
  ['&lt;script&gt;', '&lt;script&gt;'],
  ['a & b', 'a &amp; b'],
  ['<p>5 &lt; 6</p>', '<p>5 &lt; 6</p>'],
  ['<p><strong>x', '<p><strong>x</strong></p>'],
  ['</strong>', ''],
  ['<b><i>x</i></b>', 'x'],
  ['<div><p>inner</p></div>', '<p>inner</p>'],
  ['<style>a<style>b</style>c</style>', ''],
  ['<script>a<script>b</script>c</script>', ''],
  ['a<script></script>b', 'ab'],
];
const checks = [
  ...FILTERS.map(([q, types, cap]) => [`解析 ${q}`, () => { const f = parseFilters(q); assert.deepEqual(f.types, types); assert.equal(f.capacity, cap); }]),
  ...PICKS.map(([q, slugs]) => [`结果 ${q || '无筛选'}`, () => assert.deepEqual(pick(q), slugs)]),
  ...BUCKETS.map(([lo, hi, out]) => [`档位 ${lo}-${hi}`, () => assert.deepEqual(capacityBuckets(lo, hi), out)]),
  ...CROSS.map(([q, ok]) => [`跨档 ${q}`, () => assert.equal(has(q, 'cross-bucket-studio'), ok)]),
  ...SANITIZE.map(([input, out]) => [`净化 ${input}`, () => assert.equal(sanitizeRichText(input), out)]),
];

let failed = 0;
for (const [name, run] of checks) {
  try { run(); console.log('PASS  ' + name); }
  catch (e) { failed += 1; console.error('FAIL  ' + name + ' -> ' + e.message); }
}
console.log('断言汇总：' + (checks.length - failed) + '/' + checks.length + ' 通过');
process.exit(failed > 0 ? 1 : 0);
