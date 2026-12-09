import FacilityIcon from './facility-icon';
import type { FacilityGroup } from '@/lib/types';

interface FacilityListProps {
  groups: FacilityGroup[];
}

export default function FacilityList({ groups }: FacilityListProps) {
  return (
    <section className="facility-list" aria-label="设施清单">
      {groups.map((group) => (
        <div className="facility-group" key={group.group_name}>
          <h3 className="facility-group__title">{group.group_name}</h3>
          <ul className="facility-group__items">
            {group.items.map((item) => (
              <li key={item.code} className="facility-item">
                <FacilityIcon code={item.icon} className="facility-item__icon" />
                <span className="facility-item__name">{item.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
