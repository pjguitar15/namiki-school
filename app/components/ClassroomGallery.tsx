"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { LuArrowUpRight, LuPlay, LuX } from "react-icons/lu";

import { useLanguage } from "../providers/LanguageProvider";
import Container from "./Container";
import styles from "./ClassroomGallery.module.css";

const directory = "/assets/classroom-gallery";
const videos = Array.from({ length: 19 }, (_, index) =>
  String(index + 1).padStart(2, "0"),
);

const highlights = [
  { number: "19", title: { en: "Shadow matching", ja: "影合わせ" } },
  { number: "14", title: { en: "Arts and crafts", ja: "工作の時間" } },
  { number: "05", title: { en: "Outdoor play", ja: "外遊び" } },
  { number: "13", title: { en: "Drawing time", ja: "お絵かき" } },
  { number: "08", title: { en: "Paper crafts", ja: "紙工作" } },
  { number: "17", title: { en: "Picture cards", ja: "絵カード" } },
  { number: "03", title: { en: "Sand play", ja: "砂遊び" } },
];

const copy = {
  en: {
    title: "Inside the classroom",
    description: "Watch clips from Namiki English School.",
    intro: "A look at what children make, try and discover at Namiki.",
    link: "View all videos",
    galleryTitle: "Classroom videos and photos",
    video: "Classroom video",
    photo: "Classroom photo",
    close: "Close video",
    pause: "Pause previews",
    resume: "Resume previews",
    fallback: "Download this video",
  },
  ja: {
    title: "教室の様子",
    description: "並木英会話スクールの教室の様子を動画でご覧いただけます。",
    intro: "工作や遊びを通して、子どもたちが挑戦し、発見する様子をご紹介します。",
    link: "すべての動画を見る",
    galleryTitle: "教室の動画と写真",
    video: "教室の動画",
    photo: "教室の写真",
    close: "動画を閉じる",
    pause: "プレビューを一時停止",
    resume: "プレビューを再開",
    fallback: "動画をダウンロード",
  },
};

