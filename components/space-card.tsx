import Link from 'next/link';
import { Tag } from 'tdesign-react';
import FacilityIcon from './facility-icon';
import SpaceCover from './space-cover';
import { capacityLabel } from '@/lib/query';
import { topFacilities } from '@/lib/spaces';
import type { SpaceSummary } from '@/lib/types';

interface SpaceCardProps {
  space: SpaceSummary;
}

export default function SpaceCard({ space }: SpaceCardProps) {
  const { shown, extra } = topFacilities(space.facilities);

  return (
    <Link
      className="space-card"
      href={`/spaces/${space.slug}`}
      data-testid="space-card"
      data-space-slug={space.slug}
    >
      <SpaceCover seed={space.cover_url} name={space.name} className="space-card__cover" />
      <div className="space-card__body">
        <div className="space-card__meta">
          <Tag theme="primary" variant="light" size="small">
            {space.type_name}
          </Tag>
          <span className="space-card__capacity">
            {capacityLabel(space.capacity_min, space.capacity_max)}
          </span>
        </div>
        <h3 className="space-card__name">{space.name}</h3>
        <ul className="space-card__facilities" aria-label="设施">
          {shown.map((f) => (
            <li key={f.code} className="space-card__facility" title={f.name}>
              <FacilityIcon code={f.icon} />
            </li>
          ))}
          {extra > 0 && <li className="space-card__more">+{extra}</li>}
        </ul>
      </div>
    </Link>
  );
}
