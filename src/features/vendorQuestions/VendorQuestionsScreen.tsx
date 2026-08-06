// Vendor Questions: questions asked of a vendor, with the vendor's answer
// logged once it comes back. Always tied to a vendor, so grouped by vendor
// (mirroring VendorsScreen's category grouping), with an Open/Answered filter.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { Checkbox } from "../../components/Checkbox";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconVendorQuestions, IconPlus, IconEdit, IconTrash, IconCheck } from "../../components/icons";
import { useVendorQuestions } from "../../stores/useVendorQuestions";
import { useVendors } from "../../stores/useVendors";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { fromISO, format, isValidISO } from "../../lib/dates";
import { VENDOR_QUESTION_STATUSES, type VendorQuestion, type VendorQuestionStatus } from "../../lib/types";
import { VendorQuestionsSheet } from "./VendorQuestionsSheet";

const STATUS_COLOR: Record<VendorQuestionStatus, string> = {
  Open: "var(--warn)",
  Answered: "var(--success)",
};

export function VendorQuestionsScreen() {
  const { items: questions, remove: removeQuestion } = useVendorQuestions();
  const { items: vendors } = useVendors();
  const { show } = useToast();

  const [statusFilter, setStatusFilter] = useState<VendorQuestionStatus | "">("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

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

  function exitSelectMode() {
    setSelectMode(false);
    setSelectedIds(new Set());
  }
  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const allFilteredSelected = filtered.length > 0 && filtered.every((q) => selectedIds.has(q.id));
  function toggleSelectAll() {
    setSelectedIds(allFilteredSelected ? new Set() : new Set(filtered.map((q) => q.id)));
  }

  async function handleRemove(question: VendorQuestion) {
    const ok = await confirmDialog({
      title: "Remove this question?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    removeQuestion(question.id);
    show({ message: "Question removed" });
  }

  async function handleBulkRemove() {
    const n = selectedIds.size;
    if (n === 0) return;
    const ok = await confirmDialog({
      title: `Remove ${n} question${n === 1 ? "" : "s"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    for (const id of selectedIds) removeQuestion(id);
    show({ message: `${n} question${n === 1 ? "" : "s"} removed` });
    exitSelectMode();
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
          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap", alignItems: "center" }}>
            {selectMode ? (
              <>
                <span className="muted fs-13" style={{ fontWeight: 600 }}>{selectedIds.size} selected</span>
                <button className="btn btn--ghost btn--auto" onClick={toggleSelectAll}>
                  {allFilteredSelected ? "Clear all" : "Select all"}
                </button>
                <button className="btn btn--danger btn--auto" onClick={() => void handleBulkRemove()} disabled={selectedIds.size === 0}>
                  <IconTrash size={16} /> Delete Selected
                </button>
                <button className="btn btn--ghost btn--auto" onClick={exitSelectMode}>Done</button>
              </>
            ) : (
              <>
                <button className="btn btn--primary btn--auto" data-tour="vendorquestions-add" onClick={openAdd} disabled={vendors.length === 0}>
                  <IconPlus size={16} /> Add Question
                </button>
                <button className="btn btn--ghost btn--auto" onClick={() => setSelectMode(true)}>
                  <IconCheck size={16} /> Select
                </button>
              </>
            )}
          </div>

          <FilterPanel activeCount={statusFilter ? 1 : 0} dataTour="vendorquestions-filters">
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
                      <QuestionRow
                        key={q.id}
                        question={q}
                        selectMode={selectMode}
                        selected={selectedIds.has(q.id)}
                        onOpen={() => openEdit(q.id)}
                        onToggleSelect={() => toggleSelected(q.id)}
                        onRemove={() => void handleRemove(q)}
                      />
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

function QuestionRow({
  question,
  selectMode,
  selected,
  onOpen,
  onToggleSelect,
  onRemove,
}: {
  question: VendorQuestion;
  selectMode: boolean;
  selected: boolean;
  onOpen: () => void;
  onToggleSelect: () => void;
  onRemove: () => void;
}) {
  const dateLabel = question.dateAsked && isValidISO(question.dateAsked) ? format(fromISO(question.dateAsked), "MMM d, yyyy") : "";
  const handleClick = selectMode ? onToggleSelect : onOpen;
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={handleClick} onKeyDown={onActivateKey(handleClick)}>
      {selectMode && (
        <span onClick={(e) => e.stopPropagation()}>
          <Checkbox checked={selected} onChange={onToggleSelect} label={`Select question: ${question.question || "Untitled question"}`} />
        </span>
      )}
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
      {!selectMode && (
        <>
          <button
            className="icon-btn"
            aria-label="Edit question"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            <IconEdit size={15} />
          </button>
          <button
            className="icon-btn"
            aria-label="Remove question"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
          >
            <IconTrash size={15} />
          </button>
        </>
      )}
    </div>
  );
}