export default function ClassroomGallery({ featured = false }: { featured?: boolean }) {
  const { href, language } = useLanguage();
  const labels = copy[language];
  const videoTitle = (number: string) =>
    highlights.find((clip) => clip.number === number)?.title[language] ??
    `${labels.video} ${number}`;
  const dialogTitle = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const drag = useRef<{ id: number; startX: number; scrollLeft: number; moved: boolean } | null>(null);
  const resumeRailAt = useRef(0);
  const [paused, setPaused] = useState(false);
  const [closing, setClosing] = useState(false);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  useEffect(() => {
    const viewport = rail.current;
    const firstGroup = viewport?.firstElementChild;
    if (!viewport || !firstGroup) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const previews = Array.from(viewport.querySelectorAll("video"));
    const visible = new Set<HTMLVideoElement>();
    const updatePlayback = () => {
      for (const clip of previews) {
        if (!paused && !activeVideo && !preference.matches && visible.has(clip) && !document.hidden) {
          void clip.play().catch(() => {});
        } else {
          clip.pause();
        }
      }
    };
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const clip = target as HTMLVideoElement;
        if (isIntersecting) visible.add(clip);
        else visible.delete(clip);
      }
      updatePlayback();
    });
    previews.forEach((clip) => observer.observe(clip));
    preference.addEventListener("change", updatePlayback);
    document.addEventListener("visibilitychange", updatePlayback);

    let frame = 0;
    let previous = 0;
    let remainder = 0;
    const advance = (now: number) => {
      if (previous && !paused && !activeVideo && !preference.matches &&
          visible.size > 0 && now >= resumeRailAt.current &&
          !drag.current && !viewport.querySelector(":focus-visible")) {
        remainder += Math.min(now - previous, 40) * 0.05;
        const pixels = Math.floor(remainder);
        if (pixels > 0) {
          const width = firstGroup.getBoundingClientRect().width;
          if (width > 0) viewport.scrollLeft = (viewport.scrollLeft + pixels) % width;
          remainder -= pixels;
        }
      }
      previous = now;
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      preference.removeEventListener("change", updatePlayback);
      document.removeEventListener("visibilitychange", updatePlayback);
      previews.forEach((clip) => clip.pause());
    };
  }, [activeVideo, paused]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.pointerType !== "mouse") {
      resumeRailAt.current = Number.POSITIVE_INFINITY;
      return;
    }
    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
      moved: false,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;

    const distance = event.clientX - gesture.startX;
    if (!gesture.moved && Math.abs(distance) < 6) return;
    if (!gesture.moved) {
      gesture.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "true";
    }
    event.currentTarget.scrollLeft = gesture.scrollLeft - distance;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    resumeRailAt.current = performance.now() + 1500;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  const openVideo = (number: string) => {
    setActiveVideo(number);
    dialog.current?.showModal();
  };

  const closeVideo = () => {
    player.current?.pause();
    setClosing(true);
  };

  function renderGalleryClip(number: string) {
    return (
      <button
        type="button"
        className="group block w-full rounded-xl text-start text-[#233b31] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
        aria-haspopup="dialog"
        onClick={() => openVideo(number)}
      >
        <span className="relative block aspect-[9/16] overflow-hidden rounded-xl bg-[#21392f]">
          <Image
            src={`${directory}/video-${number}.jpg`}
            alt=""
            fill
            sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 20vw"
            className="object-contain"
          />
          <span className="absolute bottom-3 left-3 grid size-9 place-items-center rounded-full bg-white text-[#233b31] transition-colors group-hover:bg-[#ffe6b8]">
            <LuPlay aria-hidden="true" className="size-4 fill-current" />
          </span>
        </span>
        <span className="mt-2.5 block text-sm font-semibold">{videoTitle(number)}</span>
      </button>
    );
  }

  return (
    <div className={featured ? "bg-[#f7f5ed]" : undefined}>
      <Container
        id="classroom-gallery"
        className={featured
          ? "scroll-mt-24 py-12 md:py-20"
          : "scroll-mt-24 py-10 md:py-16"}
      >
        {featured ? (
          <>
            <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-10 gap-y-5">
              <div>
                <h2 className="font-serif text-[clamp(2.65rem,5vw,4.5rem)] leading-none tracking-[-0.04em] text-[#233b31]">
                  {labels.title}
                </h2>
                <p className="mt-3 text-[#43574d]">{labels.intro}</p>
              </div>
              <Link
                className="inline-flex items-center gap-2 font-semibold text-[#233b31] underline decoration-[#8d9e90] underline-offset-4 hover:decoration-current"
                href={href("/classroom-videos")}
              >
                {labels.link}
                <LuArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
            <div
              ref={rail}
              className={`mt-7 flex overflow-x-auto px-1 pb-2 ${styles.rail}`}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
              onPointerLeave={(event) => {
                if (drag.current?.id === event.pointerId && !drag.current.moved) {
                  drag.current = null;
                }
              }}
              onScroll={() => {
                if (resumeRailAt.current > performance.now()) {
                  resumeRailAt.current = Math.max(resumeRailAt.current, performance.now() + 1500);
                }
              }}
              onDragStart={(event) => event.preventDefault()}
            >
              {[false, true].map((duplicate) => (
                <ul key={String(duplicate)} aria-hidden={duplicate || undefined} className={styles.reel}>
                  {highlights.map(({ number }, index) => (
                    <li key={number} className={styles.reelItem} data-slot={index}>
                      <button
                        type="button"
                        tabIndex={duplicate ? -1 : undefined}
                        aria-haspopup="dialog"
                        className="group relative block w-full rounded-[1rem] text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                        onClick={() => openVideo(number)}
                      >
                        <video
                          aria-hidden="true"
                          className="aspect-[9/16] w-full rounded-[1rem] bg-[#21392f] object-cover"
                          src={`${directory}/preview-${number}.mp4`}
                          poster={`${directory}/video-${number}.jpg`}
                          preload="none"
                          muted
                          playsInline
                          loop
                        />
                        <span className="mt-2 flex items-center justify-between gap-1 text-sm font-semibold text-[#233b31]">
                          {videoTitle(number)}
                          <LuPlay aria-hidden="true" className="size-3 shrink-0 fill-current" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
            <div className="mx-auto mt-3 flex max-w-6xl justify-end">
              <button
                type="button"
                className={`text-sm font-medium text-[#43574d] underline underline-offset-4 ${styles.motionControl}`}
                onClick={() => setPaused(!paused)}
              >
                {paused ? labels.resume : labels.pause}
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{labels.galleryTitle}</h1>
            <p className="mt-2 text-slate-600">{labels.description}</p>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {videos.map((number) => <li key={number}>{renderGalleryClip(number)}</li>)}
            </ul>
          </>
        )}
        {!featured && (
          <div className="mt-6 grid max-w-3xl grid-cols-2 gap-3">
            {["01", "02"].map((number) => (
              <div key={number} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                <Image
                  src={`${directory}/photo-${number}.jpg`}
                  alt={`${labels.photo} ${number}`}
                  fill
                  sizes="(max-width: 767px) 50vw, 384px"
                  className="object-contain"
                />
              </div>
            ))}
          </div>
        )}

        <dialog
          ref={dialog}
          aria-labelledby={dialogTitle}
          data-closing={closing}
          onPointerDown={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            pressedBackdrop.current = event.target === event.currentTarget &&
              (event.clientX < bounds.left || event.clientX > bounds.right ||
                event.clientY < bounds.top || event.clientY > bounds.bottom);
          }}
          onClick={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (pressedBackdrop.current && event.target === event.currentTarget &&
                (event.clientX < bounds.left || event.clientX > bounds.right ||
                  event.clientY < bounds.top || event.clientY > bounds.bottom)) {
              closeVideo();
            }
            pressedBackdrop.current = false;
          }}
          onCancel={(event) => {
            event.preventDefault();
            closeVideo();
          }}
          onAnimationEnd={(event) => {
            if (closing && event.target === event.currentTarget) dialog.current?.close();
          }}
          onClose={() => {
            setClosing(false);
            setActiveVideo(null);
          }}
          className={`${styles.player} m-auto w-[calc(100%-2rem)] max-w-3xl rounded-2xl bg-slate-950 text-white backdrop:bg-black/75`}
        >
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <h3 id={dialogTitle} className="font-semibold">
              {activeVideo && videoTitle(activeVideo)}
            </h3>
            <button
              type="button"
              className="rounded-full p-2 hover:bg-white/15"
              aria-label={labels.close}
              onClick={closeVideo}
            >
              <LuX aria-hidden="true" />
            </button>
          </div>
          {activeVideo && (
            <video
              ref={player}
              key={activeVideo}
              src={`${directory}/video-${activeVideo}.mp4`}
              poster={`${directory}/video-${activeVideo}.jpg`}
              className="h-[min(70dvh,42rem)] w-full"
              controls
              autoPlay
              muted
              playsInline
            >
              <a href={`${directory}/video-${activeVideo}.mp4`} download>
                {labels.fallback}
              </a>
            </video>
          )}
        </dialog>
      </Container>
    </div>
  );
}
