// Clean, simple icon set via lucide-react (bundled — works offline, no CDN).
// We alias to app-specific names so screens read clearly and we can swap sets
// in one place. Also exposes a registry for user-pickable icons (Event Status).
import {
  Home,
  CalendarDays,
  Ticket,
  ListChecks,
  Wallet,
  LayoutGrid,
  Plus,
  Check,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  X,
  Bell,
  Settings,
  Trash2,
  Pencil,
  ArrowRight,
  Sun,
  Moon,
  Minus,
  Compass,
  Tag,
  Link2,
  Lock,
  LockOpen,
  Repeat,
  ArrowLeftRight,
  MapPin,
  Users,
  Users2,
  Search,
  TrendingUp,
  FileClock,
  BadgeCheck,
  Zap,
  CheckCircle2,
  XCircle,
  Circle,
  PlayCircle,
  PauseCircle,
  Eye,
  CircleDollarSign,
  Receipt,
  ClipboardList,
  Filter,
  Armchair,
  Move,
  Sparkles,
  Store,
  Building2,
  Star,
  Phone,
  Mail,
  Globe,
  Crown,
  Gift,
  Package,
  Scroll,
  Send,
  Palette,
  Lamp,
  Flower2,
  Shirt,
  BedDouble,
  Car,
  ListOrdered,
  Music,
  Luggage,
  Camera,
  UtensilsCrossed,
  BookOpen,
  CalendarCheck,
  HelpCircle,
  Sparkle,
  Umbrella,
  PartyPopper,
  Plane,
  Mailbox,
  GitCompare,
  ShieldAlert,
  Mic,
  MicVocal,
  Disc3,
  Headphones,
  Music2,
  Music4,
  Piano,
  Guitar,
  Radio,
  AudioLines,
  Martini,
  Cake,
  Utensils,
  DoorOpen,
  LogIn,
  LogOut,
  Bath,
  Plug,
  Upload,
  Copy,
  GripHorizontal,
  ExternalLink,
  Download,
  Printer,
  FileText,
  ClipboardPaste,
  type LucideIcon,
} from "lucide-react";

// ---- Navigation / UI ----
export const IconHome = Home;
export const IconCalendar = CalendarDays;
export const IconEvents = Ticket;
export const IconTasks = ListChecks;
export const IconBudget = Wallet;
export const IconGrid = LayoutGrid;
export const IconPlus = Plus;
export const IconCheck = Check;
export const IconChevron = ChevronRight;
export const IconChevronLeft = ChevronLeft;
export const IconChevronUp = ChevronUp;
export const IconChevronDown = ChevronDown;
export const IconClose = X;
export const IconBell = Bell;
export const IconSettings = Settings;
export const IconLink = Link2;
export const IconLock = Lock;
export const IconUnlock = LockOpen;
export const IconCompass = Compass;
export const IconTag = Tag;
export const IconTrash = Trash2;
export const IconUpload = Upload;
export const IconCopy = Copy;
export const IconDownload = Download;
export const IconPrint = Printer;
export const IconFileText = FileText;
export const IconPaste = ClipboardPaste;
export const IconExternalLink = ExternalLink;
export const IconGrip = GripHorizontal;
export const IconEdit = Pencil;
export const IconArrowRight = ArrowRight;
export const IconSun = Sun;
export const IconMoon = Moon;
export const IconMinus = Minus;
export const IconRepeat = Repeat;
export const IconPin = MapPin;
export const IconOwners = Users;
export const IconGuests = Users;
export const IconSearch = Search;
export const IconDollar = CircleDollarSign;
export const IconReceipt = Receipt;
export const IconClipboard = ClipboardList;
export const IconFilter = Filter;
export const IconSeat = Armchair;
export const IconMove = Move;
export const IconSwap = ArrowLeftRight;
// Deliberately not a literal heart — see CLAUDE.md's Design section ("no
// literal hearts anywhere in the UI", inherited unchanged from TrackerF).
export const IconWedding = Sparkles;
export const IconVendors = Store;
export const IconVenue = Building2;
export const IconWeddingParty = Users2;
export const IconStar = Star;
export const IconPhone = Phone;
export const IconMail = Mail;
export const IconWebsite = Globe;
export const IconWinner = Crown;
export const IconRegistry = Gift;
export const IconGiftGiven = Gift;
export const IconPartyGifts = Package;
export const IconStationery = Scroll;
export const IconSaveTheDate = Send;
export const IconMoodboard = Palette;
export const IconDecor = Lamp;
export const IconFlowers = Flower2;
export const IconAttire = Shirt;
export const IconAccommodation = BedDouble;
export const IconTransportation = Car;
export const IconSchedule = ListOrdered;
export const IconMusic = Music;
export const IconPacking = Luggage;
export const IconShotList = Camera;
export const IconMenu = UtensilsCrossed;
export const IconWeddingDayGuide = BookOpen;
export const IconAppointments = CalendarCheck;
export const IconVendorQuestions = HelpCircle;
export const IconEngagement = Sparkle;
export const IconBridalShower = Umbrella;
export const IconBachelorette = PartyPopper;
export const IconHoneymoon = Plane;
export const IconGiftsReceived = Mailbox;
export const IconVendorComparison = GitCompare;
export const IconEmergency = ShieldAlert;
export const IconSpeeches = Mic;

// ---- Music: a small varied family for song rows/credits (MUSIC_NOTE_ICONS
// in lib/ui-space picks one per song, hashed by id, so a playlist reads as a
// mix of notes/instruments instead of one repeated glyph) ----
export const IconMusicNote2 = Music2;
export const IconMusicNote4 = Music4;
export const IconVinyl = Disc3;
export const IconMicVocal = MicVocal;
export const IconPiano = Piano;
export const IconGuitar = Guitar;
export const IconRadio = Radio;
export const IconAudioLines = AudioLines;

// ---- Seating: Floor Plan Elements (non-seating landmarks) ----
export const IconDanceFloor = Disc3;
export const IconDjBooth = Headphones;
export const IconBar = Martini;
export const IconCakeTable = Cake;
export const IconBuffetTable = Utensils;
export const IconWelcomeTable = DoorOpen;
export const IconGiftTable = Gift;
export const IconEntrance = LogIn;
export const IconRestroom = Bath;
export const IconFireExit = LogOut;
export const IconOutlet = Plug;
export const IconFloorPlanOther = MapPin;

// ---- Event/Task status icons ----
export const IconPlayCircle = PlayCircle;
export const IconPauseCircle = PauseCircle;

// ---- Registry for user-pickable icons (Event Status Setup list) ----
export const NAMED_ICONS: Record<string, LucideIcon> = {
  "trending-up": TrendingUp,
  "file-clock": FileClock,
  "badge-check": BadgeCheck,
  zap: Zap,
  "check-circle-2": CheckCircle2,
  "x-circle": XCircle,
  circle: Circle,
  "play-circle": PlayCircle,
  "pause-circle": PauseCircle,
  eye: Eye,
  star: Sun,
};

export const PICKABLE_ICON_NAMES = Object.keys(NAMED_ICONS);

export function Icon({ name, ...p }: { name: string } & React.ComponentProps<LucideIcon>) {
  const Cmp = NAMED_ICONS[name] ?? Circle;
  return <Cmp {...p} />;
}
