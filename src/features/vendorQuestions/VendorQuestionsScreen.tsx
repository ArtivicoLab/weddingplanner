// Vendor Questions: questions asked of a vendor, with the vendor's answer
// logged once it comes back. Always tied to a vendor, so grouped by vendor
// (mirroring VendorsScreen's category grouping), with an Open/Answered filter.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconVendorQuestions, IconPlus } from "../../components/icons";
import { useVendorQuestions } from "../../stores/useVendorQuestions";
import { useVendors } from "../../stores/useVendors";
import { onActivateKey } from "../../lib/a11y";
import { fromISO, format, isValidISO } from "../../lib/dates";
import { VENDOR_QUESTION_STATUSES, type VendorQuestion, type VendorQuestionStatus } from "../../lib/types";
import { VendorQuestionsSheet } from "./VendorQuestionsSheet";

const STATUS_COLOR: Record<VendorQuestionStatus, string> = {
  Open: "var(--warn)",
  Answered: "var(--success)",
};

export function VendorQuestionsScreen() {
  const { items: questions } = useVendorQuestions();
  const { items: vendors } = useVendors();

  const [statusFilter, setStatusFilter] = useState<VendorQuestionStatus | "">("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const filtered = useMemo(
    () => (statusFilter ? questions.filter((q) => q.status === statusFilter) : questions),
    [questions, statusFilter]
  );

  const grouped = useMemo(() => {
    const m = new Map<string, VendorQuestion[]>();
    for (const q of filtered) {
      const key = q.vendorId;
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(q);
    }
    return Array.from(m.entries())
      .map(([vendorId, list]) => ({
        vendorId,
        vendorName: vendors.find((v) => v.id === vendorId)?.name || "No vendor set",
        list,
      }))
      .sort((a, b) => a.vendorName.localeCompare(b.vendorName));
  }, [filtered, vendors]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Vendor Questions</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Everything you've asked each vendor, and what they said.</p>
        </div>
        <PageTourButton />
      </div>

      {questions.length === 0 && vendors.length === 0 ? (
        <EmptyState
          icon={<IconVendorQuestions size={28} />}
          title="Add a vendor first"
          sub="Questions are tied to a vendor — add one on the Vendors screen first."
        />
      ) : questions.length === 0 ? (
        <EmptyState
          icon={<IconVendorQuestions size={28} />}
          title="No questions yet"
          sub="Add a question you want to ask a vendor."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first question
          </button>
        </EmptyState>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="vendorquestions-add" onClick={openAdd} disabled={vendors.length === 0}>
              <IconPlus size={16} /> Add Question
            </button>
          </div>

          <FilterPanel activeCount={statusFilter ? 1 : 0}>
            <div className="field" style={{ marginBottom: 0 }}>
              <div className="field__label">Status</div>
              <ChipRow>
                <Chip active={!statusFilter} onClick={() => setStatusFilter("")}>All</Chip>
                {VENDOR_QUESTION_STATUSES.map((s) => (
                  <Chip key={s} active={statusFilter === s} dotColor={STATUS_COLOR[s]} onClick={() => setStatusFilter((f) => (f === s ? "" : s))}>
                    {s}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          </FilterPanel>

          {grouped.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ margin: 0 }}>No questions match this filter.</p>
            </div>
          ) : (
            <div data-tour="vendorquestions-list">
              {grouped.map(({ vendorId, vendorName, list }) => (
                <section key={vendorId || "none"} className="taskgroup">
                  <div className="taskgroup__head">
                    <h2>{vendorName}</h2>
                    <span className="taskgroup__count">{list.length}</span>
                  </div>
                  <div className="taskgroup__card">
                    {list.map((q) => (
                      <QuestionRow key={q.id} question={q} onOpen={() => openEdit(q.id)} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <VendorQuestionsSheet open={sheetOpen} questionId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function QuestionRow({ question, onOpen }: { question: VendorQuestion; onOpen: () => void }) {
  const dateLabel = question.dateAsked && isValidISO(question.dateAsked) ? format(fromISO(question.dateAsked), "MMM d, yyyy") : "";
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{question.question || "Untitled question"}</span>
        <span className="task__meta">
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: STATUS_COLOR[question.status] }} />
            {question.status}
          </span>
          {dateLabel && <span className="muted fs-13">Asked {dateLabel}</span>}
          {question.answer && <span className="muted fs-13">{question.answer}</span>}
        </span>
      </span>
    </div>
  );
}
