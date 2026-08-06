// Add/edit sheet for a single RegistryItem.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestTagChip } from "../../components/GuestTagChip";
import { IconSearch } from "../../components/icons";
import { useRegistry } from "../../stores/useRegistry";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { hashColor, initials, PICKABLE_CATEGORY_COLORS } from "../../lib/ui";
import { REGISTRY_STATUSES, type RegistryStatus, type Guest } from "../../lib/types";

function statusLabel(s: string): string {
  return s.replace(/([a-z])([A-Z])/g, "$1 $2");
}

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

export function RegistrySheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useRegistry();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [item, setItem] = useState("");
  const [store, setStore] = useState("");
  const [price, setPrice] = useState("");
  const [purchasedBy, setPurchasedBy] = useState("");
  const [status, setStatus] = useState<RegistryStatus>("Wanted");
  const [notes, setNotes] = useState("");
  // purchasedBy stays free text (see the type's own doc comment — not a
  // Guest FK, since whoever buys a gift isn't necessarily on the guest
  // list), but picking one is still the common case — same "Pick from your
  // guests" search + list as WeddingPartySheet, just filling a plain string
  // here instead of a lasting link.
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");

  useEffect(() => {
    if (!open) return;
    setPickerOpen(false);
    setPickerSearch("");
    if (editing) {
      setItem(editing.item);
      setStore(editing.store);
      setPrice(editing.price || editing.price === 0 ? String(editing.price) : "");
      setPurchasedBy(editing.purchasedBy);
      setStatus(editing.status);
      setNotes(editing.notes);
    } else {
      setItem("");
      setStore("");
      setPrice("");
      setPurchasedBy("");
      setStatus("Wanted");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const filteredGuests = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const list = q ? guests.filter((g) => g.name.toLowerCase().includes(q)) : guests;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [guests, pickerSearch]);

  function pickGuest(g: Guest) {
    setPurchasedBy(g.name);
    setPickerOpen(false);
    setPickerSearch("");
    show({ message: `Filled in from ${g.name || "guest"}` });
  }

  const canSave = item.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      item: item.trim(),
      store: store.trim(),
      price: Number(price) || 0,
      purchasedBy: purchasedBy.trim(),
      status,
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.item || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Registry item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Registry Item" : "Add Registry Item"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="reg-item">Item</label>
        <input id="reg-item" className="input" autoFocus value={item} onChange={(e) => setItem(e.target.value)} placeholder="What is it?" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="reg-store">Store / link</label>
        <input id="reg-store" className="input" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Store name or a link to it" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="reg-price">Price</label>
        <input
          id="reg-price"
          className="input"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={price}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>

      {guests.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <button
            type="button"
            className="btn btn--ghost btn--auto"
            onClick={() => setPickerOpen((v) => !v)}
          >
            <IconSearch size={14} /> {pickerOpen ? "Hide guest list" : "Pick from your guests"}
          </button>
          {pickerOpen && (
            <div className="card" style={{ marginTop: 10, padding: 12 }}>
              <div className="searchbar" style={{ marginBottom: 10 }}>
                <IconSearch width={16} height={16} aria-hidden />
                <input
                  className="searchbar__input"
                  placeholder="Search guests"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="guestlist" style={{ maxHeight: 260, overflowY: "auto" }}>
                {filteredGuests.length === 0 ? (
                  <p className="muted fs-13">No guests match that search.</p>
                ) : (
                  filteredGuests.map((g) => (
                    <button
                      key={g.id}
                      className="guestrow"
                      style={{ border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
                      onClick={() => pickGuest(g)}
                    >
                      <span className="guestrow__avatar" style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS) }}>
                        {initials(g.name)}
                      </span>
                      <span className="guestrow__body">
                        <div className="guestrow__name">{g.name || "Unnamed guest"}</div>
                        <div className="guestrow__meta">
                          <GuestTagChip tag={g.guestTag} />
                        </div>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="reg-purchased-by">Purchased by</label>
        <input
          id="reg-purchased-by"
          className="input"
          value={purchasedBy}
          onChange={(e) => setPurchasedBy(e.target.value)}
          placeholder="Guest name"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="reg-status">Status</label>
        <select id="reg-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as RegistryStatus)}>
          {REGISTRY_STATUSES.map((s) => (
            <option key={s} value={s}>{statusLabel(s)}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="reg-notes">Notes</label>
        <textarea id="reg-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Item"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Item</button>
      )}
    </BottomSheet>
  );
}
