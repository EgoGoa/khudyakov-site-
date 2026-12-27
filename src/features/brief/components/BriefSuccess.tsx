"use client";

import { Link } from "@/i18n/navigation";

export default function BriefSuccess({ home }: { home: string }) {
  return (
    <div className="text-center" role="status">
      <h2 className="font-display text-[1.8rem] uppercase leading-tight text-white sm:text-5xl">
        Спасибо! <span className="hb-grad-text">Бриф получен</span>
      </h2>
      <p className="mx-auto mt-5 max-w-md text-base font-semibold text-white">
        Свяжемся с вами в течение рабочего дня
      </p>
      <p className="mx-auto mt-2 max-w-md text-base text-white/85">
        Продюсер изучит ответы и вернётся с вопросами или сметой.
      </p>
      <Link href={home} className="hb-btn mt-8 inline-flex">
        Вернуться к услугам
      </Link>
    </div>
  );
}
