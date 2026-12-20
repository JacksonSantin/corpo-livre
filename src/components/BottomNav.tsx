import type { LucideIcon } from 'lucide-react';
import type { Tab } from '../types-ui';

export interface NavItem {
  id: Tab;
  label: string;
  icon: LucideIcon;
}

export function BottomNav({
  items,
  active,
  onChange,
}: {
  items: NavItem[];
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange(item.id)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={item.label}
          >
            <span className="nav-icon">
              <Icon size={21} strokeWidth={isActive ? 2.4 : 2} />
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
