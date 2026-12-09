import { CAPACITY_OPTIONS } from '@/lib/query';
import type { CapacityFilter, Filters, SpaceType } from '@/lib/types';

interface FilterBarProps {
  types: SpaceType[];
  filters: Filters;
  onChange: (next: Filters) => void;
}

export default function FilterBar({ types, filters, onChange }: FilterBarProps) {
  const toggleType = (code: string) => {
    const nextTypes = filters.types.includes(code)
      ? filters.types.filter((c) => c !== code)
      : [...filters.types, code];
    onChange({ ...filters, types: nextTypes });
  };

  const onCapacityChange = (value: string) => {
    const capacity = value === 'all' ? undefined : (value as CapacityFilter);
    onChange({ ...filters, capacity });
  };

  return (
    <div className="filter-bar">
      <div className="filter-bar__types" role="group" aria-label="空间类型筛选">
        {types.map((t) => {
          const checked = filters.types.includes(t.code);
          return (
            <button
              key={t.code}
              type="button"
              role="checkbox"
              aria-checked={checked}
              aria-pressed={checked}
              className={`filter-chip${checked ? ' is-checked' : ''}`}
              onClick={() => toggleType(t.code)}
            >
              {t.name}
            </button>
          );
        })}
      </div>
      <label className="filter-bar__capacity">
        <span>容纳人数</span>
        <select
          value={filters.capacity ?? 'all'}
          onChange={(e) => onCapacityChange(e.target.value)}
        >
          <option value="all">全部</option>
          {CAPACITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
