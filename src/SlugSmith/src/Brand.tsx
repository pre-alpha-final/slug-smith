import { useId, useState } from "react";
import { Shuffle } from "lucide-react";
import "@fontsource/lora/latin-600.css";
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import { fonts, type Brand, type Props } from "./model";
import { Slider, Color } from "./ui";
function Mark({ d }: { d: Brand }) {
  const id = "paint" + useId().replace(/[^a-z0-9]/gi, "");
  const w = Math.min(62, 222 / d.count ** 0.85),
    r = 10 + d.space * 0.45,
    h = 94 - r,
    b = d.bend / 100;
  return (
    <svg viewBox="-110 -110 220 220" aria-label="Logo" className="mark">
      <defs>
        <linearGradient id={id} x2="1" y2=".6">
          <stop stopColor={d.ink} />
          <stop offset="1" stopColor={d.accent} />
        </linearGradient>
      </defs>
      <g fill={d.blend ? "url(#" + id + ")" : d.ink}>
        {Array.from({ length: d.count }, (_, i) => (
          <g
            key={i}
            transform={
              "rotate(" +
              ((i * 360) / d.count + d.angle) +
              ") scale(" +
              (d.mirror && i % 2 ? -1 : 1) +
              " 1) translate(0 " +
              (-r - h) +
              ")"
            }
          >
            {d.shape === 0 ? (
              <rect x={-w / 2} width={w} height={h} rx={(w * b) / 2} />
            ) : d.shape === 1 ? (
              <path
                d={`M0 ${h} Q${-w * b * 1.5} 0 0 0 Q${w} ${h / 2} 0 ${h}`}
              />
            ) : d.shape === 2 ? (
              <path
                d={`M0 ${h} Q${-60 * b} 20 -8 0 H10 Q${-40 * b} 30 6 ${h}Z`}
              />
            ) : (
              <ellipse
                cy={h / 2}
                rx={Math.min(w, h) * 0.47}
                ry={h * (0.2 + b * 0.3)}
              />
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}
export default function BrandStudio({ data: d, update, edit }: Props<Brand>) {
  const [view, viewAs] = useState(0);
  const change = (p: Partial<Brand>) => update({ ...d, ...p });
  const random = (n: number) => Math.floor(Math.random() * n);
  const name = d.name || "Untitled";
  const identity = (
    <>
      <Mark d={d} />
      <strong style={{ fontSize: Math.min(10, 95 / name.length) + "cqw" }}>
        {name}
      </strong>
      {d.tag && <span>{d.tag}</span>}
    </>
  );
  return (
    <>
      {edit && (
        <aside>
          <h3>Identity</h3>
          <label>
            Brand name
            <input
              value={d.name}
              placeholder="Untitled"
              maxLength={48}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          <label>
            Tagline
            <input
              value={d.tag}
              placeholder="Optional"
              maxLength={90}
              onChange={(e) => change({ tag: e.target.value })}
            />
          </label>
          <label>
            Typeface
            <select
              value={d.font}
              onChange={(e) => change({ font: +e.target.value })}
            >
              {fonts.map((f, i) => (
                <option value={i} key={f}>
                  {f.replace(" Variable", "")}
                </option>
              ))}
            </select>
          </label>
          <h3>Palette</h3>
          {(["ink", "paper", "accent"] as const).map((k) => (
            <Color
              label={k}
              key={k}
              value={d[k]}
              set={(v) => change({ [k]: v })}
            />
          ))}
          <h3>Geometric mark</h3>
          <button
            className="secondary wide"
            onClick={() =>
              change({
                shape: random(4),
                angle: random(360),
                count: 4 + random(20),
                space: random(95),
                bend: random(100),
                mirror: !d.mirror,
              })
            }
          >
            <Shuffle />
            Randomize
          </button>
          <label>
            Shape
            <select
              value={d.shape}
              onChange={(e) => change({ shape: +e.target.value })}
            >
              {["Ray", "Petal", "Ribbon", "Orbit"].map((s, i) => (
                <option value={i} key={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          {(
            [
              ["count", "Repetition", 32, 2],
              ["angle", "Rotation", 360, 0],
              ["bend", "Curvature", 100, 0],
              ["space", "Spacing", 100, 0],
            ] as const
          ).map(([k, l, max, min]) => (
            <Slider
              key={k}
              label={l}
              value={d[k]}
              min={min}
              max={max}
              set={(v) => change({ [k]: v })}
            />
          ))}
          <label>
            <input
              type="checkbox"
              checked={d.mirror}
              onChange={() => change({ mirror: !d.mirror })}
            />{" "}
            Mirror alternate shapes
          </label>
          <label>
            <input
              type="checkbox"
              checked={d.blend}
              onChange={() => change({ blend: !d.blend })}
            />{" "}
            Gradient fill
          </label>
        </aside>
      )}
      <section className="stage brandstage">
        <div className="tabs">
          {["Identity", "Cards", "Packaging", "Website"].map((v, i) => (
            <button
              key={v}
              className={view === i ? "on" : ""}
              onClick={() => viewAs(i)}
            >
              {v}
            </button>
          ))}
        </div>
        <div
          className={"mock mock" + view}
          style={{
            color: d.ink,
            fontFamily: fonts[d.font],
            background: d.paper,
          }}
        >
          {view === 3 && (
            <div className="browserbar">
              ● ● ●<span className="fill" />
              {name}
            </div>
          )}
          {identity}
          {view === 0 && (
            <div className="chips">
              {[d.ink, d.paper, d.accent].map((c, i) => (
                <i key={i} style={{ background: c }} />
              ))}
            </div>
          )}
          {view === 1 && (
            <div className="back" style={{ background: d.accent }}>
              <Mark d={d} />
            </div>
          )}
          {view === 2 && (
            <div className="boxside" style={{ background: d.accent }} />
          )}
          {view === 3 && (
            <div className="siteart" style={{ background: d.accent }}>
              <Mark d={d} />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
