import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DETAILS,
  SPACES,
  SPACE_TYPES,
  capacityBucket,
  filterSpaces,
  getSpaceDetail,
  getSpaceSummary,
  matchesFilters,
  topFacilities,
} from '@/lib/spaces';
import type { Filters } from '@/lib/types';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('capacityBucket', () => {
  it('按最大值归入对应档位', () => {
    expect(capacityBucket(4, 8)).toBe('1-10');
    expect(capacityBucket(6, 10)).toBe('1-10');
    expect(capacityBucket(15, 30)).toBe('11-30');
    expect(capacityBucket(35, 50)).toBe('31-100');
    expect(capacityBucket(120, 200)).toBe('100+');
  });
});

describe('filterSpaces / matchesFilters', () => {
  it('类型筛选保留该类型空间', () => {
    const items = filterSpaces(SPACES, { types: ['meeting'] });
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((s) => s.type === 'meeting')).toBe(true);
  });

  it('容量档位筛选只保留该档位', () => {
    const items = filterSpaces(SPACES, { types: [], capacity: '1-10' });
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((s) => capacityBucket(s.capacity_min, s.capacity_max) === '1-10')).toBe(true);
  });

  it('类型与容量可组合', () => {
    const filters: Filters = { types: ['event'], capacity: '31-100' };
    const items = filterSpaces(SPACES, filters);
    expect(items.every((s) => matchesFilters(s, filters))).toBe(true);
  });

  it('空状态判定：无匹配时结果为空', () => {
    const filters: Filters = { types: ['meeting'], capacity: '100+' };
    expect(filterSpaces(SPACES, filters).length).toBe(0);
    expect(filterSpaces(SPACES, { types: [], capacity: undefined }).length).toBe(SPACES.length);
  });
});

describe('topFacilities（卡片设施图标取最近 3 个）', () => {
  const five = SPACES.find((s) => s.slug === 'aurora-summit-hall')!;
  const two = SPACES.find((s) => s.slug === 'meridian-meeting-pod')!;

  it('超过 3 个设施时只取前 3 个并记录超出数', () => {
    expect(five.facilities).toHaveLength(5);
    const { shown, extra } = topFacilities(five.facilities);
    expect(shown).toHaveLength(3);
    expect(extra).toBe(2);
    expect(shown.map((f) => f.code)).toEqual([...five.facilities.slice(0, 3).map((f) => f.code)]);
  });

  it('不超过 3 个设施时全部展示且超出数为 0', () => {
    const { shown, extra } = topFacilities(two.facilities);
    expect(shown).toHaveLength(two.facilities.length);
    expect(extra).toBe(0);
  });
});

describe('详情数据与静态生成参数', () => {
  it('每个空间摘要都有对应详情', () => {
    expect(DETAILS).toHaveLength(SPACES.length);
    for (const summary of SPACES) {
      const detail = getSpaceDetail(summary.slug);
      expect(detail).toBeDefined();
      expect(detail!.slug).toBe(summary.slug);
      expect(detail!.gallery.length).toBeGreaterThan(0);
      expect(detail!.facilities_groups.length).toBeGreaterThan(0);
    }
  });

  it('未知 slug 返回 undefined，供 notFound 使用', () => {
    expect(getSpaceDetail('no-such-space')).toBeUndefined();
    expect(getSpaceSummary('no-such-space')).toBeUndefined();
  });

  it('类型表非空且 code 唯一', () => {
    expect(SPACE_TYPES.length).toBeGreaterThan(0);
    expect(new Set(SPACE_TYPES.map((t) => t.code)).size).toBe(SPACE_TYPES.length);
  });
});

describe('mock 接口查询串', () => {
  it('按筛选构造查询串请求列表接口', async () => {
    const payload = { items: [], total: 0 };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => payload });
    vi.stubGlobal('fetch', fetchMock);
    const { fetchSpaces } = await import('@/lib/spaces');
    const res = await fetchSpaces({ types: ['meeting', 'event'], capacity: '11-30' });
    expect(res.total).toBe(0);
    const url = decodeURIComponent(String(fetchMock.mock.calls[0][0]));
    expect(url).toContain('/api/site/spaces?types=meeting,event&capacity=11-30');
  });

  it('空筛选请求不带查询串', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [], total: 0 }) });
    vi.stubGlobal('fetch', fetchMock);
    const { fetchSpaces } = await import('@/lib/spaces');
    await fetchSpaces({ types: [], capacity: undefined });
    expect(String(fetchMock.mock.calls[0][0])).toBe('/api/site/spaces');
  });
});
