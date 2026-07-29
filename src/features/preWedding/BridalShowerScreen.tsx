import { IconBridalShower } from "../../components/icons";
import { OccasionPlannerScreen } from "./OccasionPlannerScreen";

export function BridalShowerScreen() {
  return (
    <OccasionPlannerScreen
      occasion="BridalShower"
      title="Bridal Shower"
      subtitle="The party, its guests, tasks, and budget, in one place."
      icon={<IconBridalShower size={22} />}
    />
  );
}
