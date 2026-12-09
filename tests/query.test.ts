import { describe, expect, it, vi } from 'vitest';
import {
  CAPACITY_OPTIONS,
  CAPACITY_VALUES,
  EMPTY_FILTERS,
  capacityLabel,
  filtersEqual,
  filtersKey,
  parseFilters,
  toSearchParams,
} from '@/lib/query';
import type { Filters } from '@/lib/types';

describe('parseFilters', () => {
  it('从查询串解析类型多选与容量档位', () => {
    const filters = parseFilters('types=meeting,event&capacity=11-30');
    expect(filters).toEqual({ types: ['meeting', 'event'], capacity: '11-30' });
  });

  it('接受 URLSearchParams 输入并去重保持顺序', () => {
    const filters = parseFilters(new URLSearchParams('types=event,meeting,event'));
    expect(filters.types).toEqual(['event', 'meeting']);
  });

  it('空查询返回空筛选', () => {
    expect(parseFilters('')).toEqual(EMPTY_FILTERS);
    expect(parseFilters(new URLSearchParams())).toEqual(EMPTY_FILTERS);
  });

  it('非法 capacity 回退为 undefined', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const filters = parseFilters('capacity=9999');
    expect(filters.capacity).toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('未知 type code 被忽略并告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const filters = parseFilters('types=meeting,ghost');
    expect(filters.types).toEqual(['meeting']);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('每个合法容量档位都能被解析', () => {
    for (const value of CAPACITY_VALUES) {
      const query = value === '100+' ? `capacity=${encodeURIComponent(value)}` : `capacity=${value}`;
      expect(parseFilters(query).capacity).toBe(value);
    }
    expect(CAPACITY_VALUES).toHaveLength(CAPACITY_OPTIONS.length);
  });
});

describe('toSearchParams', () => {
  it('把筛选写回查询参数', () => {
    const params = toSearchParams({ types: ['meeting', 'event'], capacity: '31-100' });
    expect(params.get('types')).toBe('meeting,event');
    expect(params.get('capacity')).toBe('31-100');
  });

  it('空筛选不写任何参数', () => {
    expect(toSearchParams(EMPTY_FILTERS).toString()).toBe('');
  });

  it('capacity=all 视为不筛选', () => {
    const filters: Filters = { types: [], capacity: undefined };
    expect(toSearchParams(filters).toString()).toBe('');
  });
});

describe('往返幂等', () => {
  it('parse 与 toSearchParams 往返后筛选保持一致', () => {
    const samples = ['', 'types=meeting', 'types=meeting,event&capacity=11-30', 'capacity=100%2B'];
    for (const sample of samples) {
      const once = parseFilters(sample);
      const round = toSearchParams(once);
      const twice = parseFilters(round);
      expect(twice).toEqual(once);
      expect(filtersEqual(twice, once)).toBe(true);
    }
  });
});

describe('filtersEqual / filtersKey', () => {
  it('结构相同则相等', () => {
    expect(filtersEqual({ types: ['meeting'], capacity: '1-10' }, { types: ['meeting'], capacity: '1-10' })).toBe(true);
    expect(filtersEqual({ types: ['meeting'], capacity: '1-10' }, { types: ['event'], capacity: '1-10' })).toBe(false);
  });

  it('filtersKey 唯一表达筛选状态', () => {
    expect(filtersKey({ types: ['meeting'], capacity: '1-10' })).toBe('{"types":["meeting"],"capacity":"1-10"}');
    expect(filtersKey(EMPTY_FILTERS)).toBe('{"types":[]}');
  });
});

describe('capacityLabel', () => {
  it('渲染区间与单值', () => {
    expect(capacityLabel(6, 10)).toBe('6–10 人');
    expect(capacityLabel(8, 8)).toBe('8 人');
  });
});
