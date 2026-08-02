// Itinerary & Activities: a Segmented toggle for `kind` (Itinerary vs.
// Activities — merges what the source spec tracks as two tabs into one
// collection, see ScheduleItem's doc comment in types.ts), plus an occasion
// filter chip row (General + OCCASIONS, same pattern as Attire/Music). List
// sorted by `time` within the active kind+occasion filter.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { Segmented } from "../../components/Segmented";
import { IconSchedule, IconPlus } from "../../components/icons";
import { useSchedule } from "../../stores/useSchedule";
import { onActivateKey } from "../../lib/a11y";
import { formatTimeOfDay } from "../../lib/dates";
import { OCCASIONS, OCCASION_LABEL, type Occasion, type ScheduleItem, type ScheduleKind } from "../../lib/types";
import { ScheduleSheet } from "./ScheduleSheet";

export function ScheduleScreen() {
  const { items } = useSchedule();

  const [kind, setKind] = useState<ScheduleKind>("Itinerary");
  const [occasionFilter, setOccasionFilter] = useState<Occasion | "" | "__all">("__all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const kindItems = useMemo(() => items.filter((i) => i.kind === kind), [items, kind]);

  const filtered = useMemo(
    () => (occasionFilter === "__all" ? kindItems : kindItems.filter((i) => i.occasion === occasionFilter)),
    [kindItems, occasionFilter]
  );

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => (a.time || "").localeCompare(b.time || "")),
    [filtered]
  );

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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Itinerary &amp; Activities</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>The day-of run-of-show, and guest entertainment.</p>
        </div>
        <PageTourButton />
      </div>

      <div className="field" data-tour="schedule-kind">
        <label className="field__label">Type</label>
        <Segmented
          options={[
            { value: "Itinerary", label: "Itinerary" },
            { value: "Activity", label: "Activities" },
          ]}
          value={kind}
          onChange={setKind}
        />
      </div>

      <FilterPanel activeCount={occasionFilter !== "__all" ? 1 : 0} dataTour="schedule-filters">
        <div className="field" style={{ marginBottom: 0 }}>
          <div className="field__label">Occasion</div>
          <ChipRow>
            <Chip active={occasionFilter === "__all"} onClick={() => setOccasionFilter("__all")}>All</Chip>
            <Chip active={occasionFilter === ""} onClick={() => setOccasionFilter((f) => (f === "" ? "__all" : ""))}>General</Chip>
            {OCCASIONS.map((o) => (
              <Chip key={o} active={occasionFilter === o} onClick={() => setOccasionFilter((f) => (f === o ? "__all" : o))}>
                {OCCASION_LABEL[o]}
              </Chip>
            ))}
          </ChipRow>
        </div>
      </FilterPanel>

      <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
        <button className="btn btn--primary btn--auto" data-tour="schedule-add" onClick={openAdd}>
          <IconPlus size={16} /> Add {kind === "Itinerary" ? "Itinerary Item" : "Activity"}
        </button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<IconSchedule size={28} />}
          title={kind === "Itinerary" ? "No itinerary items yet" : "No activities yet"}
          sub={
            kind === "Itinerary"
              ? "Add the run-of-show for this occasion."
              : "Add guest entertainment for this occasion."
          }
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>Add {kind === "Itinerary" ? "Itinerary Item" : "Activity"}</button>
        </EmptyState>
      ) : (
        <div className="taskgroup__card" data-tour="schedule-list">
          {sorted.map((item) => (
            <ScheduleRow key={item.id} item={item} onOpen={() => openEdit(item.id)} />
          ))}
        </div>
      )}

      <ScheduleSheet open={sheetOpen} itemId={editId} defaultKind={kind} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function ScheduleRow({ item, onOpen }: { item: ScheduleItem; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{item.title || "Untitled"}</span>
        <span className="task__meta">
          {item.location && <span className="dotchip">{item.location}</span>}
          {item.personInCharge && <span className="muted fs-13">{item.personInCharge}</span>}
        </span>
      </span>
      {item.time && <span className="muted fs-13" style={{ flex: "none" }}>{formatTimeOfDay(item.time)}</span>}
    </div>
  );
}
