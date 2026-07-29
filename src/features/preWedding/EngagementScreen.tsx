import { IconEngagement } from "../../components/icons";
import { OccasionPlannerScreen } from "./OccasionPlannerScreen";

export function EngagementScreen() {
  return (
    <OccasionPlannerScreen
      occasion="Engagement"
      title="Engagement"
      subtitle="The party, its guests, tasks, and budget, in one place."
      icon={<IconEngagement size={22} />}
    />
  );
}
