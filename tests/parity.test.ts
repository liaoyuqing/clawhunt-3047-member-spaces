import { describe, expect, it, vi } from 'vitest';
import { parseFilters as realParseFilters } from '@/lib/query';
import {
  SPACES as REAL_SPACES,
  capacityBuckets as realCapacityBuckets,
  filterSpaces as realFilterSpaces,
} from '@/lib/spaces';
import { sanitizeRichText as realSanitize } from '@/lib/sanitize';
import {
  SPACES as offlineSpaces,
  parseFilters as offlineParseFilters,
  capacityBuckets as offlineCapacityBuckets,
  filterSpaces as offlineFilterSpaces,
  sanitizeRichText as offlineSanitize,
} from '../scripts/offline-core.mjs';

// offline-core.mjs 是离线自检脚本真正调用的实现；本文件强制它与 lib/* 逐例同源，
// 保证「离线自检证明的就是交付的代码」，而不是没人验证的抄写。
vi.spyOn(console, 'warn').mockImplementation(() => {});

const TYPE_QUERIES = [
  '',
  'types=meeting', 'types=event', 'types=lounge', 'types=studio',
  'types=meeting,event', 'types=meeting,lounge', 'types=meeting,studio',
  'types=event,lounge', 'types=event,studio', 'types=lounge,studio',
  'types=meeting,event,lounge', 'types=meeting,event,studio',
  'types=meeting,lounge,studio', 'types=event,lounge,studio',
  'types=meeting,event,lounge,studio',
  'types=', 'types=,', 'types= meeting , event ', 'types=meeting,meeting',
  'types=unknown', 'types=meeting,unknown,event',
];

const CAPACITY_QUERIES = [
  'capacity=1-10', 'capacity=11-30', 'capacity=31-100', 'capacity=100+',
  'capacity=9999', 'capacity=', 'capacity=1-10&capacity=11-30',
];

const BUCKET_PAIRS = [
  [1, 10], [10, 20], [11, 30], [15, 30], [2, 6], [6, 10],
  [31, 100], [35, 50], [120, 200], [150, 300], [101, 500], [0, 1],
];

const SANITIZE_CORPUS = [
  '<p>hello</p>',
  '<div>hello</div>',
  '<p>a<b>bold</b>c</p>',
  '<div><p>inner</p></div>',
  '<style>a<style>b</style>c</style>',
  '<script>a<script>b</script>c</script>',
  'a<script></script>b',
  '<p>hi</p><script>x</script>',
  '<ul><li>one</li><li>two</li></ul>',
  '<li>item</li>',
  '<p onclick="x">t</p>',
  '<img src=x onerror=alert(1)>',
  '<img src=x=y onerror=alert(1)>',
  '<script>alert(1)</script>',
  '<script><script></script>',
  '<p><script>x</script></p>',
  '<SCRIPT>alert(1)</SCRIPT>',
  '<a href="javascript:alert(1)">x</a>',
  '<a href="https://example.com">ok</a>',
  '<a href="/spaces">in</a>',
  '<a href="data:text/html,x">d</a>',
  '<p style="color:red">t</p>',
  '<p class="a=b">t</p>',
  '&amp;',
  '&lt;script&gt;',
  'a & b',
  '<p>5 &lt; 6</p>',
  '<p><strong>x',
  '</strong>',
  '<b><i>x</i></b>',
  '<div><p>inner</p></div>',
  'a & b < c > d',
];

describe('parity：offline-core.mjs 与 lib/* 逐例同源', () => {
  it.each(TYPE_QUERIES)('parseFilters 类型组合 %s', (query) => {
    expect(offlineParseFilters(query)).toEqual(realParseFilters(query));
  });

  it.each(CAPACITY_QUERIES)('parseFilters 容量取值 %s', (query) => {
    expect(offlineParseFilters(query)).toEqual(realParseFilters(query));
  });

  it.each(BUCKET_PAIRS)('capacityBuckets(%i, %i)', (lo, hi) => {
    expect(offlineCapacityBuckets(lo, hi)).toEqual(realCapacityBuckets(lo, hi));
  });

  it('offline SPACES 与 lib/spaces.ts 是同一份 10 条数据集', () => {
    expect(offlineSpaces.map((s: { slug: string; type: string; capacity_min: number; capacity_max: number }) => [s.slug, s.type, s.capacity_min, s.capacity_max]))
      .toEqual(REAL_SPACES.map((s) => [s.slug, s.type, s.capacity_min, s.capacity_max]));
  });

  it.each(REAL_SPACES.map((s) => [s.slug, s.capacity_min, s.capacity_max] as const))(  
    'capacityBuckets 逐条空间 %s',
    (_slug, lo, hi) => {
      expect(offlineCapacityBuckets(lo, hi)).toEqual(realCapacityBuckets(lo, hi));
    },
  );

  const FILTER_SETS = [
    { types: [] as string[], capacity: undefined as string | undefined },
    ...['meeting', 'event', 'lounge', 'studio'].map((t) => ({ types: [t], capacity: undefined })),
    ...['1-10', '11-30', '31-100', '100+'].map((c) => ({ types: [] as string[], capacity: c })),
  ];

  for (const filters of FILTER_SETS) {
    const label = `types=${filters.types.join(',') || '-'} capacity=${filters.capacity ?? '-'}`;
    it(`filterSpaces ${label}`, () => {
      const real = realFilterSpaces(REAL_SPACES, filters as never).map((s) => s.slug);
      const offline = offlineFilterSpaces(REAL_SPACES, filters as never).map(
        (s: { slug: string }) => s.slug,
      );
      expect(offline).toEqual(real);
    });

    it(`matchesFilters 逐条空间 ${label}`, () => {
      for (const space of REAL_SPACES) {
        const real = realFilterSpaces([space], filters as never).length === 1;
        const offline = offlineFilterSpaces([space], filters as never).length === 1;
        expect(offline).toBe(real);
      }
    });
  }

  it.each(SANITIZE_CORPUS)('sanitizeRichText 同源 %s', (html) => {
    expect(offlineSanitize(html)).toBe(realSanitize(html));
  });

  it('净化输出不含可执行脚本（构造式保证）', () => {
    for (const html of SANITIZE_CORPUS) {
      const out = offlineSanitize(html);
      expect(out.toLowerCase()).not.toContain('<script');
      expect(out.toLowerCase()).not.toContain('onerror');
      expect(out.toLowerCase()).not.toContain('onclick');
    }
  });
});
