import { useI18n } from "../i18n/context";
import { useId } from "react";
import type { Phase, SpotId } from "../types";
export function SeaScene({
  spotId = "pier",
  phase = "idle",
  points = 0,
  reel = 0,
  lastCorrect = true,
  decorative = false,
}: {
  spotId?: SpotId;
  phase?: Phase;
  points?: number;
  reel?: number;
  lastCorrect?: boolean;
  decorative?: boolean;
}) {
  const { t, spots } = useI18n();

  const id = useId().replaceAll(":", "");
  const spot = spots.find((s) => s.id === spotId)!;
  if(spotId==='diving') return <div className={`sea-scene spot-diving ${decorative?'decorative':''}`} role="img" aria-label={t("モリをかまえた一人称の水中の眺め。") }><svg viewBox="0 0 1200 530" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id={`dive-${id}`} x2="0" y2="1"><stop stopColor="#328e9c"/><stop offset="1" stopColor="#103f50"/></linearGradient></defs><rect width="1200" height="530" fill={`url(#dive-${id})`}/><path d="M0 460Q300 330 600 430T1200 420V530H0Z" fill="#526e60"/><g fill="#294f43">{[1,2,3,4,5,6].map(i=><ellipse key={i} cx={i*165} cy={450-i%2*30} rx="55" ry="34"/>)}</g><path d="M950 530L670 250M670 250l-12 30m12-30 25 16" stroke="#bbd9d0" strokeWidth="9"/><path d="M950 530L720 315" stroke="#806a47" strokeWidth="16"/></svg></div>;
  const progress = Math.min(points / 170, 1),
    boat = spotId === "offshore" || spotId === "deep";
  return (
    <div
      className={`sea-scene phase-${phase} spot-${spotId} ${decorative ? "decorative" : ""}`}
      data-testid="sea-scene"
      role="img"
      aria-label={t("{v0}の海。手前に釣り竿とリールが見える一人称の眺め。", {
        v0: spot.name,
      })}
    >
      <svg
        viewBox="0 0 1200 530"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sky${id}`} x2="0" y2="1">
            <stop stopColor={spot.sky} />
            <stop offset="1" stopColor="#eef6ed" />
          </linearGradient>
          <linearGradient id={`sea${id}`} x2="0" y2="1">
            <stop stopColor={spot.sea} />
            <stop offset="1" stopColor={spot.deep} />
          </linearGradient>
          <linearGradient id={`rod${id}`} x1="0" x2="1">
            <stop stopColor="#2c3434" />
            <stop offset=".45" stopColor="#777968" />
            <stop offset=".7" stopColor="#222c2c" />
          </linearGradient>
          <pattern
            id={`water${id}`}
            width="140"
            height="55"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M5 9q30-6 60 0m25 25q20-4 44 0m-110 13h35"
              stroke="#caefea"
              strokeOpacity=".2"
              fill="none"
              strokeWidth="2"
            />
          </pattern>
        </defs>
        <rect width="1200" height="230" fill={`url(#sky${id})`} />
        <circle cx="885" cy="88" r="37" fill="#fff9d4" opacity=".85" />
        <g fill="#fff" opacity=".6">
          <path d="M115 85c20-30 60-23 64-8 29-18 63-4 65 12H115ZM685 51c13-20 38-20 49-7 16-9 32 0 33 12h-82Z" />
        </g>
        <path
          d="M0 204c60-17 91-17 154-5l80-30 75 17 68-21 93 38 85-12 89 27H0Z"
          fill="#719f9e"
          opacity=".6"
        />
        <path
          d="M910 211c83-38 156-47 290-23v40H910Z"
          fill="#789e9b"
          opacity=".55"
        />
        <rect y="222" width="1200" height="308" fill={`url(#sea${id})`} />
        <path d="M0 223h1200" stroke="#e4f5eb" strokeWidth="3" />
        <rect
          className="water-texture"
          y="230"
          width="1200"
          height="340"
          fill={`url(#water${id})`}
        />
        <g stroke="#ebf9ef" fill="none" opacity=".5">
          <path d="M740 248h110m-35 14h92m-159 18h132m-148 22h219" />
          <path d="M90 270h83m197 27h62m-382 40h90m720 73h140" />
        </g>
        <g stroke="#315567" strokeWidth="2" fill="none">
          <path d="M430 89q7-9 15 0 8-10 16 0m48 28q6-7 12 0 6-7 12 0" />
        </g>
        {!boat && spotId === "pier" && (
          <g>
            <path d="M0 419 272 385l96 145H0" fill="#c3bca2" />
            <path
              d="m0 447 286-37M80 530l-10-96m125 96-25-108"
              stroke="#979b8d"
              strokeWidth="2"
            />
            <path d="M0 419 272 385l6 12L0 433" fill="#e3ddc3" />
          </g>
        )}
        {spotId === "beach" && (
          <path d="M0 447q180-36 390 83H0" fill="#e6d5ac" />
        )}
        {spotId === "rocks" && (
          <g fill="#586b67">
            <path d="m0 480 84-91 93 43 32 98H0m130 50 109-108 70 35 45 73" />
          </g>
        )}
        {boat && (
          <g>
            <path d="M0 485q600-60 1200 0v45H0" fill="#e5dcc4" />
            <path d="M0 479q600-63 1200 0" stroke="#92a5a3" strokeWidth="9" />
          </g>
        )}
        <g
          className="fish-shadow"
          transform={`translate(${620 - progress * 70} ${365 + progress * 38}) scale(${0.7 + progress * 0.7})`}
          opacity=".28"
        >
          <path
            d="m-60 0c25-30 73-30 100 0l35-22-5 23 5 22-35-22C13 32-35 30-60 0Z"
            fill="#073c55"
          />
        </g>
        <g className="float" transform="translate(605 313)">
          <ellipse
            className="ripple"
            rx="32"
            ry="9"
            fill="none"
            stroke="#dcf4e9"
            strokeWidth="2"
          />
          <path d="M0-17V1" stroke="#e7e9d4" strokeWidth="3" />
          <path d="M0-17v9" stroke="#e7865c" strokeWidth="5" />
        </g>
        <g className="splash" stroke="#e8faf2" strokeWidth="3" fill="none">
          <path d="m605 306-15-31m20 30 19-28m-31 31-30-12m45 14 31-9" />
          <ellipse cx="605" cy="313" rx="55" ry="13" />
        </g>
        <g
          className="fishing-rod"
          style={{ "--bend": `${progress * 5}deg` } as React.CSSProperties}
        >
          <path
            className="fishing-line"
            d={`M838 ${122 + progress * 24}Q710 190 605 312`}
            fill="none"
            stroke="#f4f6dc"
            strokeWidth="1.4"
          />
          <path
            d={`M1070 577Q960 275 838 ${122 + progress * 24}`}
            stroke={`url(#rod${id})`}
            strokeWidth="10"
            fill="none"
          />
          <path
            d="M1070 577 984 360"
            stroke="#a78453"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="m998 394 10 20m-48-114 8 17m-51-117 6 11m-42-77 4 9"
            stroke="#e0bf82"
            strokeWidth="10"
          />
          <g
            className="reel"
            style={{
              transform: `rotate(${reel * 24}deg)`,
              transformOrigin: "995px 390px",
              transition: "transform 80ms linear",
            }}
          >
            <circle
              cx="995"
              cy="390"
              r="32"
              fill="#244454"
              stroke="#9db5ae"
              strokeWidth="5"
            />
            <circle
              cx="995"
              cy="390"
              r="21"
              fill="#718784"
              stroke="#b8c2af"
              strokeWidth="3"
            />
            <path
              d="m995 390 28 16 10-3"
              fill="none"
              stroke="#233a43"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </g>
        </g>
        {phase === "landing" && (
          <g className="landing-fish" fill="#153d50">
            <path d="M560 270q55-50 100 0l35-25v50l-35-25q-45 50-100 0" />
          </g>
        )}
      </svg>
      {!decorative && phase === "playing" && reel > 0 && (
        <span
          className={`reel-feedback ${lastCorrect ? "good" : "miss"}`}
          key={reel}
        >
          {lastCorrect ? t("巻けた！") : t("もういちど")}
        </span>
      )}
    </div>
  );
}
