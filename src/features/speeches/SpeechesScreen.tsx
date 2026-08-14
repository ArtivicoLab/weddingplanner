// Wedding Speeches: who's giving a toast, in what order, with draft notes —
// sorted by `order` (the run-of-show sequence), with simple up/down reorder
// (same swap-adjacent-order pattern as Wedding Party's Aisle Order). Also
// covers ceremony readings (role: "Reading") — a fifth reference product's
// "Ceremony: Readings" field maps onto the same speaker+role+notes shape as
// a reception toast, so it didn't need its own collection (see TODO.md).
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus, IconChevronUp, IconChevronDown, IconEdit, IconTrash } from "../../components/icons";
import { useSpeeches } from "../../stores/useSpeeches";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import type { Speech } from "../../lib/types";
import { SpeechSheet } from "./SpeechSheet";

export function SpeechesScreen() {
  const { items: speeches, update, remove } = useSpeeches();
  const { show } = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sorted = useMemo(() => [...speeches].sort((a, b) => a.order - b.order), [speeches]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  function move(index: number, dir: -1 | 1) {
    const other = sorted[index + dir];
    const current = sorted[index];
    if (!other) return;
    update(current.id, { order: other.order });
    update(other.id, { order: current.order });
  }

  async function handleDelete(sp: Speech) {
    const ok = await confirmDialog({
      title: `Remove ${sp.speaker || "this speech"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(sp.id);
    show({ message: "Speech removed" });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Speeches &amp; Readings</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Who's toasting or reading, in what order, with room for draft notes.</p>
        </div>
        <PageTourButton />
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-pen.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No speeches or readings lined up yet"
          sub="Add the MC, best man, maid of honor, or a ceremony reading — anyone with the floor."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first speech
          </button>
        </EmptyState>
      ) : (
        <>
          <button className="btn btn--primary btn--auto" data-tour="speeches-add" style={{ marginBottom: "var(--sp-4)" }} onClick={openAdd}>
            <IconPlus size={16} /> Add Speech
          </button>
          <div className="taskgroup__card" data-tour="speeches-list">
            {sorted.map((sp, i) => (
              <SpeechRow
                key={sp.id}
                speech={sp}
                index={i}
                canMoveUp={i > 0}
                canMoveDown={i < sorted.length - 1}
                onMoveUp={() => move(i, -1)}
                onMoveDown={() => move(i, 1)}
                onOpen={() => openEdit(sp.id)}
                onRemove={() => void handleDelete(sp)}
              />
            ))}
          </div>
        </>
      )}

      <SpeechSheet open={sheetOpen} speechId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function SpeechRow({
  speech,
  index,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onOpen,
  onRemove,
}: {
  speech: Speech;
  index: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onOpen: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="pill" style={{ marginRight: 8 }}>{index + 1}</span>
      <span className="task__body">
        <span className="task__title">{speech.speaker || "Unnamed"}</span>
        <span className="task__meta">
          {speech.role && <span className="dotchip">{speech.role}</span>}
          <span
            className="fs-13"
            style={{ color: speech.notes.trim() ? "var(--success)" : "var(--muted)" }}
          >
            {speech.notes.trim() ? "Draft started" : "No draft yet"}
          </span>
        </span>
      </span>
      <span className="row" data-tour="speeches-reorder" style={{ gap: 2 }}>
        <button
          className="icon-btn"
          aria-label={`Move ${speech.speaker || "this speech"} earlier`}
          disabled={!canMoveUp}
          onClick={(e) => {
            e.stopPropagation();
            onMoveUp();
          }}
        >
          <IconChevronUp size={16} />
        </button>
        <button
          className="icon-btn"
          aria-label={`Move ${speech.speaker || "this speech"} later`}
          disabled={!canMoveDown}
          onClick={(e) => {
            e.stopPropagation();
            onMoveDown();
          }}
        >
          <IconChevronDown size={16} />
        </button>
      </span>
      <button
        className="icon-btn"
        aria-label={`Edit ${speech.speaker || "this speech"}`}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        <IconEdit size={15} />
      </button>
      <button
        className="icon-btn"
        aria-label={`Remove ${speech.speaker || "this speech"}`}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <IconTrash size={15} />
      </button>
    </div>
  );
}
