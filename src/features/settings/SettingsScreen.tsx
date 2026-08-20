// Settings — Preferences, Setup lists, Google Sheets connection, the Etsy
// access code gate, About, and the Danger Zone. The wedding profile itself
// (partner names/date/venue/budget) lives on the Wedding screen, not
// here — every field below is wired straight to a store, no local draft
// state that could go stale.
import { useState } from "react";
import { Segmented } from "../../components/Segmented";
import { LockGatedButton } from "../../components/LockGatedButton";
import { PageTourButton } from "../../components/PageTourButton";
import { IconClose, IconPlus, IconChevron } from "../../components/icons";
import { useSettings } from "../../stores/useSettings";
import { useSync } from "../../stores/useSync";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { activate, disconnectAndClearDevice, resetEverything, setDemoMode } from "../../stores/bootstrap";
import { useDemo } from "../../lib/demo";
import { navigate } from "../../router";
import { spreadsheetUrl } from "../../lib/google/sheets";
import { APP_VERSION, BUILD_SHA } from "../../lib/config";
import type { Settings } from "../../lib/types";

/** ms -> the coarsest sensible unit ("30s", "45m", "2h"). */
function formatWait(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const totalMinutes = Math.ceil(totalSeconds / 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const totalHours = Math.ceil(totalMinutes / 60);
  return `${totalHours}h`;
}

/**
 * An editable list of tags, mockup-style: existing entries as chips with a
 * small circular remove button, plus a dashed "+ Add …" chip that turns into
 * an inline input when tapped. Enter adds (and keeps the input open for rapid
 * entry); Escape or clicking away closes it. Values are trimmed and
 * deduplicated.
 */
function TagListEditor({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");

  function commit(): boolean {
    const v = text.trim();
    setText("");
    if (!v || values.includes(v)) return false;
    onChange([...values, v]);
    return true;
  }

  function remove(name: string) {
    onChange(values.filter((x) => x !== name));
  }

  return (
    <div className="chip-row">
      {values.map((v) => (
        <span key={v} className="chip">
          {v}
          <button type="button" className="chip__x" aria-label={`Remove ${v}`} onClick={() => remove(v)}>
            <IconClose size={10} />
          </button>
        </span>
      ))}
      {adding ? (
        <input
          className="chip-input"
          autoFocus
          value={text}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Escape") {
              setText("");
              setAdding(false);
            }
          }}
          onBlur={() => {
            commit();
            setAdding(false);
          }}
        />
      ) : (
        <button type="button" className="chip chip--add" onClick={() => setAdding(true)}>
          <IconPlus size={13} />
          {placeholder}
        </button>
      )}
    </div>
  );
}

