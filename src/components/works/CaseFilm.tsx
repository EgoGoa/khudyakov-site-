"use client";

import { useEffect, useState } from "react";
import { pageParams, trackGoal } from "@/lib/ym";

/** Фильм кейса: до нажатия — лёгкий кадр, плеер YouTube грузится по клику. */
export default function CaseFilm({ id, poster, title }: { id: string; poster: string; title: string }) {
  const [on, setOn] = useState(false);
  // Цель Метрики: открыли страницу кейса.
  useEffect(() => trackGoal("case_open", { case: id, ...pageParams() }), [id]);
  return (
    <div className="case-film">
      {on ? (
        <iframe
          src={`https://www.youtube.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setOn(true)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt="" width={1280} height={720} fetchPriority="high" />
          <span className="case-film-play">
            <span aria-hidden="true">▶</span>
            Смотреть фильм
          </span>
        </button>
      )}
    </div>
  );
}
