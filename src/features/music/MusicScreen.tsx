// Music Playlist: every song, grouped by occasion (General + OCCASIONS, same
// pattern as Attire), each row showing moment/song/artist. Follows the same
// list-of-cards + BottomSheet CRUD pattern as VendorsScreen/VendorSheet.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconChevronDown, IconChevronUp, IconEdit, IconPlus, IconTrash, IconUpload } from "../../components/icons";
import { MusicNoteIcon } from "../../components/MusicNoteIcon";
import { useMusic } from "../../stores/useMusic";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { OCCASIONS, OCCASION_LABEL, type MusicItem, type Occasion } from "../../lib/types";
import { MusicSheet } from "./MusicSheet";
import { MusicCsvImportSheet } from "./MusicCsvImportSheet";

export function MusicScreen() {
  const { items, add, update, remove } = useMusic();
  const { show } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);

  const grouped = useMemo(() => {
    const m = new Map<string, MusicItem[]>();
    // Play order within each occasion group — the same sequence the
    // Dashboard's soundtrack credits roll uses.
    const sorted = [...items].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    for (const item of sorted) {
      const key = item.occasion || "";
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(item);
    }
    const order = ["", ...OCCASIONS];
    return order
      .filter((key) => m.has(key))
      .map((key) => ({
        key,
        label: key ? OCCASION_LABEL[key as Occasion] : "General",
        list: m.get(key)!,
      }));
  }, [items]);

  // Swap-adjacent within the same occasion group (same pattern as Speeches
  // and Wedding Party's Aisle Order) — a song never jumps groups on reorder.
  function move(list: MusicItem[], index: number, dir: -1 | 1) {
    const current = list[index];
    const other = list[index + dir];
    if (!current || !other) return;
    update(current.id, { order: other.order });
    update(other.id, { order: current.order });
  }

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }
  async function handleDelete(item: MusicItem) {
    const ok = await confirmDialog({
      title: `Remove "${item.song || "this song"}"?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(item.id);
    show({ message: "Song removed" });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Music</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Songs for every key moment, by occasion.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-gramophone.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No songs yet"
          sub="Add a song to start building the playlist for each moment."
        >
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" onClick={openAdd}>
              <IconPlus size={16} /> Add your first song
            </button>
            <button className="btn btn--ghost btn--auto" onClick={() => setCsvImportOpen(true)}>
              <IconUpload size={16} /> Import Songs
            </button>
          </div>
        </EmptyState>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="music-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Song
            </button>
            <button className="btn btn--ghost btn--auto" data-tour="music-import" onClick={() => setCsvImportOpen(true)}>
              <IconUpload size={16} /> Import Songs
            </button>
          </div>

          <div data-tour="music-list">
            {grouped.map(({ key, label, list }) => (
              <section key={key || "general"} className="taskgroup">
                <div className="taskgroup__head">
                  <h2>{label}</h2>
                  <span className="taskgroup__count">{list.length}</span>
                </div>
                <div className="taskgroup__card">
                  {list.map((m, i) => (
                    <MusicRow
                      key={m.id}
                      item={m}
                      position={i + 1}
                      canMoveUp={i > 0}
                      canMoveDown={i < list.length - 1}
                      onMoveUp={() => move(list, i, -1)}
                      onMoveDown={() => move(list, i, 1)}
                      onOpen={() => openEdit(m.id)}
                      onRemove={() => void handleDelete(m)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <MusicSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />

      <MusicCsvImportSheet
        open={csvImportOpen}
        onImport={(rows) => {
          // Imported songs append to the play order in file order.
          let nextOrder = items.reduce((max, m) => Math.max(max, m.order), 0);
          for (const r of rows) {
            add({
              song: r.song,
              order: ++nextOrder,
              ...(r.artist ? { artist: r.artist } : {}),
              ...(r.moment ? { moment: r.moment } : {}),
              ...(r.occasion ? { occasion: r.occasion } : {}),
              ...(r.notes ? { notes: r.notes } : {}),
            });
          }
          setCsvImportOpen(false);
          show({ message: `Imported ${rows.length} song${rows.length === 1 ? "" : "s"}.` });
        }}
        onClose={() => setCsvImportOpen(false)}
      />
    </div>
  );
}

function MusicRow({
  item,
  position,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onOpen,
  onRemove,
}: {
  item: MusicItem;
  position: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onOpen: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="pill" style={{ flex: "none" }}>{position}</span>
      <span
        aria-hidden
        style={{
          width: 32,
          height: 32,
          flex: "none",
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          background: "var(--accent-soft)",
          color: "var(--accent-text)",
        }}
      >
        <MusicNoteIcon seed={item.id} size={15} />
      </span>
      <span className="task__body">
        <span className="task__title">{item.song || "Untitled song"}</span>
        <span className="task__meta">
          {item.moment && <span className="dotchip">{item.moment}</span>}
          {item.artist && <span className="muted fs-13">{item.artist}</span>}
        </span>
      </span>
      <span className="row" data-tour="music-reorder" style={{ gap: 2 }}>
        <button
          className="icon-btn"
          aria-label={`Play ${item.song || "this song"} earlier`}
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
          aria-label={`Play ${item.song || "this song"} later`}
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
        aria-label={`Edit ${item.song || "this song"}`}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        <IconEdit size={15} />
      </button>
      <button
        className="icon-btn"
        aria-label={`Remove ${item.song || "this song"}`}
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