export function SettingsScreen() {
  const {
    name,
    currency,
    weekStart,
    theme,
    helpers,
    expenseCategories,
    vendorCategories,
    guestTags,
    mealOptions,
    partyRoles,
    activated,
    googleAccountEmail,
    update,
  } = useSettings();
  const {
    hasClientId,
    connected,
    spreadsheetId,
    busy,
    error,
    wrongAccount,
    status,
    pending,
    needsReauth,
    connect,
    relink,
    disconnect,
    syncNow,
    useThisAccountInstead,
    startNewSheet,
  } = useSync();
  const { show } = useToast();
  const demo = useDemo((s) => s.demo);

  const syncPillCls = needsReauth || status === "offline"
    ? "syncpill--off"
    : status === "synced" ? "syncpill--ok" : "syncpill--busy";
  const syncPillText = needsReauth
    ? "Reconnect needed"
    : status === "offline" && pending > 0
      ? `Offline · ${pending}`
      : !connected && status === "synced"
        ? "Saved"
        : status === "syncing"
          ? "Syncing…"
          : "Synced";

  const [relinkOpen, setRelinkOpen] = useState(false);
  const [relinkValue, setRelinkValue] = useState("");
  const [accessCodeInput, setAccessCodeInput] = useState("");
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [clearingDevice, setClearingDevice] = useState(false);
  const [togglingDemo, setTogglingDemo] = useState(false);

  async function toggleDemo() {
    setTogglingDemo(true);
    try {
      await setDemoMode(!demo);
      show({ message: demo ? "Showing your own data now." : "Previewing sample data. Nothing here is saved." });
    } finally {
      setTogglingDemo(false);
    }
  }

  async function submitRelink() {
    const value = relinkValue.trim();
    if (!value) return;
    // Linking pulls the target sheet's contents over whatever is on this
    // device. Fine on a fresh device (the flow's original scenario), but a
    // CONNECTED device is actively syncing somewhere else, so switching
    // deserves an explicit yes before anything is overwritten.
    if (connected) {
      const ok = await confirmDialog({
        title: "Switch to that sheet?",
        message:
          "This device will load everything from the sheet you pasted and sync there from now on. Anything here that only exists in the currently linked sheet stays in that sheet in your Drive, it just stops syncing to this device.",
        confirmLabel: "Switch sheet",
      });
      if (!ok) return;
    }
    const ok = await relink(value);
    if (ok) {
      setRelinkOpen(false);
      setRelinkValue("");
    }
  }

  async function handleStartNewSheet() {
    const ok = await confirmDialog({
      title: "Start a new sheet?",
      message:
        "This links a brand new, empty Google Sheet with the account you're signed in with and pushes everything on this device into it. Your old sheet isn't deleted, it just stays in your Drive, unlinked.",
      confirmLabel: "Start new sheet",
      danger: true,
    });
    if (ok) void startNewSheet();
  }

  async function submitAccessCode() {
    const code = accessCodeInput.trim();
    if (!code) return;
    const result = await activate(code);
    if (result.ok) {
      show({ message: "Unlocked! You can now connect Google Sheets." });
      setAccessCodeInput("");
    } else if (result.retryAfterMs) {
      show({ message: `Try again in ${formatWait(result.retryAfterMs)}.` });
    } else {
      show({ message: "That code isn't valid." });
    }
  }

  async function checkForUpdates() {
    setCheckingUpdate(true);
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
      show({ message: "Checked for updates." });
    } finally {
      setCheckingUpdate(false);
    }
  }

  async function handleStartOver() {
    const ok = await confirmDialog({
      title: "Erase everything?",
      message:
        "This deletes every task, expense, seating chart, guest, vendor, venue option, and wedding party member on this device. This can't be undone." +
        " Your Setup lists, wedding profile, and access code are kept.",
      confirmLabel: "Erase everything",
      danger: true,
    });
    if (!ok) return;
    await resetEverything();
    show({ message: "Everything on this device was erased." });
    navigate("dashboard");
  }

  async function handleDisconnectClear() {
    setClearingDevice(true);
    try {
      const result = await disconnectAndClearDevice();
      if (!result.ok) {
        show({ message: `Nothing was cleared: ${result.reason}` });
        return;
      }
      show({ message: "Disconnected and cleared this device." });
      navigate("dashboard");
    } finally {
      setClearingDevice(false);
    }
  }

  return (
    <div className="settings">
      <div className="spread" style={{ alignItems: "flex-start" }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Settings</h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <PageTourButton />
          {!demo && (
            <span className={`syncpill ${syncPillCls}`}>
              <span className="syncpill__dot" />
              {syncPillText} · v{APP_VERSION}
            </span>
          )}
        </div>
      </div>
      <p className="page-sub">Make Wedding Planner yours.</p>

      <div className="card" style={{ marginBottom: "var(--sp-4)" }}>
        <button className="row spread" style={{ width: "100%" }} onClick={() => navigate("wedding")}>
          <span style={{ fontWeight: 600 }}>Wedding — partner names, date, venue, budget</span>
          <IconChevron size={18} style={{ color: "var(--muted)" }} />
        </button>
      </div>

      {/* ---------- 1. Account & Sync (access code + Google Sheets, merged) ---------- */}
      <div className="section-title">Account &amp; Sync</div>
      <div className="card" data-tour="settings-sheets">
        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Access code</div>
            <div className="srow__hint">Your license for this device.</div>
          </div>
          <div className="srow__control">
            {/* `|| connected` covers a device that got connected before the
                Connect button was actually gated on activation (the gate was
                documented but never enforced until 2026-08) — a live working
                sync IS the thing the code unlocks, so keeping the unlock
                input up next to "Connected" read as a bug. */}
            {activated || connected ? (
              <span className="status-pill status-pill--ok">✓ Activated</span>
            ) : (
              <div className="spread spread--gap8">
                <input
                  className="input"
                  value={accessCodeInput}
                  placeholder="Access code"
                  aria-label="Access code"
                  onChange={(e) => setAccessCodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void submitAccessCode()}
                />
                <button className="btn btn--auto" disabled={!accessCodeInput.trim()} onClick={() => void submitAccessCode()}>
                  Unlock
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Google Sheets</div>
            <div className="srow__hint">
              {!hasClientId
                ? "Not set up in this build yet — everything still works fully offline."
                : connected
                  ? "Connected. Your data lives in your own Google Drive."
                  : activated
                    ? "Connect to back up your data and sync it across devices."
                    : "Enter your access code above first, then connect to back up your data and sync it across devices."}
            </div>
            {/* Explicit, not just implied by the "Connected" hint above — if
                you have several Google accounts this is the one place that
                says outright which one your sheet is in, so reconnecting
                later (here or from the reauth prompt) never means guessing
                at the account picker. */}
            {connected && googleAccountEmail && (
              <div className="srow__hint srow__account">
                <span className="dot-9" aria-hidden />
                Signed in as <b className="txt-strong">{googleAccountEmail}</b>
              </div>
            )}
          </div>
          <div className="srow__control">
            {!hasClientId ? (
              <button className="btn btn--primary btn--auto" disabled>
                Connect Google
              </button>
            ) : connected ? (
              <>
                <a className="btn btn--link btn--auto" href={spreadsheetUrl(spreadsheetId)} target="_blank" rel="noreferrer">
                  Open my sheet
                </a>
                <button className="btn btn--primary btn--auto" disabled={busy} onClick={() => void syncNow(true)}>
                  {busy ? "Syncing…" : "Sync now"}
                </button>
                <button className="btn btn--ghost btn--auto" onClick={() => disconnect()}>
                  Disconnect
                </button>
                {/* Visible while connected too — the "wrong sheet" recovery
                    (e.g. a second browser minted a duplicate sheet because it
                    had no remembered id) used to require knowing to
                    Disconnect first just to reveal this, which nobody
                    guessed. */}
                <button className="btn btn--ghost btn--auto" onClick={() => setRelinkOpen((v) => !v)}>
                  Use a different sheet
                </button>
              </>
            ) : (
              <>
                {/* Gated on activation — this is what the access code
                    unlocks (see types.ts's `activated` doc comment and the
                    unlock toast, which both promised this all along; the
                    button just never enforced it). Disabled-with-a-reason
                    rather than hidden, so a buyer who scrolls here first
                    still learns the order of operations. */}
                <button
                  className="btn btn--primary btn--auto"
                  disabled={busy || !activated}
                  title={activated ? undefined : "Enter your access code above to unlock Google Sheets sync"}
                  onClick={() => void connect()}
                >
                  {busy ? "Connecting…" : "Connect Google"}
                </button>
                <button className="btn btn--ghost btn--auto" onClick={() => setRelinkOpen((v) => !v)}>
                  Already have a sheet?
                </button>
              </>
            )}
          </div>
        </div>

        {hasClientId && relinkOpen && (
          <div className="srow__extra field" style={{ marginBottom: 0 }}>
            <label className="field__label" htmlFor="set-relink">
              Sheet link or ID
            </label>
            <div className="spread spread--gap8">
              <input
                id="set-relink"
                className="input"
                value={relinkValue}
                placeholder="https://docs.google.com/spreadsheets/d/…"
                onChange={(e) => setRelinkValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void submitRelink()}
              />
              <button className="btn btn--auto" disabled={busy || !relinkValue.trim()} onClick={() => void submitRelink()}>
                {busy ? "Linking…" : "Link this sheet"}
              </button>
            </div>
          </div>
        )}

        {wrongAccount && (
          <div className="srow__extra">
            <p className="fs-13" style={{ color: "var(--alert)" }}>
              {error || "This Google account doesn't have access to your existing sheet."}
            </p>
            <div className="spread spread--gap8" style={{ marginTop: 8 }}>
              <button className="btn btn--auto" disabled={busy} onClick={() => void useThisAccountInstead()}>
                Try a different account
              </button>
              <button className="btn btn--auto btn--ghost" disabled={busy} onClick={() => void handleStartNewSheet()}>
                Start a new sheet with this account
              </button>
            </div>
          </div>
        )}
        {!wrongAccount && error && (
          <p className="srow__extra fs-13" style={{ color: "var(--alert)" }}>
            {error}
          </p>
        )}
      </div>

      {/* ---------- 2. Preferences ---------- */}
      <div className="section-title">Preferences</div>
      <div className="card">
        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Your name</div>
            <div className="srow__hint">Used in greetings around the app. Optional.</div>
          </div>
          <div className="srow__control">
            <input
              id="set-name"
              className="input"
              value={name}
              maxLength={40}
              placeholder="Your name"
              aria-label="Your name"
              onChange={(e) => update({ name: e.target.value })}
            />
          </div>
        </div>
        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Currency</div>
            <div className="srow__hint">Symbol shown on budgets and expenses.</div>
          </div>
          <div className="srow__control">
            <input
              id="set-currency"
              className="input"
              style={{ width: 80, textAlign: "center" }}
              value={currency}
              maxLength={4}
              aria-label="Currency"
              onChange={(e) => update({ currency: e.target.value })}
            />
          </div>
        </div>
        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Week starts on</div>
          </div>
          <div className="srow__control">
            <Segmented
              options={[
                { value: "0", label: "Sunday" },
                { value: "1", label: "Monday" },
              ]}
              value={String(weekStart)}
              onChange={(v) => update({ weekStart: Number(v) as 0 | 1 })}
            />
          </div>
        </div>
        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Theme</div>
          </div>
          <div className="srow__control">
            <Segmented
              options={[
                { value: "auto", label: "Auto" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
              value={theme}
              onChange={(v) => update({ theme: v as Settings["theme"] })}
            />
          </div>
        </div>
      </div>

      {/* ---------- 3. Demo Mode ---------- */}
      <div className="section-title">Demo Mode</div>
      <div className="card" data-tour="settings-demo">
        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Sample data</div>
            <div className="srow__hint">
              {demo
                ? "You are looking at sample data right now. Nothing you add or change here is saved."
                : "You are looking at your own data. Switch to sample data any time to see what a fully populated planner looks like, then switch back with nothing lost."}
            </div>
          </div>
          <div className="srow__control">
            <button className="btn btn--ghost btn--auto" disabled={togglingDemo} onClick={() => void toggleDemo()}>
              {togglingDemo ? "Switching…" : demo ? "Switch to my data" : "Preview sample data"}
            </button>
          </div>
        </div>
      </div>

      {/* ---------- 4. Lists & Labels ---------- */}
      <div className="section-title">Lists &amp; Labels</div>
      <div className="card" data-tour="settings-setup">
        <div className="taxblock">
          <div className="taxhead">
            <span className="taxhead__label">Helpers</span>
            <span className="taxhead__count">{helpers.length}</span>
            <span className="taxhead__hint">Fills "Assigned To" on Checklist tasks</span>
          </div>
          <TagListEditor values={helpers} onChange={(next) => update({ helpers: next })} placeholder="Add a helper" />
        </div>

        <div className="taxblock">
          <div className="taxhead">
            <span className="taxhead__label">Expense Categories</span>
            <span className="taxhead__count">{expenseCategories.length}</span>
            <span className="taxhead__hint">Feeds the Category picker on Budget</span>
          </div>
          <TagListEditor
            values={expenseCategories}
            onChange={(next) => update({ expenseCategories: next })}
            placeholder="Add an expense category"
          />
        </div>

        <div className="taxblock">
          <div className="taxhead">
            <span className="taxhead__label">Vendor Categories</span>
            <span className="taxhead__count">{vendorCategories.length}</span>
            <span className="taxhead__hint">Feeds the Category picker on Vendors</span>
          </div>
          <TagListEditor
            values={vendorCategories}
            onChange={(next) => update({ vendorCategories: next })}
            placeholder="Add a vendor category"
          />
        </div>

        <div className="taxblock">
          <div className="taxhead">
            <span className="taxhead__label">Guest Tags</span>
            <span className="taxhead__count">{guestTags.length}</span>
            <span className="taxhead__hint">Side/relation picklist on the Guest List</span>
          </div>
          <TagListEditor values={guestTags} onChange={(next) => update({ guestTags: next })} placeholder="Add a guest tag" />
        </div>

        <div className="taxblock">
          <div className="taxhead">
            <span className="taxhead__label">Meal Options</span>
            <span className="taxhead__count">{mealOptions.length}</span>
            <span className="taxhead__hint">Meal preference picklist on the Guest List</span>
          </div>
          <TagListEditor values={mealOptions} onChange={(next) => update({ mealOptions: next })} placeholder="Add a meal option" />
        </div>

        <div className="taxblock">
          <div className="taxhead">
            <span className="taxhead__label">Wedding Party Roles</span>
            <span className="taxhead__count">{partyRoles.length}</span>
            <span className="taxhead__hint">Role picklist on Wedding Party</span>
          </div>
          <TagListEditor values={partyRoles} onChange={(next) => update({ partyRoles: next })} placeholder="Add a role" />
        </div>
      </div>

      {/* ---------- 5. About ---------- */}
      <div className="section-title">About</div>
      <div className="about-line">
        <span>
          <b>Wedding Planner</b> v{APP_VERSION}
          {BUILD_SHA && ` · ${BUILD_SHA}`}
        </span>
        <span className="about-line__sep">·</span>
        <button type="button" disabled={checkingUpdate} onClick={() => void checkForUpdates()}>
          {checkingUpdate ? "Checking…" : "Check for updates"}
        </button>
        <span className="about-line__sep">·</span>
        <button type="button" onClick={() => navigate("privacy")}>
          Privacy
        </button>
      </div>

      {/* ---------- 6. Danger Zone ---------- */}
      <div className="section-title" style={{ color: "var(--alert)" }}>
        Danger Zone
      </div>
      <div className="danger-card" data-tour="settings-danger">
        <div className="srow">
          <div className="srow__info">
            <div className="srow__label">Start over</div>
            <div className="srow__hint">
              Erase every task, expense, seating chart, guest, vendor, venue option, and wedding party member on this
              device. This can't be undone.
            </div>
          </div>
          <div className="srow__control">
            <LockGatedButton label="Start over" danger onConfirm={() => void handleStartOver()} />
          </div>
        </div>
        {connected && (
          <div className="srow">
            <div className="srow__info">
              <div className="srow__label">Disconnect and clear this device</div>
              <div className="srow__hint">
                Push any last changes to your Sheet, then remove your data from this device only. Your Sheet keeps
                everything.
              </div>
            </div>
            <div className="srow__control">
              <LockGatedButton
                label="Disconnect & clear"
                danger
                busy={clearingDevice}
                busyLabel="Clearing…"
                onConfirm={() => void handleDisconnectClear()}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
