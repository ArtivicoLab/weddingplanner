import { useEffect, useState } from "react";
import { useRoute } from "./router";
import { Header } from "./components/Header";
import { CornerDecor } from "./components/CornerDecor";
import { PetalFall } from "./components/PetalFall";
import { BloomingFlower } from "./components/BloomingFlower";
import { LiveTicker } from "./components/LiveTicker";
import { TabBar } from "./components/TabBar";
import { Sidebar } from "./components/Sidebar";
import { DemoBanner } from "./components/DemoBanner";
import { ReconnectBanner } from "./components/ReconnectBanner";
import { FreshSheetBanner } from "./components/FreshSheetBanner";
import { UpdatePrompt } from "./components/UpdatePrompt";
import { Toaster } from "./components/Toast";
import { ConfirmHost } from "./components/ConfirmDialog";
import { DashboardScreen } from "./features/dashboard/DashboardScreen";
import { CalendarScreen } from "./features/calendar/CalendarScreen";
import { WeddingScreen } from "./features/wedding/WeddingScreen";
import { WeddingDayGuideScreen } from "./features/weddingdayguide/WeddingDayGuideScreen";
import { VendorsScreen } from "./features/vendors/VendorsScreen";
import { VenueComparisonScreen } from "./features/venues/VenueComparisonScreen";
import { VendorComparisonScreen } from "./features/vendorComparison/VendorComparisonScreen";
import { AppointmentsScreen } from "./features/appointments/AppointmentsScreen";
import { VendorQuestionsScreen } from "./features/vendorQuestions/VendorQuestionsScreen";
import { WeddingPartyScreen } from "./features/weddingParty/WeddingPartyScreen";
import { SeatingScreen } from "./features/seating/SeatingScreen";
import { GuestsScreen } from "./features/guests/GuestsScreen";
import { RegistryScreen } from "./features/registry/RegistryScreen";
import { PartyGiftsScreen } from "./features/partyGifts/PartyGiftsScreen";
import { TasksScreen } from "./features/tasks/TasksScreen";
import { BudgetScreen } from "./features/budget/BudgetScreen";
import { ScheduleScreen } from "./features/schedule/ScheduleScreen";
import { PackingScreen } from "./features/packing/PackingScreen";
import { ShotListScreen } from "./features/shotlist/ShotListScreen";
import { MenuScreen } from "./features/menu/MenuScreen";
import { MoodboardScreen } from "./features/moodboard/MoodboardScreen";
import { DecorScreen } from "./features/decor/DecorScreen";
import { FlowersScreen } from "./features/flowers/FlowersScreen";
import { AttireScreen } from "./features/attire/AttireScreen";
import { AccommodationScreen } from "./features/accommodation/AccommodationScreen";
import { TransportationScreen } from "./features/transportation/TransportationScreen";
import { StationeryScreen } from "./features/stationery/StationeryScreen";
import { SaveTheDateScreen } from "./features/savethedate/SaveTheDateScreen";
import { MusicScreen } from "./features/music/MusicScreen";
import { SpeechesScreen } from "./features/speeches/SpeechesScreen";
import { EngagementScreen } from "./features/preWedding/EngagementScreen";
import { BridalShowerScreen } from "./features/preWedding/BridalShowerScreen";
import { BacheloretteScreen } from "./features/preWedding/BacheloretteScreen";
import { HoneymoonScreen } from "./features/honeymoon/HoneymoonScreen";
import { GiftsReceivedScreen } from "./features/giftsReceived/GiftsReceivedScreen";
import { MoreScreen } from "./features/more/MoreScreen";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import { PrivacyScreen } from "./features/privacy/PrivacyScreen";
import { CoachTour, hasSeenTour } from "./components/CoachTour";
import { useCoachTourUi, openCoachTour } from "./stores/useCoachTour";
import { bootstrap } from "./stores/bootstrap";
import { preloadGis } from "./lib/google/auth";

export default function App() {
  const route = useRoute();
  const [ready, setReady] = useState(false);
  const showTour = useCoachTourUi((s) => s.open);
  const hideTour = useCoachTourUi((s) => s.hide);

  useEffect(() => {
    bootstrap().then(() => {
      setReady(true);
      if (!hasSeenTour()) openCoachTour();
    });
    preloadGis();
  }, []);

  if (!ready) {
    return (
      <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center" }}>
        <div className="muted">Loading…</div>
      </div>
    );
  }

  return (
    <div className={`app${route === "dashboard" ? " app--dashboard" : ""}`}>
      {/* Outside .app__col on purpose: the content column is lifted above
          this layer (z-index:1), so the petals must be its sibling to stay
          behind every card and every line of text. */}
      <PetalFall />
      {/* Same sibling-of-.app__col reasoning as PetalFall: the big blooming
          rose is a fixed backdrop the content column must sit above. */}
      <BloomingFlower className="app__bloom" />
      <Sidebar active={route} />
      <div className="app__col">
        <Header />
        <DemoBanner />
        <ReconnectBanner />
        <FreshSheetBanner />
        <main className="app__main" key={route}>
          <CornerDecor />
          {route === "dashboard" && <DashboardScreen />}
          {route === "calendar" && <CalendarScreen />}
          {route === "wedding" && <WeddingScreen />}
          {route === "weddingdayguide" && <WeddingDayGuideScreen />}
          {route === "vendors" && <VendorsScreen />}
          {route === "venues" && <VenueComparisonScreen />}
          {route === "vendorcomparison" && <VendorComparisonScreen />}
          {route === "appointments" && <AppointmentsScreen />}
          {route === "vendorquestions" && <VendorQuestionsScreen />}
          {route === "weddingparty" && <WeddingPartyScreen />}
          {route === "seating" && <SeatingScreen />}
          {route === "guests" && <GuestsScreen />}
          {route === "registry" && <RegistryScreen />}
          {route === "partygifts" && <PartyGiftsScreen />}
          {route === "tasks" && <TasksScreen />}
          {route === "budget" && <BudgetScreen />}
          {route === "itinerary" && <ScheduleScreen />}
          {route === "packing" && <PackingScreen />}
          {route === "shotlist" && <ShotListScreen />}
          {route === "menu" && <MenuScreen />}
          {route === "moodboard" && <MoodboardScreen />}
          {route === "decor" && <DecorScreen />}
          {route === "flowers" && <FlowersScreen />}
          {route === "attire" && <AttireScreen />}
          {route === "accommodation" && <AccommodationScreen />}
          {route === "transportation" && <TransportationScreen />}
          {route === "stationery" && <StationeryScreen />}
          {route === "savethedate" && <SaveTheDateScreen />}
          {route === "music" && <MusicScreen />}
          {route === "speeches" && <SpeechesScreen />}
          {route === "engagement" && <EngagementScreen />}
          {route === "bridalshower" && <BridalShowerScreen />}
          {route === "bachelorette" && <BacheloretteScreen />}
          {route === "honeymoon" && <HoneymoonScreen />}
          {route === "giftsreceived" && <GiftsReceivedScreen />}
          {route === "more" && <MoreScreen />}
          {route === "settings" && <SettingsScreen />}
          {route === "privacy" && <PrivacyScreen />}
        </main>
      </div>
      <TabBar active={route} />
      <LiveTicker />
      <UpdatePrompt />
      <Toaster />
      <ConfirmHost />
      {showTour && <CoachTour onDone={hideTour} />}
    </div>
  );
}
