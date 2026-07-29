// Music Playlist: every song, grouped by occasion (General + OCCASIONS, same
// pattern as Attire), each row showing moment/song/artist. Follows the same
// list-of-cards + BottomSheet CRUD pattern as VendorsScreen/VendorSheet.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { useMusic } from "../../stores/useMusic";
import { onActivateKey } from "../../lib/a11y";
import { OCCASIONS, OCCASION_LABEL, type MusicItem, type Occasion } from "../../lib/types";
import { MusicSheet } from "./MusicSheet";

export function MusicScreen() {
  const { items } = useMusic();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const m = new Map<string, MusicItem[]>();
    for (const item of items) {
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
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first song
          </button>
        </EmptyState>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="music-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Song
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
                  {list.map((m) => (
                    <MusicRow key={m.id} item={m} onOpen={() => openEdit(m.id)} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <MusicSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function MusicRow({ item, onOpen }: { item: MusicItem; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{item.song || "Untitled song"}</span>
        <span className="task__meta">
          {item.moment && <span className="dotchip">{item.moment}</span>}
          {item.artist && <span className="muted fs-13">{item.artist}</span>}
        </span>
      </span>
    </div>
  );
}
