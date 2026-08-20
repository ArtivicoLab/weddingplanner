// Desktop sidebar (shown >=900px) — every destination, grouped under section
// headers (Overview / Budget & Vendors / Guest Management / Planning), same
// "More" hub pattern TrackerA established, ported here now that Phase 1 alone
// already has 10 primary destinations (see nav.tsx).
import { useEffect, useMemo, useState } from "react";
import { navigate, type Route } from "../router";
import { NAV, SETTINGS_ITEM, ROUTE_LABELS } from "../nav";
import { IconWedding, IconCompass, IconPauseCircle, IconPlayCircle, IconChevronDown, IconChevronUp } from "./icons";
import { useSync } from "../stores/useSync";
import { useSettings } from "../stores/useSettings";
import { useDemo, SHOW_DEMO_INDICATORS } from "../lib/demo";
import { useLiveFeed, type FeedItem } from "../stores/useLiveFeed";
import { useNavBadges } from "../stores/useNavBadges";
import { SidebarCountdown } from "./SidebarCountdown";
import { BloomingFlower } from "./BloomingFlower";
import { openCoachTour } from "../stores/useCoachTour";
import { routeHasTourSteps } from "./CoachTour";
import { APP_VERSION, BUILD_SHA } from "../lib/config";

const STATUS_LABEL: Record<string, string> = {
  synced: "Synced",
  syncing: "Syncing…",
  offline: "Offline",
};

const FEED_WINDOW = 5;
const FEED_INTERVAL_MS = 5000;

function FeedLine({ item }: { item: FeedItem }) {
  return (
    <span className="sidebar__feedline">
      {item.live && <span className="sidebar__feeddot" aria-hidden />}
      <span className="sidebar__feedname" style={{ color: item.color }}>
        {item.name}
      </span>{" "}
      <span className="sidebar__feedmsg">{item.message}</span>
    </span>
  );
}

