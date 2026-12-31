import type { Id } from "./model";
function Forma() {
  return (
    <svg viewBox="0 0 400 360" className="forma">
      <defs>
        <linearGradient id="lilac" x2="1" y2="1">
          <stop stopColor="#d9caff" />
          <stop offset="1" stopColor="#a28df5" />
        </linearGradient>
      </defs>
      <rect width="400" height="360" fill="url(#lilac)" />
      <g fill="#191629">
        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            transform={"translate(200 143) rotate(" + i * 22.5 + ")"}
            d="M-1 -34 Q-43 -72 -17 -103 L7 -103 Q-16 -75 4 -34Z"
          />
        ))}
        <text
          x="195"
          y="308"
          textAnchor="middle"
          fontFamily="Space Grotesk Variable"
          fontSize="68"
          letterSpacing="-5"
          fontWeight="650"
        >
          Forma
        </text>
        <text x="294" y="274" fontSize="18">
          ®
        </text>
      </g>
    </svg>
  );
}
function Transit() {
  const paths = [
    ["#51d4c2", "M-10 284H64Q75 284 83 276L233 126Q241 118 253 118H420"],
    [
      "#7889ff",
      "M-10 32H66Q79 32 88 41L185 138Q194 147 194 160V262Q194 272 202 280L300 378",
    ],
    ["#ffb83d", "M19 -10V97Q19 108 27 116L86 175Q94 183 94 194V380"],
    ["#ff6558", "M-15 209H254Q267 209 276 200L337 139Q346 130 346 117V-10"],
    [
      "#ffb83d",
      "M152 380V304Q152 294 160 286L223 223Q231 215 231 204V94Q231 83 239 75L331 -17",
    ],
    ["#51d4c2", "M420 341H328Q317 341 309 333L275 299Q267 291 267 278V207"],
    ["#f48bc3", "M-10 87H168Q178 87 186 79L277 -12"],
  ];
  return (
    <svg viewBox="0 0 400 360">
      <defs>
        <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M0 18V0H18" stroke="#394150" strokeWidth="1" fill="none" />
        </pattern>
      </defs>
      <rect width="400" height="360" fill="#19222e" />
      <rect width="400" height="360" fill="url(#grid)" />
      <path
        fill="none"
        stroke="#274762"
        strokeWidth="25"
        d="M140 -15Q85 119 269 164T430 320"
      />
      {paths.map(([stroke, d]) => (
        <path key={d} {...{ stroke, d }} strokeWidth="10" fill="none" />
      ))}
      {[
        [19, 87],
        [94, 209],
        [194, 209],
        [231, 209],
        [267, 206],
        [346, 118],
        [194, 165],
        [231, 128],
        [134, 87],
        [194, 252],
        [47, 32],
        [19, 49],
        [65, 154],
        [94, 313],
        [94, 265],
        [231, 91],
        [231, 170],
        [187, 243],
        [152, 325],
        [260, 338],
        [267, 267],
        [346, 67],
        [346, 25],
        [290, 118],
        [380, 118],
        [312, 164],
        [45, 209],
        [149, 209],
        [42, 284],
        [130, 229],
        [175, 88],
        [222, 43],
        [270, 44],
        [307, 331],
        [366, 341],
        [73, 87],
        [163, 117],
      ].map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i < 10 ? 9 : 5.5}
          fill="white"
          stroke="#152232"
          strokeWidth={i < 10 ? 3 : 2}
        />
      ))}
      <g fill="white" fontSize="11" fontWeight="550">
        {[
          "North Pier",
          "Museum",
          "Central",
          "West End",
          "Oak Park",
          "Garden",
          "Southbank",
          "Market",
          "Bay",
          "Union",
        ].map((t, i) => (
          <text
            key={t}
            x={[32, 56, 151, 108, 282, 277, 166, 245, 371, 111][i]}
            y={[73, 192, 194, 71, 258, 64, 309, 155, 103, 158][i]}
          >
            {t}
          </text>
        ))}
      </g>
    </svg>
  );
}
export function Cover({ id }: { id: Id }) {
  if (id === "glass")
    return <img alt="" src={import.meta.env.BASE_URL + "glass.jpg"} />;
  return id === "brand" ? (
    <Forma />
  ) : id === "metro" ? (
    <Transit />
  ) : (
    <img alt="" src={import.meta.env.BASE_URL + "bonsai.jpg"} />
  );
}
