// Vendor Comparison (general) — compares multiple candidates in ANY vendor
// category before picking one, generalizing the Venue Comparison pattern
// beyond venues (which stays special-cased on its own richer VenueOption
// fee-breakdown screen). Marking a winner doesn't rewrite a single global
// field the way Venue Comparison does (there's no one "the caterer" slot on
// Settings) — it's a one-time action that pre-fills a new Vendor record.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconVendorComparison, IconPlus, IconWinner, IconStar, IconEdit, IconTrash } from "../../components/icons";
import { useVendorCandidates } from "../../stores/useVendorCandidates";
import { useVendors } from "../../stores/useVendors";
import { useToast } from "../../stores/useToast";
import { confirmDialog } from "../../stores/useConfirm";
import { onActivateKey } from "../../lib/a11y";
import { money } from "../../lib/ui";
import type { VendorCandidate } from "../../lib/types";
import { VendorCandidateSheet } from "./VendorCandidateSheet";

export function VendorComparisonScreen() {
  const { items: candidates, update, remove: removeCandidate } = useVendorCandidates();
  const { items: vendors, add: addVendor, remove: removeVendor } = useVendors();
  const { show } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const byCategory = useMemo(() => {
    const m = new Map<string, VendorCandidate[]>();
    for (const c of candidates) {
      const key = c.category || "Uncategorized";
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(c);
    }
    return m;
  }, [candidates]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  async function markWinner(candidate: VendorCandidate) {
    const siblings = candidates.filter((c) => c.category === candidate.category);
    for (const s of siblings) {
      if (s.id !== candidate.id && s.isWinner) update(s.id, { isWinner: false });
    }
    update(candidate.id, { isWinner: true });

    if (!candidate.name.trim()) {
      show({ message: "Marked as winner" });
      return;
    }

    const sameVendor = vendors.find(
      (v) => v.category === candidate.category && v.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()
    );
    if (sameVendor) {
      show({ message: `Marked ${candidate.name} as winner` });
      return;
    }

    // A DIFFERENT vendor already sits in this exact category — silently
    // adding another used to leave two vendors for one service with no way
    // to tell which one's real. Ask instead: swap the old one out (deletes
    // it, since a fresh business showing up as e.g. still "Booked" with the
    // old one's deposit paid would be actively misleading), or deliberately
    // keep both — either way it's now a choice, not a surprise.
    const existingInCategory = vendors.find((v) => v.category === candidate.category);
    if (existingInCategory) {
      const replace = await confirmDialog({
        title: `Replace ${existingInCategory.name || "your current vendor"}?`,
        message: `You're already tracking ${existingInCategory.name || "a vendor"} for ${candidate.category || "this category"}. Replace them with ${candidate.name} on your Vendors list, or keep both?`,
        confirmLabel: "Replace",
        cancelLabel: "Keep both",
      });
      if (replace) removeVendor(existingInCategory.id);
    }

    addVendor({
      category: candidate.category,
      name: candidate.name,
      phone: candidate.phone,
      email: candidate.email,
      website: candidate.website,
      cost: candidate.cost,
    });
    show({ message: `${candidate.name} added to Vendors` });
  }

  async function handleRemove(candidate: VendorCandidate) {
    const ok = await confirmDialog({
      title: `Remove ${candidate.name || "this candidate"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    removeCandidate(candidate.id);
    show({ message: "Candidate removed" });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Vendor Comparison</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>
            Compare a few options in any category before you book — dress shops, cakes, photographers, anything.
          </p>
        </div>
        <PageTourButton />
      </div>

      {candidates.length === 0 ? (
        <EmptyState
          icon={<IconVendorComparison size={28} />}
          title="No candidates yet"
          sub="Add a few options in a category — venue is compared on its own richer screen, this one's for everything else."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first candidate
          </button>
        </EmptyState>
      ) : (
        <>
          <button
            className="btn btn--primary btn--auto"
            style={{ marginBottom: "var(--sp-4)" }}
            data-tour="vendorcomparison-add"
            onClick={openAdd}
          >
            <IconPlus size={16} /> Add Candidate
          </button>

          <div data-tour="vendorcomparison-list">
            {[...byCategory.entries()].map(([category, list]) => (
              <section key={category} className="taskgroup">
                <div className="taskgroup__head">
                  <h2>{category}</h2>
                  <span className="taskgroup__count">{list.length}</span>
                </div>
                <div className="taskgroup__card">
                  {list.map((c) => (
                    <div
                      key={c.id}
                      className="task"
                      role="button"
                      tabIndex={0}
                      style={{ cursor: "pointer" }}
                      onClick={() => openEdit(c.id)}
                      onKeyDown={onActivateKey(() => openEdit(c.id))}
                    >
                      <span className="task__body">
                        <span className="task__title">
                          {c.name || "Unnamed"}
                          {c.isWinner && (
                            <IconWinner size={14} style={{ color: "var(--accent)", marginLeft: 6, verticalAlign: "-2px" }} />
                          )}
                        </span>
                        <span className="task__meta">
                          {c.cost > 0 && <span className="muted fs-13">{money(c.cost)}</span>}
                          {c.rating > 0 && (
                            <span className="dotchip"><IconStar size={11} /> {c.rating}</span>
                          )}
                        </span>
                      </span>
                      {!c.isWinner && (
                        <button
                          className="btn btn--ghost btn--auto"
                          style={{ flex: "none" }}
                          data-tour="vendorcomparison-winner"
                          onClick={(e) => {
                            e.stopPropagation();
                            void markWinner(c);
                          }}
                        >
                          Mark winner
                        </button>
                      )}
                      {/* Explicit Edit/Delete, not just a tappable row —
                          deleting used to mean opening the sheet first to
                          find "Remove Candidate" buried at the bottom. Both
                          stop propagation so they don't also fire the row's
                          own onClick underneath them. */}
                      <button
                        className="icon-btn"
                        aria-label={`Edit ${c.name || "candidate"}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEdit(c.id);
                        }}
                      >
                        <IconEdit size={15} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label={`Remove ${c.name || "candidate"}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleRemove(c);
                        }}
                      >
                        <IconTrash size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <VendorCandidateSheet open={sheetOpen} candidateId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}
