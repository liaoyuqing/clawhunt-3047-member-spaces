import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DETAILS,
  SPACES,
  SPACE_TYPES,
  capacityBuckets,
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

describe('capacityBuckets（区间相交语义）', () => {
  it('单档空间归入对应档位', () => {
    expect(capacityBuckets(2, 6)).toEqual(['1-10']);
    expect(capacityBuckets(6, 10)).toEqual(['1-10']);
    expect(capacityBuckets(15, 30)).toEqual(['11-30']);
    expect(capacityBuckets(35, 50)).toEqual(['31-100']);
    expect(capacityBuckets(120, 200)).toEqual(['100+']);
  });

  it('跨档空间同时命中相邻两档', () => {
    expect(capacityBuckets(10, 20)).toEqual(['1-10', '11-30']);
  });

  it('跨档空间在 1-10 与 11-30 两种筛选下都能命中', () => {
    const cross = {
      slug: 'cross-bucket-studio',
      name: '跨档测试空间',
      type: 'studio',
      type_name: '创作',
      cover_url: 'cross-bucket-studio',
      capacity_min: 10,
      capacity_max: 20,
      facilities: [],
    };
    expect(matchesFilters(cross, { types: [], capacity: '1-10' })).toBe(true);
    expect(matchesFilters(cross, { types: [], capacity: '11-30' })).toBe(true);
    expect(matchesFilters(cross, { types: [], capacity: '31-100' })).toBe(false);
    expect(matchesFilters(cross, { types: [], capacity: '100+' })).toBe(false);
  });
});

describe('filterSpaces / matchesFilters', () => {
  it('容量正好 100 的空间同时归入 31-100 与 100+ 两档', () => {
  // 100+ 是闭区间下界，容量上限正好 100 的空间不落在两档之间的缝隙里。
  expect(capacityBuckets(100, 100)).toEqual(['31-100', '100+']);
});

it('类型筛选保留该类型空间', () => {
    const items = filterSpaces(SPACES, { types: ['meeting'] });
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((s) => s.type === 'meeting')).toBe(true);
  });

  it('容量档位筛选只保留该档位', () => {
    const items = filterSpaces(SPACES, { types: [], capacity: '1-10' });
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((s) => capacityBuckets(s.capacity_min, s.capacity_max).includes('1-10'))).toBe(true);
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
