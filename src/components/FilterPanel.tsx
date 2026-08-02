// Collapsible wrapper for a screen's filter chip rows (Status/Priority/
// Occasion/etc). Several list screens (Checklist, Budget, Vendors, Decor,
// Attire, Registry, Flowers, Vendor Questions, Itinerary) used to render
// every filter group expanded at all times, which got overwhelming once a
// screen had more than one group. Collapsed by default; the active-filter
// count stays visible on the toggle so a screen with something already
// filtered doesn't look identical to one with nothing filtered.
import { useState, type ReactNode } from "react";
import { IconFilter, IconChevronDown, IconChevronUp } from "./icons";

interface FilterPanelProps {
  activeCount: number;
  children: ReactNode;
  dataTour?: string;
}

export function FilterPanel({ activeCount, children, dataTour }: FilterPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="filterpanel" data-tour={dataTour}>
      <button
        type="button"
        className="filterpanel__toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <IconFilter size={15} />
        <span>Filters</span>
        {activeCount > 0 && <span className="filterpanel__badge">{activeCount}</span>}
        {open ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
      </button>
      {open && <div className="filterpanel__body">{children}</div>}
    </div>
  );
}
