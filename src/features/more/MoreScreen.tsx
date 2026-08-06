// Mobile "More" hub — every destination not already pinned to the bottom tab
// bar, grouped the same way the desktop Sidebar groups them. Ported from
// TrackerA's More hub pattern (see nav.tsx's own comment for why Wedding
// Planner needs this starting Phase 1, unlike the old Event Planner nav).
import { navigate } from "../../router";
import { NAV, TAB_BAR_ROUTES, SETTINGS_ITEM } from "../../nav";
import { IconChevron, IconWedding } from "../../components/icons";
import { useVenueOptions } from "../../stores/useVenueOptions";

const ACCOUNT = [
  { route: "settings" as const, label: SETTINGS_ITEM.label, Icon: SETTINGS_ITEM.Icon },
  { route: "privacy" as const, label: "Privacy", Icon: IconWedding },
];

export function MoreScreen() {
  const venueCount = useVenueOptions((s) => s.items.length);
  const groups = NAV.map((group) => ({
    ...group,
    items: group.items.filter((i) => !TAB_BAR_ROUTES.includes(i.route)),
  })).filter((group) => group.items.length > 0);

  return (
    <div>
      <h1 className="page-title">Everything</h1>
      <p className="page-sub">Every part of your wedding planner, in one place.</p>

      {groups.map((group) => (
        <div key={group.title}>
          <div className="section-title">{group.title}</div>
          <div className="hub-grid" data-tour="more-hub">
            {group.items.map(({ route, label, Icon, color }) => (
              <button key={route} className="hub-card" onClick={() => navigate(route)}>
                <span className="hub-card__ico" style={{ background: color }}>
                  <Icon size={22} />
                  {route === "venues" && venueCount > 0 && (
                    <span className="hub-card__badge" title={`${venueCount} venue${venueCount === 1 ? "" : "s"} being compared`}>
                      {venueCount}
                    </span>
                  )}
                </span>
                <span className="hub-card__label">{label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="section-title">Account</div>
      <div className="card" style={{ padding: "4px 16px" }}>
        {ACCOUNT.map(({ route, label, Icon }) => (
          <button key={route} className="row spread" style={{ width: "100%" }} onClick={() => navigate(route)}>
            <span style={{ display: "inline-flex", gap: 10, alignItems: "center", fontWeight: 600 }}>
              <span className="hub-card__ico" style={{ width: 34, height: 34, background: "var(--surface-2)" }}>
                <Icon size={18} />
              </span>
              {label}
            </span>
            <IconChevron size={18} style={{ color: "var(--muted)" }} />
          </button>
        ))}
      </div>
    </div>
  );
}
