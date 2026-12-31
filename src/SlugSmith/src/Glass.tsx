import {
  useEffect,
  useRef,
  useState,
  useMemo,
  type CSSProperties,
} from "react";
import { Eraser, Pause, Play, RotateCw, Sun } from "lucide-react";
import { templates, type Glass, type Props } from "./model";
import { Slider, Color } from "./ui";
import { center, paintPane, panes, pigment, slots } from "./glassPattern";
import "./glass.css";

const palettes: Record<string, Glass["colors"]> = {
  Jewel: templates.glass.initial.colors,
  Lagoon: ["#005367", "#49ddcf", "#008d8c", "#ddc879", "#fff7d9", "#122740"],
  Ember: ["#6d1740", "#fb7086", "#d94116", "#ffac23", "#fff0ae", "#341637"],
  Twilight: ["#52268b", "#cb89ff", "#5883fd", "#ef779b", "#fff2eb", "#202056"],
  Grove: ["#204a40", "#a6cc73", "#428775", "#ef923c", "#fff2b0", "#123236"],
};
function Sunlight({ host }: { host: React.RefObject<HTMLElement | null> }) {
  const [play, run] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const slider = useRef<HTMLInputElement>(null);
  const time = useRef(0.4);
  function shine(x: number) {
    const el = host.current;
    if (!el) return;
    el.style.setProperty("--sun", 50 + x * 38 + "%");
    el.style.setProperty("--shift", -x * 30 + "%");
    el.style.setProperty("--slant", -x * 24 + "deg");
  }
  useEffect(() => {
    if (!play) return;
    let frame = 0,
      last = performance.now();
    function animate(t: number) {
      time.current += Math.min(100, t - last) * 0.00031;
      last = t;
      const x = Math.sin(time.current);
      shine(x);
      if (slider.current) slider.current.value = String(x * 100);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [play]);
  return (
    <div className="glassLight">
      <button
        aria-label={play ? "Pause sunlight" : "Animate sunlight"}
        title={play ? "Pause sunlight" : "Animate sunlight"}
        onClick={() => run(!play)}
      >
        {play ? <Pause /> : <Play />}
      </button>
      <Sun />
      <input
        ref={slider}
        type="range"
        min={-100}
        max={100}
        defaultValue={0}
        aria-label="Sun position"
        onPointerDown={() => run(false)}
        onInput={(e) => {
          run(false);
          const x = +e.currentTarget.value / 100;
          time.current = Math.asin(x);
          shine(x);
        }}
      />
    </div>
  );
}
export default function GlassStudio({ data: d, update, edit }: Props<Glass>) {
  const [brush, select] = useState(2),
    [repeat, mirror] = useState(true),
    [erase, rub] = useState(false);
  const host = useRef<HTMLElement>(null);
  const pieces = useMemo(() => panes(d.style, d.sectors), [d.style, d.sectors]);
  const change = (p: Partial<Glass>) => update({ ...d, ...p });
  const [hover, focus] = useState(-1);
  function apply(index: number) {
    if (!edit) return;
    const paint = paintPane(d, index, erase ? undefined : brush, repeat);
    if (paint !== d.paint) change({ paint });
  }
  const chosen =
    Object.keys(palettes).find((k) =>
      palettes[k].every((c, i) => c === d.colors[i]),
    ) ?? "";
  const [keyboard, step] = useState(0);
  const n = d.sectors * pieces.length;
  const active = keyboard % (n + 1);
  const addressOf = (pane: number) =>
    pane === n
      ? center
      : Math.floor(pane / pieces.length) * slots + (pane % pieces.length);
  const address = addressOf(active);
  const highlight = (i: number) =>
    edit &&
    hover >= 0 &&
    (i === hover ||
      (repeat &&
        i !== center &&
        hover !== center &&
        i % slots === hover % slots));
  const token = (i: number, base: number) => ({
    "data-pane": i,
    fill: pigment(d, i, base),
    className: highlight(i) ? "lit" : undefined,
  });
  return (
    <>
      {edit && (
        <aside className="glassPanel">
          <h3>Pattern</h3>
          <div className="tabs">
            {(
              [
                ["cathedral", "Cathedral"],
                ["deco", "Art Deco"],
                ["mosaic", "Mosaic"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                aria-pressed={v === d.style}
                className={d.style === v ? "on" : ""}
                onClick={() => {
                  if (d.style !== v) change({ style: v, paint: "" });
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <Slider
            label="Segments"
            value={d.sectors}
            min={6}
            max={16}
            set={(sectors) => change({ sectors })}
          />
          <Slider
            label="Rotation"
            value={d.rotation}
            max={359}
            set={(rotation) => change({ rotation })}
          />
          <h3>Glass palette</h3>
          <div className="row">
            <select
              aria-label="Palette"
              value={chosen}
              onChange={(e) =>
                change({ colors: palettes[e.target.value], phase: 0 })
              }
            >
              {!chosen && (
                <option value="" disabled>
                  Custom
                </option>
              )}
              {Object.keys(palettes).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <button
              className="secondary"
              title="Cycle pattern colors"
              aria-label="Cycle pattern colors"
              onClick={() => change({ phase: (d.phase + 1) % 6 })}
            >
              <RotateCw />
            </button>
          </div>
          <div className="glassSwatches">
            {d.colors.map((c, i) => (
              <button
                key={i}
                style={{ background: c }}
                aria-label={"Paint color " + (i + 1)}
                title={"Paint " + c}
                aria-pressed={brush === i && !erase}
                onClick={() => {
                  select(i);
                  rub(false);
                }}
              />
            ))}
          </div>
          <Color
            label="Selected color"
            value={d.colors[brush]}
            set={(c) => {
              const colors: Glass["colors"] = [...d.colors];
              colors[brush] = c;
              change({ colors });
            }}
          />
          <div className="row">
            <label>
              <input
                type="checkbox"
                checked={repeat}
                onChange={() => mirror(!repeat)}
              />{" "}
              Repeat around center
            </label>
            <button
              aria-label="Erase paint"
              className={erase ? "on" : ""}
              aria-pressed={erase}
              title="Erase paint"
              onClick={() => rub(!erase)}
            >
              <Eraser />
            </button>
          </div>
          <p>
            {erase
              ? "Click a pane to restore its original color."
              : "Choose a color, then click a pane to paint."}
          </p>
          {d.paint && (
            <>
              <button
                className="secondary wide"
                onClick={() => change({ paint: "" })}
              >
                Clear paint
              </button>
              <p>Switching patterns clears paint.</p>
            </>
          )}
          <h3>Finish</h3>
          <Slider
            label="Lead width"
            min={2}
            max={10}
            value={d.lead}
            set={(lead) => change({ lead })}
          />
          <Slider
            label="Texture"
            value={d.texture}
            set={(texture) => change({ texture })}
          />
        </aside>
      )}
      <section
        className="stage glassStage"
        ref={host}
        style={{ "--grain": d.texture / 100 } as CSSProperties}
      >
        <div className="glassWindow">
          <svg
            className="glassArt"
            viewBox="-500 -500 1000 1000"
            role={edit ? "group" : "img"}
            aria-label={
              edit
                ? "Paint window. Use arrows to select a pane and Enter to paint."
                : "Stained glass window"
            }
            tabIndex={edit ? 0 : undefined}
            onKeyDown={(e) => {
              if (!edit) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                apply(address);
              } else if (
                ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
                const delta =
                  e.key === "ArrowRight"
                    ? pieces.length
                    : e.key === "ArrowLeft"
                      ? -pieces.length
                      : e.key === "ArrowDown"
                        ? 1
                        : -1;
                const next = (active + delta + n + 1) % (n + 1);
                step(next);
                focus(addressOf(next));
              }
            }}
            onBlur={() => focus(-1)}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) focus(address);
            }}
            onPointerLeave={() => focus(-1)}
            onPointerOver={(e) => {
              if (edit)
                focus(
                  Number(
                    (e.target as SVGElement).getAttribute("data-pane") ?? -1,
                  ),
                );
            }}
            onClick={(e) => {
              const pane = (e.target as SVGElement).getAttribute("data-pane");
              if (pane !== null) apply(Number(pane));
            }}
          >
            <defs>
              <filter
                id="leadTexture"
                x="-4%"
                y="-4%"
                width="108%"
                height="108%"
                colorInterpolationFilters="sRGB"
              >
                <feTurbulence
                  baseFrequency=".062"
                  numOctaves="2"
                  seed="12"
                  result="wobble"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="wobble"
                  scale={d.texture * 0.034}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
            <circle r="493" fill="#171419" stroke="#937449" strokeWidth="3" />
            <g
              id="roseGlass"
              transform={"rotate(" + d.rotation + ")"}
              stroke="#100f1a"
              strokeWidth={d.lead}
              strokeLinejoin="round"
              filter={d.texture ? "url(#leadTexture)" : undefined}
            >
              {Array.from({ length: d.sectors }, (_, s) => (
                <g key={s} transform={"rotate(" + (360 * s) / d.sectors + ")"}>
                  {pieces.map((p, j) => (
                    <path
                      key={j}
                      d={p.path}
                      {...token(s * slots + j, p.color)}
                    />
                  ))}
                </g>
              ))}
              <circle r={39} {...token(center, 3)} />
              <circle r={25} fill="none" pointerEvents="none" />
            </g>
          </svg>
          <div className="glassSurface" />
          <div className="glassShine" />
          <svg
            className="glassProjection"
            preserveAspectRatio="none"
            viewBox="-500 -500 1000 1000"
            aria-hidden="true"
          >
            <use href="#roseGlass" />
          </svg>
        </div>
        <Sunlight host={host} />
      </section>
    </>
  );
}
