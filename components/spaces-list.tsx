'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import FilterBar from './filter-bar';
import SpaceCard from './space-card';
import EmptyState from './empty-state';
import { EMPTY_FILTERS, filtersEqual, parseFilters, toSearchParams } from '@/lib/query';
import { fetchSpaces } from '@/lib/spaces';
import type { Filters, SpaceSummary, SpaceType } from '@/lib/types';

interface SpacesListProps {
  types: SpaceType[];
  initialFilters: Filters;
  initialSpaces: SpaceSummary[];
  initialTotal: number;
}

export default function SpacesList({
  types,
  initialFilters,
  initialSpaces,
  initialTotal,
}: SpacesListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [spaces, setSpaces] = useState<SpaceSummary[]>(initialSpaces);
  const [total, setTotal] = useState<number>(initialTotal);
  const [loading, setLoading] = useState(false);
  const requestSeq = useRef(0);
  // 服务端随首屏提供的筛选快照：首屏命中快照时直接复用首屏数据，不重复请求；
  // 之后筛选回到快照状态（例如点击「清除筛选」）也必须重新拉取全量结果。
  const snapshotRef = useRef<Filters>(initialFilters);
  const hasRun = useRef(false);

  const onFiltersChange = useCallback(
    (next: Filters) => {
      setFilters(next);
      const qs = toSearchParams(next).toString();
      router.replace(qs ? `/spaces?${qs}` : '/spaces', { scroll: false });
    },
    [router],
  );

  const clearFilters = useCallback(() => {
    onFiltersChange(EMPTY_FILTERS);
  }, [onFiltersChange]);

  // 刷新、分享链接、前进后退：从 URL 重新同步筛选状态。
  useEffect(() => {
    const fromUrl = parseFilters(searchParams);
    setFilters((current) => (filtersEqual(current, fromUrl) ? current : fromUrl));
  }, [searchParams.toString()]);

  // 筛选变化后在客户端发起请求；加载期间保留上一屏数据并显示遮罩，避免闪回。
  useEffect(() => {
    const id = requestSeq.current + 1;
    requestSeq.current = id;
    if (!hasRun.current && filtersEqual(filters, snapshotRef.current)) {
      // 首屏且命中服务端快照：直接复用首屏数据，不重复请求。
      hasRun.current = true;
      return;
    }
    hasRun.current = true;
    setLoading(true);
    fetchSpaces(filters)
      .then((res) => {
        if (id !== requestSeq.current) return;
        setSpaces(res.items);
        setTotal(res.total);
      })
      .catch(() => undefined)
      .finally(() => {
        if (id === requestSeq.current) setLoading(false);
      });
  }, [filters]);

  const hasFilters = filters.types.length > 0 || Boolean(filters.capacity);

  return (
    <div className="spaces-list">
      <FilterBar types={types} filters={filters} onChange={onFiltersChange} />

      {hasFilters && (
        <div className="filter-bar__actions">
          <button type="button" className="clear-filters" data-testid="clear-filters-bar" onClick={clearFilters}>
            清除筛选
          </button>
        </div>
      )}

      <p className="spaces-list__count" role="status" aria-live="polite" data-testid="result-count">
        {loading ? '正在筛选…' : `共 ${total} 个空间`}
      </p>

      <div className={`spaces-grid${loading ? ' is-loading' : ''}`} data-testid="space-grid">
        {spaces.map((space) => (
          <SpaceCard key={space.slug} space={space} />
        ))}
      </div>

      {spaces.length === 0 && !loading && (
        <EmptyState onClear={clearFilters} />
      )}
    </div>
  );
}
