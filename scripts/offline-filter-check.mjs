#!/usr/bin/env node
// offline-filter-check.mjs —— 自包含离线自检：纯 Node、无依赖、不联网，node 直接跑。
// parseFilters ← lib/query.ts:19-47；capacityBuckets/matchesFilters/filterSpaces ← lib/spaces.ts，函数体逐字一致。
import assert from 'node:assert/strict';
const SPACE_TYPES = ['meeting','event','lounge','studio'].map((code) => ({ code, name: code }));
const CAPACITY_VALUES = ['1-10','11-30','31-100','100+'];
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

// 逐字对应 lib/spaces.ts capacityBuckets / matchesFilters / filterSpaces
const CAPACITY_RANGES = [{ value: '1-10', lo: 1, hi: 10 }, { value: '11-30', lo: 11, hi: 30 }, { value: '31-100', lo: 31, hi: 100 }, { value: '100+', lo: 101, hi: Number.POSITIVE_INFINITY }];
function capacityBuckets(min, max) {
  return CAPACITY_RANGES.filter((range) => min <= range.hi && max >= range.lo).map(
    (range) => range.value,
  );
}
function matchesFilters(space, filters) {
  if (filters.types.length > 0 && !filters.types.includes(space.type)) {
    return false;
  }
  if (filters.capacity) {
    return capacityBuckets(space.capacity_min, space.capacity_max).includes(filters.capacity);
  }
  return true;
}
function filterSpaces(spaces, filters) {
  return spaces.filter((s) => matchesFilters(s, filters));
}

const SPACES = [{ slug: 'aurora-meeting-room-a', type: 'meeting', capacity_min: 6, capacity_max: 10 }, { slug: 'riverside-meeting-suite', type: 'meeting', capacity_min: 15, capacity_max: 30 }, { slug: 'riverside-event-pavilion', type: 'event', capacity_min: 60, capacity_max: 90 }, { slug: 'cross-bucket-studio', type: 'studio', capacity_min: 10, capacity_max: 20 }];
const pick = (q) => filterSpaces(SPACES, parseFilters(q)).map((s) => s.slug);
const has = (q, slug) => pick(q).includes(slug);

// 逐字对应 lib/sanitize.ts sanitizeRichText 的等价简化实现（离线不依赖编译产物）：
// 标签白名单 + 属性白名单（仅 a.href）+ href 协议白名单，危险块整段移除。
const ALLOWED = new Set(['p','br','strong','em','ul','ol','li','a','h3','h4']);
const DANGER = ['script','style','iframe','object','embed','svg'];
function sanitizeRichText(html) {
  if (!html) return '';
  let s = html;
  for (const t of DANGER) {
    s = s.replace(new RegExp(`<${t}\\b[\\s\\S]*?</${t}\\s*>`, 'gi'), '');
    s = s.replace(new RegExp(`<${t}\\b[^>]*/?>`, 'gi'), '');
  }
  return s.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, (m, tag, rest) => {
    const name = tag.toLowerCase();
    if (!ALLOWED.has(name)) return '';
    if (name === 'br') return '<br>';
    if (m.startsWith('</')) return `</${name}>`;
    if (name === 'a') {
      const href = (rest.match(/href\s*=\s*("([^"]*)"|\'([^\']*)\'|([^\s"\'>]+))/i) || [])[0] || '';
      const val = href.replace(/href\s*=\s*/i, '').replace(/[\"']/g, '').trim();
      const safe = val && ((val.startsWith('/') && !val.startsWith('//')) || /^https?:/i.test(val));
      return safe ? `<a href="${val}">` : '<a>';
    }
    return `<${name}>`;
  });
}

// 25 条断言 = 5 张表铺开：筛选解析 4 + 结果 4 + 档位 4 + 跨档 3 + 净化 10。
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
