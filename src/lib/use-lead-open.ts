import { useEffect } from "react";
import { pageParams, trackGoal } from "@/lib/ym";

/** Цель Метрики lead_open: открыли окно связи. `form` — какое именно окно;
 *  имя, контакт и текст сюда не попадают. */
export function useLeadOpen(open: boolean, form: string) {
  useEffect(() => {
    if (open) trackGoal("lead_open", { form, ...pageParams() });
  }, [open, form]);
}
