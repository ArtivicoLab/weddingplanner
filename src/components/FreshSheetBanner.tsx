// A slim top-level bar shown after Connect just minted a BRAND-NEW sheet on
// this browser — which is either a genuinely fresh start or an accidental
// duplicate (a second browser/device can't see the couple's existing sheet
// under drive.file, so it silently creates another one; that ambiguity is
// why this asks instead of assuming). "Link my old sheet" jumps to Settings
// where "Use a different sheet" takes the old sheet's URL; the X answers
// "no, this fresh start is what I wanted" and never shows again. Same
// persistent-bar pattern as DemoBanner/ReconnectBanner, mounted next to
// them in App.tsx.
import { useSync } from "../stores/useSync";
import { navigate } from "../router";
import { IconClose } from "./icons";

export function FreshSheetBanner() {
  const freshSheet = useSync((s) => s.freshSheet);
  const connected = useSync((s) => s.connected);
  const dismiss = useSync((s) => s.dismissFreshSheet);
  if (!freshSheet || !connected) return null;
  return (
    <div className="freshsheetbar" role="status">
      <span className="freshsheetbar__text">
        This device just started a brand-new Google Sheet. Already had one from before? You can link it back.
      </span>
      <button className="freshsheetbar__btn" onClick={() => navigate("settings")}>
        Link my old sheet
      </button>
      <button
        className="freshsheetbar__dismiss"
        onClick={dismiss}
        aria-label="Dismiss, I meant to start a new sheet"
        title="I meant to start a new sheet"
      >
        <IconClose size={15} />
      </button>
    </div>
  );
}
