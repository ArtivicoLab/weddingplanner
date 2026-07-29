import { createCrud } from "./crud";
import type { Task } from "../lib/types";

export const useTasks = createCrud<Task>("tasks", () => ({
  task: "",
  priority: "Medium",
  status: "NotStarted",
  dueDate: "",
  assignedTo: "",
  occasion: "",
  notes: "",
}));
