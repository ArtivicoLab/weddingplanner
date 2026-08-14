// Gifts & Thank You: every gift received, sorted by date descending, with a
// quick-toggle for whether a thank-you has gone out.
import { useMemo, useState } from "react";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconEdit, IconGiftsReceived, IconPlus, IconTrash } from "../../components/icons";
import { useGiftsReceived } from "../../stores/useGiftsReceived";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { fromISO, format, isValidISO, todayISO } from "../../lib/dates";
import { GiftsReceivedSheet } from "./GiftsReceivedSheet";

export function GiftsReceivedScreen() {
  const { items, update, remove } = useGiftsReceived();
  const { show } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const thankedCount = useMemo(() => items.filter((g) => g.thankYouSent).length, [items]);

  const sorted = useMemo(
    () => [...items].sort((a, b) => (b.dateReceived || "").localeCompare(a.dateReceived || "")),
    [items]
  );

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  function toggleThankYou(id: string, current: boolean, currentDate: string) {
    update(id, {
      thankYouSent: !current,
      thankYouSentDate: !current ? currentDate || todayISO() : currentDate,
    });
  }

  async function handleDelete(id: string, guestName: string) {
    const ok = await confirmDialog({
      title: `Remove ${guestName || "this gift"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(id);
    show({ message: "Gift removed" });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Gifts &amp; Thank You</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Every gift received, and whether a thank-you has gone out.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<IconGiftsReceived size={28} />}
          title="No gifts logged yet"
          sub="Add the first gift you've received to start tracking thank-yous."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add Gift
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" data-tour="gifts-stats" style={{ marginBottom: "var(--sp-4)" }}>
            <div className="card stat">
              <div className="k">Received</div>
              <div className="v">{items.length}</div>
            </div>
            <div className="card stat">
              <div className="k">Thank-you sent</div>
              <div className="v">{thankedCount} / {items.length}</div>
            </div>
          </div>

          <div style={{ marginBottom: "var(--sp-3)" }}>
            <button className="btn btn--primary btn--auto" data-tour="gifts-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Gift
            </button>
          </div>
          <p className="muted fs-13" style={{ marginTop: 0, marginBottom: "var(--sp-3)" }}>
            Check the circle next to a gift once its thank-you has gone out. That's what moves it from "Not
            thanked yet" to the Thank-you sent count above. Tap the name itself, or the pencil, to edit the gift.
          </p>

          <div className="card expense-list" data-tour="gifts-list" style={{ padding: "4px 16px" }}>
            {sorted.map((g) => (
              <div key={g.id} className="task">
                <Checkbox
                  checked={g.thankYouSent}
                  onChange={() => toggleThankYou(g.id, g.thankYouSent, g.thankYouSentDate)}
                  label={g.thankYouSent ? `Mark thank-you to ${g.guestName || "guest"} as not sent` : `Mark thank-you to ${g.guestName || "guest"} as sent`}
                />
                <span
                  className="task__body"
                  role="button"
                  tabIndex={0}
                  style={{ cursor: "pointer" }}
                  onClick={() => openEdit(g.id)}
                  onKeyDown={onActivateKey(() => openEdit(g.id))}
                >
                  <span className="task__title">{g.guestName || "Unnamed guest"}</span>
                  <span className="task__meta">
                    <span className="muted fs-13">
                      {g.giftDescription || "Gift"}
                      {g.dateReceived && isValidISO(g.dateReceived) ? ` · ${format(fromISO(g.dateReceived), "MMM d, yyyy")}` : ""}
                    </span>
                    <span className="dotchip">
                      <span
                        className="dotchip__dot"
                        style={{ background: g.thankYouSent ? "var(--success)" : "var(--muted)" }}
                      />
                      {g.thankYouSent
                        ? `Thanked${g.thankYouSentDate && isValidISO(g.thankYouSentDate) ? ` ${format(fromISO(g.thankYouSentDate), "MMM d")}` : ""}`
                        : "Not thanked yet"}
                    </span>
                  </span>
                </span>
                <button
                  className="icon-btn"
                  aria-label={`Edit ${g.guestName || "this gift"}`}
                  onClick={() => openEdit(g.id)}
                >
                  <IconEdit size={15} />
                </button>
                <button
                  className="icon-btn"
                  aria-label={`Remove ${g.guestName || "this gift"}`}
                  onClick={() => void handleDelete(g.id, g.guestName)}
                >
                  <IconTrash size={15} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <GiftsReceivedSheet open={sheetOpen} giftId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}
