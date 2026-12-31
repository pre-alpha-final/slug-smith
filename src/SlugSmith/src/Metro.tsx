import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Minus,
  Maximize,
  Trash2,
  MousePointer2,
  PenTool,
} from "lucide-react";
import type { Metro, Props } from "./model";
import { routes } from "./routes";
import { Color } from "./ui";
const colors = [
  "#ff6545",
  "#40caba",
  "#f7bd4c",
  "#8592ff",
  "#f383b9",
  "#8dd565",
];
type XY = [number, number];
type Station = Metro["stations"][number];
const step = 32;
export function segment(a: Station, b: Station) {
  if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) [a, b] = [b, a];
  const x = a[0] * step,
    y = a[1] * step,
    u = b[0] * step,
    v = b[1] * step,
    dx = u - x,
    dy = v - y;
  const n = Math.min(dx, Math.abs(dy)),
    end = " L" + u + " " + v;
  const start = "M" + x + " " + y;
  if (!n || dx === Math.abs(dy)) return start + end;
  const cx = x + n,
    cy = y + Math.sign(dy) * n;
  return (
    start +
    " L" +
    (cx - 9) +
    " " +
    (cy - 9 * Math.sign(dy)) +
    " Q" +
    cx +
    " " +
    cy +
    " " +
    (cx + Math.sign(u - cx) * 12) +
    " " +
    (cy + Math.sign(v - cy) * 12) +
    end
  );
}
export default function MetroStudio({ data: m, edit, update }: Props<Metro>) {
  const { stations, lines } = m;
  const [index, choose] = useState(0),
    [selected, select] = useState(-1),
    [drawing, draw] = useState(true);
  const active = Math.min(index, lines.length - 1),
    line = lines[active],
    station = stations[selected];
  const [from, start] = useState(-1),
    [to, end] = useState(-1),
    [choice, pick] = useState(0);
  const results = useMemo(() => routes(m, from, to), [m, from, to]),
    result = results[choice];
  const [camera, move] = useState({ x: 0, y: 0, k: 1 });
  const [ghost, preview] = useState<Station>(),
    [cursor, hover] = useState<XY>();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    i: number;
    pan: boolean;
    cam: typeof camera;
  }>(null);
  function fit() {
    const el = svg.current!;
    const xs = stations.map((s) => s[0] * step),
      ys = stations.map((s) => s[1] * step);
    if (!stations.length) return move({ x: 0, y: 0, k: 1 });
    const w = Math.max(...xs) - Math.min(...xs),
      h = Math.max(...ys) - Math.min(...ys);
    move({
      x: Math.min(...xs) + w / 2,
      y: Math.min(...ys) + h / 2,
      k: Math.min(1.3, el.clientWidth / (w + 260), el.clientHeight / (h + 180)),
    });
  }
  useEffect(() => {
    start(-1);
    end(-1);
    pick(0);
    if (!edit || stations.length) fit();
  }, [edit]);
  function zoom(f: number) {
    move((c) => ({ ...c, k: Math.max(0.001, Math.min(3, c.k * f)) }));
  }
  function patch(p: Partial<typeof line>) {
    return update({
      ...m,
      lines: lines.map((l, i) => (i === active ? { ...l, ...p } : l)),
    });
  }
  function click(i: number, xy: XY) {
    if (!edit) {
      if (i >= 0) {
        pick(0);
        if (from < 0 || to >= 0) {
          start(i);
          end(-1);
        } else if (i !== from) end(i);
      }
      return;
    }
    if (i < 0) i = stations.findIndex((s) => s[0] === xy[0] && s[1] === xy[1]);
    if (!drawing) {
      select(i);
      return;
    }
    const j = i < 0 ? stations.length : i;
    if (line.path.at(-1) !== j) {
      const next: Station[] =
        i >= 0 ? stations : [...stations, [...xy, "Station " + (j + 1)]];
      if (
        !update({
          stations: next,
          lines: lines.map((l, n) =>
            n === active ? { ...l, path: [...l.path, j] } : l,
          ),
        })
      )
        return;
    }
    select(j);
  }
  function changeStation(s: Station) {
    update({
      ...m,
      stations: stations.map((v, i) => (i === selected ? s : v)),
    });
  }
  function remove() {
    if (
      update({
        stations: stations.filter((_, i) => i !== selected),
        lines: lines.map((l) => ({
          ...l,
          path: l.path
            .filter((i) => i !== selected)
            .map((i) => (i > selected ? i - 1 : i)),
        })),
      })
    )
      select(-1);
  }
  function pos(e: React.PointerEvent<SVGSVGElement>): XY {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.round(
        (camera.x + (e.clientX - r.left - r.width / 2) / camera.k) / step,
      ),
      Math.round(
        (camera.y + (e.clientY - r.top - r.height / 2) / camera.k) / step,
      ),
    ];
  }
  const points = ghost
    ? stations.map((s, i) => (i === selected ? ghost : s))
    : stations;
  const counts = stations.map(() => 0);
  lines.forEach((l) => new Set(l.path).forEach((i) => counts[i]++));
  const tail = points[line.path.at(-1) ?? -1];
  const stops = new Set(result?.legs.flatMap(([a, b]) => [a, b]));
  return (
    <>
      {edit && (
        <aside>
          <h3>Network</h3>
          <div className="tabs">
            <button className={drawing ? "on" : ""} onClick={() => draw(true)}>
              <PenTool />
              Draw
            </button>
            <button
              className={!drawing ? "on" : ""}
              onClick={() => draw(false)}
            >
              <MousePointer2 />
              Select
            </button>
          </div>
          <p>
            {drawing
              ? "Click the grid to extend the line. Click a station to connect. Drag stations to move them."
              : "Click a station to rename it. Drag the background to pan."}
          </p>
          <h3>Lines · {lines.length}</h3>
          {lines.map((l, i) => (
            <button
              key={i}
              className={"line " + (i === active ? "on" : "")}
              onClick={() => {
                choose(i);
                select(-1);
              }}
            >
              <i style={{ background: l.color }} />
              {l.name || "Unnamed"}
              <span className="fill" />
              {l.path.length}
            </button>
          ))}
          <button
            className="secondary wide"
            onClick={() => {
              if (
                update({
                  ...m,
                  lines: [
                    ...lines,
                    {
                      name: "Line " + (lines.length + 1),
                      path: [],
                      color: colors[lines.length % colors.length],
                    },
                  ],
                })
              ) {
                choose(lines.length);
                select(-1);
                draw(true);
              }
            }}
          >
            <Plus />
            Add line
          </button>
          <label>
            Line name
            <input
              maxLength={40}
              value={line.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          <Color
            label="Line color"
            value={line.color}
            set={(color) => patch({ color })}
          />
          {lines.length > 1 && (
            <button
              onClick={() => {
                update({ ...m, lines: lines.filter((_, i) => i !== active) });
                choose(0);
              }}
            >
              <Trash2 />
              Remove line
            </button>
          )}
          {station && (
            <>
              <h3>Station</h3>
              <label>
                Station name
                <input
                  maxLength={80}
                  value={station[2]}
                  onChange={(e) =>
                    changeStation([station[0], station[1], e.target.value])
                  }
                />
              </label>
              <button onClick={remove}>
                <Trash2 />
                Delete station
              </button>
            </>
          )}
        </aside>
      )}
      <section className="stage map">
        <svg
          ref={svg}
          aria-label="Metro map"
          width="100%"
          height="100%"
          style={{ cursor: edit && drawing ? "crosshair" : "grab" }}
          onWheel={(e) => zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12)}
          onPointerDown={(e) => {
            const i = Number(
              (e.target as SVGElement)
                .closest("[data-id]")
                ?.getAttribute("data-id") ?? -1,
            );
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              i,
              pan: false,
              cam: camera,
            };
            if (edit && i >= 0) select(i);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) {
              if (edit && drawing && tail) {
                const [x, y] = pos(e);
                if (x !== cursor?.[0] || y !== cursor?.[1]) hover([x, y]);
              }
              return;
            }
            const dx = e.clientX - d.x,
              dy = e.clientY - d.y;
            if (Math.hypot(dx, dy) > 4) d.pan = true;
            if (d.pan) {
              if (edit && d.i >= 0) preview([...pos(e), stations[d.i][2]]);
              else
                move({
                  ...camera,
                  x: d.cam.x - dx / camera.k,
                  y: d.cam.y - dy / camera.k,
                });
            }
          }}
          onPointerCancel={() => {
            preview(undefined);
            drag.current = null;
          }}
          onPointerLeave={() => hover(undefined)}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            preview(undefined);
            if (!d) return;
            if (!d.pan) click(d.i, pos(e));
            else if (edit && d.i >= 0)
              changeStation([...pos(e), stations[d.i][2]]);
          }}
        >
          <defs>
            <pattern
              id="dots"
              x={-16}
              y={-16}
              width={32}
              height={32}
              patternUnits="userSpaceOnUse"
            >
              <circle cx={16} cy={16} r="1.2" fill="#596171" />
            </pattern>
          </defs>
          <svg x="50%" y="50%" overflow="visible">
            <g
              transform={`scale(${camera.k}) translate(${-camera.x} ${-camera.y})`}
            >
              {edit && camera.k > 0.25 && (
                <rect
                  x="-320000"
                  y="-320000"
                  width="640000"
                  height="640000"
                  fill="url(#dots)"
                />
              )}
              <g fill="none" strokeLinecap="round" strokeWidth="9">
                {lines.map((l, i) => (
                  <path
                    key={i}
                    opacity={result ? 0.24 : 1}
                    stroke={l.color}
                    d={l.path
                      .slice(1)
                      .map((b, j) => segment(points[l.path[j]], points[b]))
                      .join(" ")}
                  />
                ))}
                {result?.legs.map(([a, b, l], i) => (
                  <path
                    key={i}
                    d={segment(points[a], points[b])}
                    stroke={lines[l].color}
                  />
                ))}
                {edit && drawing && tail && cursor && !drag.current && (
                  <path
                    stroke={line.color}
                    strokeDasharray="4 10"
                    opacity=".6"
                    d={segment(tail, [...cursor, ""])}
                  />
                )}
              </g>
              {points.map(([x, y, name], i) => (
                <g
                  key={i}
                  data-id={i}
                  transform={`translate(${x * step} ${y * step})`}
                  style={{ cursor: "pointer" }}
                  opacity={result && !stops.has(i) ? 0.45 : 1}
                >
                  {((edit && selected === i) || from === i || to === i) && (
                    <circle r="16" stroke="white" fill="#ffffff38" />
                  )}
                  <circle
                    r={counts[i] > 1 ? 10 : 7}
                    fill="#fafafa"
                    stroke="#131722"
                    strokeWidth="3"
                  />
                  <text
                    y="-15"
                    textAnchor="middle"
                    fill="#fff"
                    fontSize="12"
                    fontWeight="550"
                    stroke="#191d25"
                    strokeWidth="3"
                    paintOrder="stroke"
                  >
                    {name}
                  </text>
                </g>
              ))}
            </g>
          </svg>
        </svg>
        {!stations.length && (
          <div className="empty">
            {edit ? "Click to place your first station" : "Empty network"}
          </div>
        )}
        {!edit && (
          <div className="itinerary">
            <b>
              {from < 0
                ? "Select a starting station"
                : to < 0
                  ? "Select a destination"
                  : stations[from]?.[2] + " → " + stations[to]?.[2]}
            </b>
            {to >= 0 && !results.length && <p>No connection</p>}
            {results.map((r, i) => (
              <button
                className={choice === i ? "on" : ""}
                key={i}
                onClick={() => pick(i)}
              >
                {results.length > 1
                  ? i
                    ? "Fewest transfers"
                    : "Fewest stops"
                  : "Best route"}{" "}
                · {r.stops} stops · {r.changes} transfers
              </button>
            ))}
            {result?.legs.map((leg, i, legs) =>
              i === 0 || leg[2] !== legs[i - 1][2] ? (
                <div key={i} style={{ color: lines[leg[2]].color }}>
                  {lines[leg[2]].name} · {stations[leg[0]][2]}
                </div>
              ) : null,
            )}
            {from >= 0 && (
              <button
                onClick={() => {
                  start(-1);
                  end(-1);
                }}
              >
                Clear
              </button>
            )}
          </div>
        )}
        {!edit && (
          <div className="legend">
            {lines.map((l, i) => (
              <span key={i}>
                <i style={{ background: l.color }} />
                {l.name}
              </span>
            ))}
          </div>
        )}
        <div className="tools">
          <button aria-label="Zoom out" onClick={() => zoom(0.8)}>
            <Minus />
          </button>
          <button aria-label="Fit map" onClick={fit}>
            <Maximize />
          </button>
          <button aria-label="Zoom in" onClick={() => zoom(1.25)}>
            <Plus />
          </button>
        </div>
      </section>
    </>
  );
}
