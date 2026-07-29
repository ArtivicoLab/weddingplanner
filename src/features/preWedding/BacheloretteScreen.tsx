import { IconBachelorette } from "../../components/icons";
import { OccasionPlannerScreen } from "./OccasionPlannerScreen";

export function BacheloretteScreen() {
  return (
    <OccasionPlannerScreen
      occasion="Bachelorette"
      title="Bachelor(ette)"
      subtitle="The party, its guests, tasks, and budget, in one place."
      icon={<IconBachelorette size={22} />}
    />
  );
}
