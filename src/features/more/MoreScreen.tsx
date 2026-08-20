// Mobile "More" hub — every destination not already pinned to the bottom tab
// bar, grouped the same way the desktop Sidebar groups them. Ported from
// TrackerA's More hub pattern (see nav.tsx's own comment for why Wedding
// Planner needs this starting Phase 1, unlike the old Event Planner nav).
//
// Badges: the same at-a-glance counts/totals the Sidebar shows next to each
// nav item, reused here as a small corner badge on the tile's icon instead
// (see .hub-card__badge) — from the shared useNavBadges() hook, so this
// screen and the Sidebar can never disagree about the same number.
import { navigate } from "../../router";
import { NAV, TAB_BAR_ROUTES, SETTINGS_ITEM } from "../../nav";
import { IconChevron, IconWedding } from "../../components/icons";
import { useNavBadges } from "../../stores/useNavBadges";

const ACCOUNT = [
  { route: "settings" as const, label: SETTINGS_ITEM.label, Icon: SETTINGS_ITEM.Icon },
  { route: "privacy" as const, label: "Privacy", Icon: IconWedding },
];

export function MoreScreen() {
  const badges = useNavBadges();

  const groups = NAV.map((group) => ({
    ...group,
    items: group.items.filter((i) => !TAB_BAR_ROUTES.includes(i.route)),
  })).filter((group) => group.items.length > 0);

  return (
    <div>
      <h1 className="page-title">Everything</h1>
      <p className="page-sub">Every part of your wedding planner, in one place.</p>

      {groups.map((group, gi) => {
        // Running tile index across ALL groups, so the icon pop-in wave
        // (see .hub-card__ico's hub-ico-in animation) flows down the whole
        // page in reading order instead of restarting at every section.
        const offset = groups.slice(0, gi).reduce((n, g) => n + g.items.length, 0);
        return (
          <div key={group.title}>
            <div className="section-title">{group.title}</div>
            <div className="hub-grid" data-tour="more-hub">
              {group.items.map(({ route, label, Icon, color }, i) => {
                const badge = badges[route];
                return (
                  <button key={route} className="hub-card" onClick={() => navigate(route)}>
                    <span
                      className="hub-card__ico"
                      style={{ background: color, ["--d" as string]: `${(offset + i) * 28}ms` }}
                    >
                      <Icon size={22} />
                      {badge && (
                        <span className="hub-card__badge" title={badge.title}>
                          {badge.short ?? badge.value}
                        </span>
                      )}
                    </span>
                    <span className="hub-card__label">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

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
