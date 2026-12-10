#!/usr/bin/env node
// offline-filter-check.mjs —— 自包含离线自检：纯 Node、无依赖、不联网。
// 全部实现从 scripts/offline-core.mjs 导入（与 lib/* 同源，由 tests/parity.test.ts 逐例比对）。
import assert from 'node:assert/strict';
import {
  SPACES,
  parseFilters,
  capacityBuckets,
  filterSpaces,
  sanitizeRichText,
} from './offline-core.mjs';

// 与 lib/spaces.ts 同一份 10 条数据（由 offline-core.mjs 导出），离线断言跑真实数据集。
const pick = (q) => filterSpaces(SPACES, parseFilters(q)).map((s) => s.slug);
const has = (q, slug) => pick(q).includes(slug);

// 39 条断言 = 5 张表铺开：筛选解析 4 + 结果 4 + 档位 4 + 边界 3 + 净化 24。
const FILTERS = [
  ['types=meeting,event', ['meeting', 'event'], undefined],
  ['capacity=11-30', [], '11-30'],
  ['capacity=9999', [], undefined],
  ['types=meeting,unknown', ['meeting'], undefined],
];
const PICKS = [
  ['types=meeting', ['aurora-meeting-room-a', 'riverside-meeting-suite', 'meridian-meeting-pod']],
  ['capacity=1-10', ['aurora-meeting-room-a', 'aurora-lounge-corner', 'aurora-studio-loft', 'meridian-meeting-pod']],
  ['types=meeting&capacity=11-30', ['riverside-meeting-suite']],
  ['', SPACES.map((s) => s.slug)],
];
const BUCKETS = [
  [10, 20, ['1-10', '11-30']],
  [120, 200, ['100+']],
  [2, 6, ['1-10']],
  [35, 50, ['31-100']],
];
const EDGE = [
  ['capacity=11-30', ['riverside-meeting-suite', 'riverside-creative-studio']],
  ['capacity=31-100', ['riverside-event-pavilion', 'riverside-lounge-bar']],
  // 100+ 必须写成 %2B：裸露的 + 会被 URLSearchParams 解成空格，档位值不合法就会被丢弃
  ['capacity=100%2B', ['aurora-summit-hall', 'meridian-grand-ballroom']],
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
  ['a<script>x</style>b</script>c', 'abc'],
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
  ...EDGE.map(([q, slugs]) => [`边界 ${q}`, () => assert.deepEqual(pick(q), slugs)]),
  ...SANITIZE.map(([input, out]) => [`净化 ${input}`, () => assert.equal(sanitizeRichText(input), out)]),
];

let failed = 0;
for (const [name, run] of checks) {
  try { run(); console.log('PASS  ' + name); }
  catch (e) { failed += 1; console.error('FAIL  ' + name + ' -> ' + e.message); }
}
const groups = [['解析', FILTERS.length], ['结果', PICKS.length], ['档位', BUCKETS.length], ['边界', EDGE.length], ['净化', SANITIZE.length]];
console.log('分组计数：' + groups.map(([name, n]) => name + ' ' + n).join(' / ') + ' —— 合计 ' + groups.reduce((sum, [, n]) => sum + n, 0));
console.log('断言汇总：' + (checks.length - failed) + '/' + checks.length + ' 通过');
process.exit(failed > 0 ? 1 : 0);
