// Add/edit sheet for a single VendorQuestion. vendorId is required — this
// collection always ties to a vendor, unlike Appointment's optional FK.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { useVendorQuestions } from "../../stores/useVendorQuestions";
import { useVendors } from "../../stores/useVendors";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { VENDOR_QUESTION_STATUSES, type VendorQuestionStatus } from "../../lib/types";

interface Props {
  open: boolean;
  questionId: string | null;
  onClose: () => void;
}

export function VendorQuestionsSheet({ open, questionId, onClose }: Props) {
  const { items, add, update, remove } = useVendorQuestions();
  const { items: vendors } = useVendors();
  const { show } = useToast();

  const editing = useMemo(
    () => (questionId ? items.find((q) => q.id === questionId) ?? null : null),
    [questionId, items]
  );

  const [vendorId, setVendorId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [dateAsked, setDateAsked] = useState("");
  const [status, setStatus] = useState<VendorQuestionStatus>("Open");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setVendorId(editing.vendorId);
      setQuestion(editing.question);
      setAnswer(editing.answer);
      setDateAsked(editing.dateAsked);
      setStatus(editing.status);
    } else {
      setVendorId(vendors[0]?.id ?? "");
      setQuestion("");
      setAnswer("");
      setDateAsked("");
      setStatus("Open");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, questionId]);

  const canSave = question.trim() !== "" && vendorId !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      vendorId,
      question: question.trim(),
      answer,
      dateAsked,
      status,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Remove this question?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Question removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Question" : "Add Question"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="vq-vendor">Vendor</label>
        <select id="vq-vendor" className="select" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
          <option value="" disabled>Select a vendor…</option>
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>{v.name || "Unnamed vendor"}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="vq-question">Question</label>
        <textarea id="vq-question" className="textarea" autoFocus value={question} onChange={(e) => setQuestion(e.target.value)} />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="vq-answer">Answer</label>
        <textarea id="vq-answer" className="textarea" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Fill in once they respond" />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="vq-date">Date asked</label>
          <input id="vq-date" type="date" className="input" value={dateAsked} onChange={(e) => setDateAsked(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="vq-status">Status</label>
          <select id="vq-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as VendorQuestionStatus)}>
            {VENDOR_QUESTION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Question"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Question</button>
      )}
    </BottomSheet>
  );
}
