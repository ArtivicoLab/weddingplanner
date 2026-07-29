// Vendor Comparison (general) — compares multiple candidates in ANY vendor
// category before picking one, generalizing the Venue Comparison pattern
// beyond venues (which stays special-cased on its own richer VenueOption
// fee-breakdown screen). Marking a winner doesn't rewrite a single global
// field the way Venue Comparison does (there's no one "the caterer" slot on
// Settings) — it's a one-time action that pre-fills a new Vendor record.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconVendorComparison, IconPlus, IconWinner, IconStar } from "../../components/icons";
import { useVendorCandidates } from "../../stores/useVendorCandidates";
import { useVendors } from "../../stores/useVendors";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { money } from "../../lib/ui";
import type { VendorCandidate } from "../../lib/types";
import { VendorCandidateSheet } from "./VendorCandidateSheet";

export function VendorComparisonScreen() {
  const { items: candidates, update } = useVendorCandidates();
  const { items: vendors, add: addVendor } = useVendors();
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

  function markWinner(candidate: VendorCandidate) {
    const siblings = candidates.filter((c) => c.category === candidate.category);
    for (const s of siblings) {
      if (s.id !== candidate.id && s.isWinner) update(s.id, { isWinner: false });
    }
    update(candidate.id, { isWinner: true });

    const alreadyAVendor = vendors.some(
      (v) => v.category === candidate.category && v.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()
    );
    if (!alreadyAVendor && candidate.name.trim()) {
      addVendor({
        category: candidate.category,
        name: candidate.name,
        phone: candidate.phone,
        email: candidate.email,
        website: candidate.website,
        cost: candidate.cost,
      });
      show({ message: `${candidate.name} added to Vendors` });
    } else {
      show({ message: `Marked ${candidate.name || "candidate"} as winner` });
    }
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
                            markWinner(c);
                          }}
                        >
                          Mark winner
                        </button>
                      )}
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
