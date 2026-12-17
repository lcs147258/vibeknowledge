import { useState, type CSSProperties, type FocusEvent, type PointerEvent } from "react";

const comparisons = [
  {
    id: "receded",
    title: "下巴后缩",
    description: "颏部缩在下唇后面。",
    note: "下脸偏短",
  },
  {
    id: "level",
    title: "正常",
    description: "颏部与嘴唇前后接近。",
    note: "轮廓较顺",
  },
  {
    id: "projected",
    title: "前突",
    description: "颏部冲到嘴唇前面。",
    note: "下脸前顶",
  },
] as const;

const FRONT = comparisons.length - 1;

function slotFor(index: number, active: number): number {
  if (active === FRONT) return index;
  if (index === active) return index - 0.45;
  if (index > active) return index + 1.35;
  return index - 0.7;
}

function Spark() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 1.15 9.15 6.2 14.2 8 9.15 9.8 8 14.85 6.85 9.8 1.8 8 6.85 6.2 8 1.15Z"
      />
    </svg>
  );
}

export function ChinStack() {
  const [active, setActive] = useState(FRONT);

  function resetIfLeft(current: HTMLElement, next: EventTarget | null) {
    if (next instanceof Node && current.contains(next)) return;
    setActive(FRONT);
  }

  function onPointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    resetIfLeft(event.currentTarget, event.relatedTarget);
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    resetIfLeft(event.currentTarget, event.relatedTarget);
  }

  return (
    <div
      className="chin-stack"
      role="group"
      aria-label="下巴前后对照"
      onPointerLeave={onPointerLeave}
      onBlur={onBlur}
    >
      {comparisons.map((item, index) => {
        const on = index === active;
        const style = {
          zIndex: index + 1,
          "--slot": slotFor(index, active),
        } as CSSProperties;
        return (
          <button
            key={item.id}
            type="button"
            className={on ? "chin-card is-active" : "chin-card"}
            style={style}
            aria-current={on ? "true" : undefined}
            onPointerEnter={(event) => {
              if (event.pointerType === "touch") return;
              setActive(index);
            }}
            onFocus={() => setActive(index)}
            onClick={() => setActive(index)}
          >
            <span className="chin-card-head">
              <span className="chin-icon">
                <Spark />
              </span>
              {item.title}
            </span>
            <span className="chin-card-text">{item.description}</span>
            <span className="chin-card-note">{item.note}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ScienceEntry() {
  return (
    <section className="science" id="science" aria-labelledby="science-heading">
      <p className="science-kicker">科普</p>
      <h2 id="science-heading">下巴</h2>
      <p className="science-lede">
        三张卡沿斜线叠着。
        <br />
        停在一张上，它展开，另外两张让开。
      </p>
      <ChinStack />
      <p className="science-note">侧面轮廓的三种关系，用来对照。</p>
    </section>
  );
}
