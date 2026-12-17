import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { AwardId } from "./awards";
import { awards } from "./awards";
import { ScienceEntry } from "./chin-stack";
import { playChime } from "./chime";
import {
  ENTERED,
  loadCabinet,
  loadIndex,
  loadRevealed,
  loadSound,
  saveIds,
  saveIndex,
  saveSound,
} from "./storage";

const allowed = new Set<string>(awards.map((award) => award.id));

const numerals = "〇一二三四五六七八九";

function chineseYear(year: number): string {
  return String(year)
    .split("")
    .map((digit) => numerals[Number(digit)] ?? digit)
    .join("");
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Sheet = "program" | "cabinet" | null;

export function App() {
  const [phase, setPhase] = useState<"overture" | "show">(() =>
    sessionStorage.getItem(ENTERED) === "1" ? "show" : "overture",
  );
  const [index, setIndex] = useState(() => loadIndex(awards.length));
  const [revealed, setRevealed] = useState<AwardId[]>(() => loadRevealed(allowed));
  const [cabinet, setCabinet] = useState<AwardId[]>(() => loadCabinet(allowed));
  const [sound, setSound] = useState(() => loadSound());
  const [sheet, setSheet] = useState<Sheet>(null);
  const [stampId, setStampId] = useState<AwardId | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cardBodyRef = useRef<HTMLDivElement>(null);
  const reelRef = useRef<HTMLElement>(null);
  const programButtonRef = useRef<HTMLButtonElement>(null);
  const cabinetButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Exclude<Sheet, null> | null>(null);

  const award = awards[index];
  const year = chineseYear(new Date().getFullYear());

  useEffect(() => {
    document.title = phase === "overture" ? "知识大赏" : `${award.title} · 知识大赏`;
  }, [phase, award.title]);

  useEffect(() => {
    if (phase !== "show") return;
    cardBodyRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
    const scroller = reelRef.current;
    const current = scroller?.querySelector<HTMLElement>(`[data-id="${award.id}"]`);
    if (!scroller || !current) return;
    const left = current.offsetLeft - scroller.clientWidth / 2 + current.clientWidth / 2;
    scroller.scrollTo({ left, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [phase, award.id]);

  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheet]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (phase !== "show" || sheet) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(".science")) return;
      const onControl = Boolean(target?.closest("button, a, input, textarea"));

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(index - 1);
      } else if (event.key === "Enter" && !onControl) {
        event.preventDefault();
        if (revealed.includes(award.id)) goTo(index + 1);
        else reveal();
      } else if ((event.key === "s" || event.key === "S") && revealed.includes(award.id)) {
        event.preventDefault();
        toggleCabinet(award.id);
      } else if (/^[1-8]$/.test(event.key)) {
        event.preventDefault();
        goTo(Number(event.key) - 1);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function goTo(next: number) {
    const wrapped = (next + awards.length) % awards.length;
    setIndex(wrapped);
    setStampId(null);
    saveIndex(wrapped);
  }

  function reveal() {
    if (revealed.includes(award.id)) return;
    const next = [...revealed, award.id];
    setRevealed(next);
    saveIds("revealed", next);
    setStampId(award.id);
    if (sound) playChime();
  }

  function toggleCabinet(id: AwardId) {
    const next = cabinet.includes(id) ? cabinet.filter((item) => item !== id) : [...cabinet, id];
    setCabinet(next);
    saveIds("cabinet", next);
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    saveSound(next);
    if (next) playChime();
  }

  function enter() {
    sessionStorage.setItem(ENTERED, "1");
    saveIndex(index);
    setPhase("show");
  }

  function exitToOverture() {
    sessionStorage.removeItem(ENTERED);
    setSheet(null);
    setStampId(null);
    setPhase("overture");
  }

  function openSheet(next: Exclude<Sheet, null>) {
    openerRef.current = next;
    setSheet(next);
  }

  function closeSheet() {
    const opener = openerRef.current;
    setSheet(null);
    requestAnimationFrame(() => {
      const node = opener === "cabinet" ? cabinetButtonRef.current : programButtonRef.current;
      node?.focus();
    });
  }

  if (phase === "overture") {
    return (
      <>
        <Overture year={year} onEnter={enter} />
        <ScienceEntry />
      </>
    );
  }

  const open = revealed.includes(award.id);
  const saved = cabinet.includes(award.id);
  const nextLabel = index === awards.length - 1 ? "回到其一" : "下一奖";
  const prevLabel = index === 0 ? "去到终场" : "上一奖";

  return (
    <>
      <div className="page" inert={sheet !== null}>
      <div className="stage">
        <header className="topbar">
          <button type="button" className="brand" onClick={exitToOverture}>
            <span className="brand-en">VIBE</span>
            <span className="brand-zh">知识大赏</span>
          </button>
          <p className="progress">
            {revealed.length === awards.length
              ? "八个奖都揭晓了"
              : `已揭晓 ${revealed.length} / ${awards.length}`}
          </p>
          <div className="top-actions">
            <button
              type="button"
              className={sound ? "is-on" : undefined}
              aria-pressed={sound}
              aria-label={sound ? "关闭声音" : "打开声音"}
              onClick={toggleSound}
            >
              声音
            </button>
            <a href="#science">科普</a>
            <button
              type="button"
              ref={programButtonRef}
              aria-expanded={sheet === "program"}
              onClick={() => openSheet("program")}
            >
              节目单
            </button>
            <button
              type="button"
              ref={cabinetButtonRef}
              aria-expanded={sheet === "cabinet"}
              onClick={() => openSheet("cabinet")}
            >
              奖柜 {cabinet.length}
            </button>
          </div>
        </header>

        <main className="stage-main">
          <article className="card" aria-labelledby="award-heading">
            <div className="card-body" ref={cardBodyRef}>
              <div className="card-meta">
                <p>
                  <span>{award.ordinal}</span>
                  <span className="meta-dot" aria-hidden="true">
                    ·
                  </span>
                  <span>{award.kicker}</span>
                </p>
                {open && (
                  <span className={stampId === award.id ? "seal stamp" : "seal"} aria-hidden="true">
                    大赏
                  </span>
                )}
              </div>
              <p className="award-name">{award.title}</p>
              <h1 id="award-heading" ref={headingRef} tabIndex={-1}>
                {award.hook}
              </h1>
              <p className="citation">{award.citation}</p>
              <div className="dossier" aria-live="polite">
                {open && (
                  <div className="dossier-inner">
                    {award.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                    <aside className="encore">
                      <p className="encore-label">加演</p>
                      <p>{award.encore}</p>
                    </aside>
                    <p className="source">出处 · {award.source}</p>
                    {award.id === "calendar" && (
                      <p className="finale">节目到这里。收入奖柜的，会留在这台设备上。</p>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="card-actions">
              <button type="button" className="ghost" onClick={() => goTo(index - 1)}>
                {prevLabel}
              </button>
              {open ? (
                <button type="button" className="primary" onClick={() => toggleCabinet(award.id)}>
                  {saved ? "移出奖柜" : "收入奖柜"}
                </button>
              ) : (
                <button type="button" className="primary" onClick={reveal}>
                  揭晓
                </button>
              )}
              <button type="button" className="ghost" onClick={() => goTo(index + 1)}>
                {nextLabel}
              </button>
            </div>
          </article>
        </main>

        <nav className="reel" aria-label="八个奖" ref={reelRef}>
          {awards.map((item, itemIndex) => {
            const seen = revealed.includes(item.id);
            const kept = cabinet.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-id={item.id}
                aria-current={itemIndex === index ? "step" : undefined}
                aria-label={`${item.ordinal} ${item.title}${seen ? "，已揭晓" : ""}${kept ? "，在奖柜" : ""}`}
                onClick={() => goTo(itemIndex)}
              >
                <span className="reel-ordinal">{item.ordinal}</span>
                {item.short}
                {seen && <span className="dot" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
        <p className="keys">← → 换奖 · Enter 揭晓 · S 收入奖柜</p>
      </div>
      <ScienceEntry />
      </div>
      {sheet && (
        <Sheet
          kind={sheet}
          index={index}
          revealed={revealed}
          cabinet={cabinet}
          onClose={closeSheet}
          onJump={(next) => {
            goTo(next);
            setSheet(null);
            requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
          }}
          onRemove={(id) => toggleCabinet(id)}
        />
      )}
    </>
  );
}

function Overture({ year, onEnter }: { year: string; onEnter: () => void }) {
  return (
    <div className="stage overture">
      <div className="overture-inner">
        <div className="seam" aria-hidden="true" />
        <p className="brand-en overture-en">VIBE</p>
        <h1>知识大赏</h1>
        <p className="overture-meta">
          {year}
          <span aria-hidden="true"> · </span>
          夜场
        </p>
        <p className="lede">八个奖。每一个，都是一件值得记住的事。</p>
        <button type="button" className="enter" onClick={onEnter}>
          灯光亮起
        </button>
        <p className="overture-note">想留下的可以收入奖柜，只存在这台设备上。</p>
        <a className="overture-science" href="#science">
          科普 · 下巴
        </a>
      </div>
    </div>
  );
}

function Sheet({
  kind,
  index,
  revealed,
  cabinet,
  onClose,
  onJump,
  onRemove,
}: {
  kind: Exclude<Sheet, null>;
  index: number;
  revealed: readonly AwardId[];
  cabinet: readonly AwardId[];
  onClose: () => void;
  onJump: (index: number) => void;
  onRemove: (id: AwardId) => void;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const items =
    kind === "cabinet"
      ? cabinet.flatMap((id) => {
          const found = awards.find((award) => award.id === id);
          return found ? [found] : [];
        })
      : awards;

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const nodes = panelRef.current.querySelectorAll<HTMLElement>("button");
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="sheet-root">
      <div className="backdrop" onClick={onClose} />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={panelRef}
        onKeyDown={onKeyDown}
      >
        <div className="sheet-head">
          <h2 id={titleId}>{kind === "program" ? "节目单" : `奖柜 · ${cabinet.length}`}</h2>
          <button type="button" ref={closeRef} className="ghost" onClick={onClose}>
            关闭
          </button>
        </div>
        {kind === "cabinet" && items.length === 0 ? (
          <p className="empty-cabinet">奖柜还空着。揭晓之后，把想再看见的收进来。</p>
        ) : (
          <ul className="sheet-list">
            {items.map((item) => {
              const itemIndex = awards.findIndex((award) => award.id === item.id);
              const seen = revealed.includes(item.id);
              const kept = cabinet.includes(item.id);
              return (
                <li key={item.id} className={itemIndex === index ? "is-current" : undefined}>
                  <button type="button" className="jump" onClick={() => onJump(itemIndex)}>
                    <span className="jump-kicker">
                      {item.ordinal} · {item.title}
                      {seen ? " · 已揭晓" : ""}
                      {kept ? " · 在奖柜" : ""}
                    </span>
                    <span className="jump-hook">{item.hook}</span>
                  </button>
                  {kind === "cabinet" && (
                    <button type="button" className="text-button" onClick={() => onRemove(item.id)}>
                      移出
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
