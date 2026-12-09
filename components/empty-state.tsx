import { Button } from 'tdesign-react';

interface EmptyStateProps {
  onClear: () => void;
}

export default function EmptyState({ onClear }: EmptyStateProps) {
  return (
    <div className="empty-state" role="status">
      <svg className="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true" focusable="false">
        <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5z" />
        <path d="M3.5 7.5 12 13l8.5-5.5" />
      </svg>
      <p className="empty-state__text">没有符合条件的空间</p>
      <Button theme="primary" onClick={onClear} data-testid="clear-filters" aria-label="清除筛选">
        清除筛选
      </Button>
    </div>
  );
}
