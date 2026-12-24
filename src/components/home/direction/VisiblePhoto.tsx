/** Декоративный кадр без текста поверх. В шапке на телефоне скрыт: там
 *  это же фото стоит фоном (globals.css, data-phone-photo). */
export default function VisiblePhoto({ photo }: { photo: { src: string; position?: string } }) {
  return (
    <div className="visible-photo mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#111116]">
      <img
        src={photo.src}
        alt=""
        aria-hidden="true"
        className="aspect-[16/9] w-full object-cover"
        style={{ objectPosition: photo.position ?? "center" }}
      />
    </div>
  );
}
