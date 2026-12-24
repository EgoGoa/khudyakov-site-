"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trackGoal } from "@/lib/ym";
import type { Answer, Answers, BriefConfig } from "../types";
import { canProceed, inShort, isFilled, storageKey, visibleSteps } from "../lib/logic";

export type Stage = "intro" | "steps" | "review" | "success";

/** short — короткий бриф; full — все вопросы подряд; extra — короткий уже
 *  пройден, клиент добавляет подробности. */
export type Flow = "short" | "full" | "extra";

type Saved = { answers: Answers; stepId: string | null; flow?: Flow };

/** Черновики, сохранённые до короткого брифа, поля flow не имеют: если в них
 *  есть вопросы вне короткого списка, продолжаем полный бриф. */
function savedFlow(config: BriefConfig, s: Saved): Flow {
  if (s.flow === "short" || s.flow === "full" || s.flow === "extra") return s.flow;
  const ids = [...Object.keys(s.answers), ...(s.stepId ? [s.stepId] : [])];
  return ids.every((id) => inShort(config, id)) ? "short" : "full";
}

function readSaved(id: string): Saved | null {
  try {
    const raw = localStorage.getItem(storageKey(id));
    if (!raw) return null;
    const s = JSON.parse(raw) as Saved;
    if (s && typeof s === "object" && s.answers && Object.keys(s.answers).length) return s;
  } catch {
    /* localStorage недоступен или данные битые — начинаем с нуля */
  }
  return null;
}

function stepsOf(config: BriefConfig, answers: Answers, flow: Flow) {
  const all = visibleSteps(config, answers);
  if (flow === "full") return all;
  return all.filter((s) => inShort(config, s.id) === (flow === "short"));
}

export function useBriefState(config: BriefConfig) {
  const [stage, setStage] = useState<Stage>("intro");
  const [answers, setAnswers] = useState<Answers>({});
  const [stepId, setStepId] = useState<string | null>(null);
  const [flow, setFlow] = useState<Flow>("short");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [fromReview, setFromReview] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage недоступен при SSR: чтение только после монтирования
    setSaved(readSaved(config.id));
  }, [config.id]);

  const all = useMemo(() => visibleSteps(config, answers), [config, answers]);
  // Шаги, по которым ходят «Дальше» и «Назад» в текущем режиме.
  const visible = useMemo(() => stepsOf(config, answers, flow), [config, answers, flow]);
  const index = Math.max(0, visible.findIndex((s) => s.id === stepId));
  const step = all.find((s) => s.id === stepId) ?? visible[index];
  // Экран проверки и письмо: короткий бриф плюс всё, на что клиент ответил.
  const summary = useMemo(
    () => all.filter((s) => flow === "full" || inShort(config, s.id) || isFilled(s, answers[s.id])),
    [all, flow, config, answers]
  );
  const extraLeft = useMemo(
    () => all.filter((s) => !inShort(config, s.id) && !isFilled(s, answers[s.id])),
    [all, config, answers]
  );

  const persist = useCallback(
    (nextAnswers: Answers, nextStepId: string | null, nextFlow: Flow) => {
      try {
        localStorage.setItem(storageKey(config.id), JSON.stringify({ answers: nextAnswers, stepId: nextStepId, flow: nextFlow }));
      } catch {
        /* без localStorage бриф тоже работает */
      }
    },
    [config.id]
  );

  const goTo = useCallback(
    (id: string, nextFlow: Flow = flow) => {
      setFlow(nextFlow);
      setStepId(id);
      setStage("steps");
      persist(answers, id, nextFlow);
      const n = stepsOf(config, answers, nextFlow).findIndex((s) => s.id === id) + 1;
      if (n > 0) trackGoal(`brief_step_${n}`, { briefId: config.id });
    },
    [answers, config, flow, persist]
  );

  const start = useCallback((mode: Flow = "short") => {
    if (!started.current) {
      started.current = true;
      trackGoal("brief_start", { briefId: config.id });
    }
    goTo(stepsOf(config, answers, mode)[0].id, mode);
  }, [answers, config, goTo]);

  /** С экрана проверки — к вопросам расширенного брифа. */
  const startExtra = useCallback(() => {
    if (extraLeft[0]) goTo(extraLeft[0].id, "extra");
  }, [extraLeft, goTo]);

  const resume = useCallback(() => {
    if (!saved) return;
    started.current = true;
    setAnswers(saved.answers);
    const mode = savedFlow(config, saved);
    const vis = stepsOf(config, saved.answers, mode);
    setFlow(mode);
    const id = vis.find((s) => s.id === saved.stepId)?.id ?? vis[0].id;
    setStepId(id);
    setStage("steps");
  }, [saved, config]);

  const restart = useCallback(() => {
    try {
      localStorage.removeItem(storageKey(config.id));
    } catch {
      /* нечего чистить */
    }
    setSaved(null);
    setAnswers({});
  }, [config.id]);

  const setAnswer = useCallback(
    (id: string, patch: Partial<Answer>) => {
      setAnswers((prev) => {
        const next = { ...prev, [id]: { ...prev[id], ...patch } };
        persist(next, stepId, flow);
        return next;
      });
    },
    [flow, persist, stepId]
  );

  const next = useCallback(() => {
    if (!step) return;
    if (fromReview) {
      setFromReview(false);
      setStage("review");
      return;
    }
    const nxt = visible[index + 1];
    if (nxt) goTo(nxt.id);
    else setStage("review");
  }, [step, fromReview, visible, index, goTo]);

  const back = useCallback(() => {
    if (fromReview) {
      setFromReview(false);
      setStage("review");
      return;
    }
    if (index > 0) goTo(visible[index - 1].id);
    else setStage(flow === "extra" ? "review" : "intro");
  }, [flow, fromReview, index, visible, goTo]);

  const edit = useCallback(
    (id: string) => {
      setFromReview(true);
      goTo(id);
    },
    [goTo]
  );

  const finish = useCallback(() => {
    try {
      localStorage.removeItem(storageKey(config.id));
    } catch {
      /* нечего чистить */
    }
    trackGoal("brief_submit", { briefId: config.id });
    setStage("success");
  }, [config.id]);

  // Номер шага, на котором остановился черновик, — в его же режиме.
  const savedIndex = useMemo(
    () => (saved ? stepsOf(config, saved.answers, savedFlow(config, saved)).findIndex((s) => s.id === saved.stepId) : -1),
    [config, saved]
  );

  return {
    stage,
    setStage,
    answers,
    flow,
    visible,
    summary,
    extraLeft: extraLeft.length,
    savedIndex,
    index,
    step,
    saved,
    fromReview,
    canNext: step ? canProceed(step, answers[step.id]) : false,
    start,
    startExtra,
    resume,
    restart,
    setAnswer,
    next,
    back,
    edit,
    finish,
  };
}
