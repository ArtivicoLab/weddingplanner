// Bottom tab bar (mobile). Pins the 4 most-used destinations
// (Dashboard/Checklist/Budget/Guests, see nav.tsx's TAB_BAR_ROUTES) plus a
// fixed "More" tile that opens the More hub for everything else — same
// pattern TrackerA established, ported here now that Phase 1 already has 10
// primary destinations.
import { navigate, type Route } from "../router";
import { TAB_BAR_ITEMS } from "../nav";
import { useLiveTicker } from "../stores/useLiveTicker";
import { useNavBadges } from "../stores/useNavBadges";
import { IconGrid } from "./icons";

export function TabBar({ active }: { active: Route }) {
  const liveOn = useLiveTicker((s) => s.on);
  const toggleLive = useLiveTicker((s) => s.toggle);
  // Same shared badges as the Sidebar/More hub (see useNavBadges' own doc
  // comment) — Checklist/Budget/Guests are the 3 pinned routes here that
  // carry one; Dashboard never has one.
  const badges = useNavBadges();
  const moreActive = !TAB_BAR_ITEMS.some((i) => i.route === active) && active !== "settings" && active !== "privacy";

  return (
    <nav className="tabbar" aria-label="Primary">
      <button
        className={`tabbar__brandbtn${liveOn ? "" : " tabbar__brandbtn--off"}`}
        onClick={toggleLive}
        aria-pressed={liveOn}
        aria-label={liveOn ? "Turn off live updates" : "Turn on live updates"}
        title={liveOn ? "Turn off live updates" : "Turn on live updates"}
      >
        <img src="/favicon-96x96.png" alt="" aria-hidden className="tabbar__brand" width={28} height={28} />
        <span>Live</span>
      </button>
      <div className="tabbar__scroll">
        {TAB_BAR_ITEMS.map(({ route, label, Icon }) => {
          const on = active === route;
          const badge = badges[route];
          return (
            <button
              key={route}
              className={`tabbar__btn${on ? " tabbar__btn--active" : ""}`}
              aria-current={on ? "page" : undefined}
              data-tour={`nav-${route}`}
              onClick={() => navigate(route)}
            >
              <span className="tabbar__iconwrap">
                <Icon />
                {badge && (
                  <span className="navbadge" title={badge.title}>
                    {badge.short ?? badge.value}
                  </span>
                )}
              </span>
              <span>{label}</span>
            </button>
          );
        })}
        <button
          className={`tabbar__btn${moreActive ? " tabbar__btn--active" : ""}`}
          aria-current={moreActive ? "page" : undefined}
          data-tour="nav-more"
          onClick={() => navigate("more")}
        >
          <span className="tabbar__iconwrap tabbar__moregrid">
            <IconGrid />
          </span>
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