export function Sidebar({ active }: { active: Route }) {
  const { status, connected, needsReauth, busy, tapToRetry } = useSync();
  const accountEmail = useSettings((s) => s.googleAccountEmail);
  const demo = useDemo((s) => s.demo);
  const feedPool = useLiveFeed();
  // Every nav badge's value/title, keyed by route — one shared computation
  // with the More hub and tab bar (see useNavBadges' own doc comment for
  // why this isn't computed independently here anymore).
  const badges = useNavBadges();

  const [paused, setPaused] = useState(false);
  // The live panel is docked above the version footer, expanded by default;
  // collapsing it frees the space back up for the nav. Deliberately not
  // persisted — every session starts expanded, per the owner's call.
  const [expanded, setExpanded] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (paused || !expanded || feedPool.length <= FEED_WINDOW) return;
    const id = setInterval(() => setTick((t) => t + 1), FEED_INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused, expanded, feedPool.length]);

  const visibleFeed = useMemo(() => {
    if (feedPool.length === 0) return [];
    const n = Math.min(FEED_WINDOW, feedPool.length);
    return Array.from({ length: n }, (_, i) => feedPool[(tick + i) % feedPool.length]);
  }, [feedPool, tick]);

  const retryable = connected && !needsReauth && status === "offline";
  const clickable = needsReauth || retryable;
  const dot =
    needsReauth || status === "offline" ? "var(--warn)"
    : status === "synced" ? "var(--success)" : "var(--accent)";

  return (
    <aside className="sidebar">
      {/* Faint blooming rose rising from the sidebar's foot — negative
          z-index keeps every nav row/feed/footer painting over it. */}
      <BloomingFlower className="sidebar__bloom" />
      <div className="sidebar__brand">
        <img src="/favicon-96x96.png" alt="" aria-hidden width={26} height={26} className="sidebar__brandimg" />
        <span className="sidebar__brandname">Wedding Planner</span>
        {demo && SHOW_DEMO_INDICATORS && <span className="brand-demo" data-tour="demo-badge">Demo</span>}
      </div>
      {/* .sidebar__mid exists so the Live panel can float OVER the bottom of
          the nav scroll (translucent, frosted) instead of docking below it —
          the tabs stay faintly visible through it, per the owner's ask. */}
      <div className="sidebar__mid">
      <div className="sidebar__scroll">
        {NAV.map((group) => (
          <div key={group.title} className="sidebar__group">
            <div className="sidebar__grouptitle">{group.title}</div>
            {group.items.map(({ route, label, Icon, color }) => (
              <button
                key={route}
                className={`sidebar__item${active === route ? " sidebar__item--on" : ""}`}
                data-tour={`nav-${route}`}
                onClick={() => navigate(route)}
              >
                <span className="sidebar__ico" style={{ background: color }}>
                  <Icon size={16} />
                </span>
                {label}
                {route === "wedding" && <SidebarCountdown />}
                {route !== "wedding" && badges[route] && (
                  <span className="sidebar__badge" data-tour={`${route}-sidebar-badge`} title={badges[route]!.title}>
                    {badges[route]!.value}
                  </span>
                )}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar__group">
          <button
            className={`sidebar__item${active === "settings" ? " sidebar__item--on" : ""}`}
            data-tour="nav-settings"
            onClick={() => navigate("settings")}
          >
            <span className="sidebar__ico" style={{ background: "var(--surface-2)" }}>
              <SETTINGS_ITEM.Icon size={16} />
            </span>
            Settings
          </button>
          <button
            className="sidebar__item"
            onClick={openCoachTour}
            disabled={!routeHasTourSteps(active)}
            title={routeHasTourSteps(active) ? undefined : "No tour available for this page yet"}
          >
            <span className="sidebar__ico" style={{ background: "var(--surface-2)" }}>
              <IconCompass size={16} />
            </span>
            Coach Tour: {ROUTE_LABELS[active]}
          </button>
          <button
            className={`sidebar__item${active === "privacy" ? " sidebar__item--on" : ""}`}
            onClick={() => navigate("privacy")}
          >
            <span className="sidebar__ico" style={{ background: "var(--surface-2)" }}>
              <IconWedding size={16} />
            </span>
            Privacy
          </button>
        </div>

      </div>
      {visibleFeed.length > 0 && (
        <div className={`sidebar__live${expanded ? " sidebar__live--open" : ""}`} data-tour="sidebar-live">
          <div className="sidebar__feedhead">
            <span>
              {!paused && expanded && <span className="sidebar__feeddot" aria-hidden />}
              Live
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 2 }}>
              {expanded && (
                <button
                  className="sidebar__feedpause"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "Resume live feed" : "Pause live feed"}
                  title={paused ? "Resume live feed" : "Pause live feed"}
                >
                  {paused ? <IconPlayCircle size={15} /> : <IconPauseCircle size={15} />}
                </button>
              )}
              <button
                className="sidebar__feedpause"
                onClick={() => setExpanded((e) => !e)}
                aria-expanded={expanded}
                aria-label={expanded ? "Collapse live feed" : "Expand live feed"}
                title={expanded ? "Collapse live feed" : "Expand live feed"}
              >
                {expanded ? <IconChevronDown size={15} /> : <IconChevronUp size={15} />}
              </button>
            </span>
          </div>
          {expanded &&
            visibleFeed.map((item) =>
              item.onClick ? (
                <button key={item.key} className="sidebar__feedrow" onClick={item.onClick}>
                  <FeedLine item={item} />
                </button>
              ) : (
                <div key={item.key} className="sidebar__feedrow sidebar__feedrow--static">
                  <FeedLine item={item} />
                </div>
              )
            )}
        </div>
      )}
      </div>
      <div className="sidebar__foot">
        {!demo && (clickable ? (
          <button
            className="syncpill"
            disabled={busy}
            onClick={() => tapToRetry()}
            title={
              needsReauth
                ? `Your Google connection lapsed after being idle a while. Tap to sign in again${accountEmail ? ` with ${accountEmail}` : ""}, nothing was lost`
                : "Tap to retry syncing now"
            }
          >
            <span className="syncpill__dot" style={{ background: dot }} />
            {busy ? (needsReauth ? "Reconnecting…" : "Syncing…") : needsReauth ? "Tap to reconnect" : "Offline · tap to retry"}
            {needsReauth && accountEmail && !busy && <span className="syncpill__email">{accountEmail}</span>}
          </button>
        ) : (
          <span
            className="syncpill"
            title={connected && accountEmail ? `Synced to your Google Sheet (${accountEmail})` : undefined}
          >
            <span className="syncpill__dot" style={{ background: dot }} />
            {connected ? STATUS_LABEL[status] : "Saved on device"}
            {connected && accountEmail && <span className="syncpill__email">{accountEmail}</span>}
          </span>
        ))}
        <span className="sidebar__version">
          v{APP_VERSION}
          {BUILD_SHA && ` · ${BUILD_SHA}`}
        </span>
      </div>
    </aside>
  );
}
