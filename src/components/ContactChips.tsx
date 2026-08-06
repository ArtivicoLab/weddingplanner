// Phone/email/website chips used across Vendors, Venue Comparison, and
// Wedding Party — each does the thing you'd actually want on a real device
// instead of being inert display text: phone dials out (tel:), email copies
// to the clipboard (a mailto: link is more friction than help on mobile —
// no compose window needed just to paste a number into a text to a vendor),
// website opens in a new tab with a visible "leaves the app" icon. Every
// interactive element stops propagation so it doesn't also fire whatever
// click handler the surrounding row has (e.g. opening an edit sheet).
import { IconPhone, IconMail, IconWebsite, IconExternalLink } from "./icons";
import { useToast } from "../stores/useToast";

interface Props {
  phone?: string;
  email?: string;
  website?: string;
}

export function ContactChips({ phone, email, website }: Props) {
  const { show } = useToast();

  async function copyEmail(e: React.MouseEvent) {
    e.stopPropagation();
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      show({ message: "Email copied to clipboard" });
    } catch {
      show({ message: "Couldn't copy — your browser blocked clipboard access." });
    }
  }

  return (
    <>
      {phone && (
        <a className="dotchip" href={`tel:${phone}`} onClick={(e) => e.stopPropagation()}>
          <IconPhone size={11} /> {phone}
        </a>
      )}
      {email && (
        <button type="button" className="dotchip" onClick={copyEmail}>
          <IconMail size={11} /> {email}
        </button>
      )}
      {website && (
        <a
          className="dotchip"
          href={/^https?:\/\//i.test(website) ? website : `https://${website}`}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          <IconWebsite size={11} /> Website <IconExternalLink size={10} />
        </a>
      )}
    </>
  );
}
