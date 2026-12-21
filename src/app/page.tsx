"use client";
import { useEffect, useRef, useState } from "react";
import {
  Settings,
  Plus,
  Play,
  ChevronLeft,
  ChevronRight,
  X,
  Pause,
  Lock,
  Flag,
  Volume2,
  VolumeX,
  CircleHelp,
  Star,
  Home,
  RotateCcw,
  MapPinned,
  Wrench,
  ClipboardCheck,
  Trophy,
  CalendarDays,
  UserRound,
  Coins,
  Gem,
  ShipWheel,
  Gauge,
  Zap,
  Anchor,
  Sparkles,
  Medal,
  LifeBuoy,
} from "lucide-react";
import { race, bays, paints, type Hud } from "./race";
const initial = {
  name: "Rookie",
  coins: 500,
  gems: 20,
  stars: [] as number[],
  daily: "",
  streak: 0,
  engine: 0,
  handling: 0,
  paint: 0,
  owned: [0],
  claimed: [] as number[],
  runs: 0,
  loot: 0,
  clean: 0,
  sound: true,
};
const labels = ["Map", "Garage", "Missions", "Leaderboard", "Daily Gift"];
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const iconSet = [
  MapPinned, Wrench, ClipboardCheck, Trophy, CalendarDays,
  UserRound, Coins, Gem, ShipWheel, Gauge, Zap, Anchor,
  Sparkles, Medal, LifeBuoy,
];
function Icon({ i }: { i: number }) {
  const Glyph = iconSet[i] ?? ShipWheel;
  return <Glyph aria-hidden="true" className={`icon icon-${i}`} strokeWidth={1.85} />;
}
function Stars({ n }: { n: number }) {
  return (
    <span className="stars">
      {[1, 2, 3].map((k) => (
        <Star
          key={k}
          fill={k <= n ? "#ffcf13" : "#174067"}
          stroke={k <= n ? "#fff085" : "#537498"}
        />
      ))}
    </span>
  );
}
export default function Page() {
  const [p, setP] = useState(initial),
    [panel, setPanel] = useState(""),
    [level, setLevel] = useState(1),
    [zone, setZone] = useState(0),
    [playing, setPlaying] = useState(false),
    [hud, setHud] = useState<Hud>(),
    [rating, setRating] = useState(0),
    [board, setBoard] = useState<
      { name: string; stars: number; level: number }[]
    >([]),
    [status, setStatus] = useState(""),
    [notice, msg] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    game = useRef<ReturnType<typeof race> | null>(null),
    audio = useRef<AudioContext | null>(null),
    timer = useRef(0);
  const today = () => new Date().toDateString();
  const total = sum(p.stars),
    unlocked = Math.min(100, p.stars.length + 1),
    rank = Math.floor(total / 10) + 1;
  const quests: [string, number, number][] = [
    ["Collect 15 coins", p.loot, 15],
    ["Finish 3 courses", p.stars.length, 3],
    ["Race without collisions", p.clean, 1],
    ["Earn 20 stars", total, 20],
    ["Play 25 races", p.runs, 25],
    ["Complete all courses", p.stars.length, 100],
  ];
  function save(change: Partial<typeof initial>) {
    const next = { ...p, ...change };
    setP(next);
    try {
      localStorage.setItem("wake1", JSON.stringify(next));
    } catch {}
    if ((change.stars || change.name) && next.stars.length)
      fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: next.name,
          level: next.stars.length,
          stars: sum(next.stars),
        }),
      }).catch(() => {});
  }
  function beep(freq = 400) {
    if (!p.sound || !window.AudioContext) return;
    const a = (audio.current ??= new AudioContext());
    if (a.state === "suspended") void a.resume();
    const o = a.createOscillator(),
      g = a.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.055, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.18);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.19);
  }
  function toast(s: string) {
    msg(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => msg(""), 2000);
  }
  function open(s: string) {
    beep();
    setPanel(s);
    setZone(Math.floor((level - 1) / 10));
    if (s === "Leaderboard") {
      setStatus("Loading…");
      setBoard([]);
      fetch("/api/scores")
        .then((r) => r.json())
        .then((b) => {
          setBoard(b);
          setStatus(b.length ? "" : "Finish a course to be the first racer!");
        })
        .catch(() => setStatus("Unable to load scores. Try again later."));
    }
  }
  function start(n: number) {
    beep(680);
    setLevel(n);
    setHud(undefined);
    setPanel("");
    setPlaying(true);
  }
  function pause(b: boolean) {
    game.current?.pause(b);
    setPanel(b ? "Paused" : "");
  }
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem("wake1") || "null");
      if (data) {
        setP({ ...initial, ...data });
        setLevel(Math.min(100, data.stars.length + 1));
      }
    } catch {}
  }, []);
  useEffect(() => {
    if (!playing) return;
    try {
      game.current = race(
        canvas.current!,
        level,
        p.paint,
        p.engine,
        p.handling,
        setHud,
        (h, win) => {
          const stars = [...p.stars],
            n = win ? 1 + Number(h.coins >= h.total / 2) + Number(!h.hits) : 0;
          if (win) stars[level - 1] = Math.max(stars[level - 1] || 0, n);
          save({
            stars,
            runs: p.runs + 1,
            loot: p.loot + h.coins,
            coins: p.coins + h.coins * 5 + (win ? 100 : 0),
            clean: p.clean + Number(win && !h.hits),
          });
          setRating(n);
          setPlaying(false);
          setPanel(win ? "Finish!" : "Time’s up");
          beep(win ? 780 : 110);
        },
        beep,
      );
    } catch {
      setPlaying(false);
      setPanel("Graphics unavailable");
    }
    return () => {
      game.current?.destroy();
      game.current = null;
    };
  }, [playing]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key.toLowerCase();
      if (k === "escape" && e.type === "keydown" && !e.repeat) {
        if (playing) pause(!panel);
        else setPanel("");
      }
      if (!playing || panel) return;
      const dir = ["arrowleft", "a"].includes(k)
        ? -1
        : ["arrowright", "d"].includes(k)
          ? 1
          : 0;
      if (dir) game.current?.turn(e.type === "keyup" ? 0 : dir);
    }
    function blur() {
      if (playing) pause(true);
    }
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [playing, panel]);
  const close = () => {
    if (playing) pause(false);
    else {
      if (panel === "Finish!") setLevel(Math.min(100, level + 1));
      setPanel("");
    }
  };
  const claimed = p.daily === today(),
    yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const day = claimed
    ? p.streak
    : p.daily === yesterday.toDateString()
      ? (p.streak % 7) + 1
      : 1;
  return (
    <main className="game">
      {!playing && (
        <>
          <header>
            <button className="profile" onClick={() => open("Profile")}>
              <span className="avatar">
                <Icon i={5} />
                <b>{rank}</b>
              </span>
              <span>
                {p.name}
                <small>
                  <em style={{ width: `${(total % 10) * 10}%` }} />
                  {total % 10} / 10 XP
                </small>
              </span>
            </button>
            <div className="wallet">
              {[p.coins, p.gems].map((n, i) => (
                <button
                  key={i}
                  onClick={() => open(i ? "Missions" : "Daily Gift")}
                >
                  <Icon i={6 + i} />
                  {n.toLocaleString("en-US")}
                  <span>
                    <Plus strokeWidth={4} />
                  </span>
                </button>
              ))}
              <button
                className="gear"
                aria-label="Settings"
                onClick={() => open("Settings")}
              >
                <Settings fill="white" color="#113768" strokeWidth={1.4} />
              </button>
            </div>
          </header>
          <section className="hero">
            <h1 aria-label="Wake Rush">
              <span data-title="WAKE">WAKE</span>
              <span data-title="RUSH">RUSH</span>
            </h1>
            <button className="play" onClick={() => start(level)}>
              <Play fill="white" strokeWidth={3} /> PLAY
            </button>
            <button className="course" onClick={() => open("Map")}>
              <Flag size={17} fill="white" /> Level {level} <span>•</span>{" "}
              {bays[Math.floor((level - 1) / 10)]}
            </button>
          </section>
          <nav>
            {labels.map((l, i) => (
              <button key={i} onClick={() => open(l)}>
                <Icon i={i} />
                {l}
                {((i === 4 && !claimed) ||
                  (i === 2 &&
                    quests.some(
                      ([, v, n], j) => v >= n && !p.claimed.includes(j),
                    ))) && <b>!</b>}
              </button>
            ))}
          </nav>
        </>
      )}
      {playing && (
        <>
          <canvas ref={canvas} />
          <div className="hud">
            <button aria-label="Pause" onClick={() => pause(true)}>
              <Pause fill="white" />
            </button>
            <div>
              LV {level} · {hud?.time}s{" "}
              <progress max={100} value={hud?.progress || 0} />
            </div>
            <div>
              <Icon i={6} />
              {hud?.coins} / {hud?.total}
            </div>
          </div>
          <strong className="signal">{hud?.message}</strong>
          <div className="steer">
            {[-1, 1].map((d) => (
              <button
                aria-label={d < 0 ? "Left" : "Right"}
                key={d}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  game.current?.turn(d);
                }}
                onLostPointerCapture={() => game.current?.turn(0)}
              >
                {d < 0 ? <ChevronLeft /> : <ChevronRight />}
              </button>
            ))}
            <span>
              {hud?.speed} km/h
              <br />
              <small>← A &nbsp; STEER &nbsp; D →</small>
            </span>
          </div>
        </>
      )}
      {panel && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <section className="modal" role="dialog" aria-label={panel}>
            <button className="close" aria-label="Close" onClick={close}>
              <X />
            </button>
            <h2>{panel}</h2>
            {panel === "Map" && (
              <>
                <div className="row">
                  <button disabled={!zone} onClick={() => setZone(zone - 1)}>
                    <ChevronLeft />
                  </button>
                  {bays[zone]}
                  <button
                    disabled={zone === 9}
                    onClick={() => setZone(zone + 1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <div className="grid">
                  {Array.from({ length: 10 }, (_, i) => zone * 10 + i + 1).map(
                    (n) => (
                      <button
                        key={n}
                        className={level === n ? "selected" : ""}
                        disabled={n > unlocked}
                        onClick={() => start(n)}
                      >
                        {n}
                        {n > unlocked ? (
                          <Lock size={16} />
                        ) : (
                          <Stars n={p.stars[n - 1] || 0} />
                        )}
                      </button>
                    ),
                  )}
                </div>
                Win each race to unlock the next level.
              </>
            )}
            {panel === "Garage" && (
              <>
                <div className="money">
                  <Icon i={6} />
                  {p.coins}
                  <Icon i={7} />
                  {p.gems}
                </div>
                <Icon i={8} />
                <p>Hull paint · 25 gems per new color</p>
                <div className="colors">
                  {paints.map((c, i) => (
                    <button
                      aria-label={`Paint ${i + 1}`}
                      style={{ background: c }}
                      className={i === p.paint ? "selected" : ""}
                      key={i}
                      onClick={() =>
                        p.owned.includes(i)
                          ? save({ paint: i })
                          : p.gems >= 25
                            ? save({
                                paint: i,
                                gems: p.gems - 25,
                                owned: [...p.owned, i],
                              })
                            : toast("Earn gems in Missions")
                      }
                    >
                      {!p.owned.includes(i) && <Lock size={16} />}
                    </button>
                  ))}
                </div>
                {(["engine", "handling"] as const).map((k) => {
                  const price = (p[k] + 1) * 250;
                  return (
                    <div key={k} className="row">
                      {k} {p[k]}/5
                      <button
                        disabled={p[k] === 5}
                        onClick={() =>
                          p.coins >= price
                            ? save({ coins: p.coins - price, [k]: p[k] + 1 })
                            : toast("Race to earn more coins")
                        }
                      >
                        {p[k] === 5 ? "Max" : `+ ${price} coins`}
                      </button>
                    </div>
                  );
                })}
              </>
            )}
            {panel === "Missions" &&
              quests.map(([name, v, n], i) => (
                <div className="row" key={i}>
                  {name}
                  <button
                    disabled={v < n || p.claimed.includes(i)}
                    onClick={() =>
                      save({ gems: p.gems + 15, claimed: [...p.claimed, i] })
                    }
                  >
                    {p.claimed.includes(i)
                      ? "Claimed"
                      : v < n
                        ? `${v}/${n}`
                        : "+15 gems"}
                  </button>
                </div>
              ))}
            {panel === "Daily Gift" && (
              <>
                <Icon i={4} />
                <h3>Day {day} of 7</h3>
                <p>
                  Visit every day to build a streak and earn more coins. Get 25
                  bonus gems on day 7!
                </p>
                <button
                  className="primary"
                  disabled={claimed}
                  onClick={() => {
                    save({
                      coins: p.coins + day * 100,
                      gems: p.gems + (day === 7 ? 25 : 0),
                      daily: today(),
                      streak: day,
                    });
                    beep(820);
                  }}
                >
                  {claimed
                    ? "Claimed · Come back tomorrow"
                    : `Claim ${day * 100} coins`}
                </button>
              </>
            )}
            {panel === "Leaderboard" && (
              <>
                <p>Global · Top 50 by stars</p>
                {status}
                {board.map((r, i) => (
                  <div className="row" key={i}>
                    #{i + 1} {r.name}
                    <span>
                      LV {r.level} · {r.stars} ★
                    </span>
                  </div>
                ))}
              </>
            )}
            {panel === "Profile" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const name = String(
                    new FormData(e.currentTarget).get("name"),
                  ).trim();
                  if (name) {
                    save({ name });
                    close();
                  } else toast("Enter a racer name");
                }}
              >
                <Icon i={5} />
                <p>
                  Rank {rank} · {total} stars · {p.runs} races
                </p>
                <p>Earn 1 XP for each new star.</p>
                <label>
                  Public racer name
                  <input
                    name="name"
                    defaultValue={p.name}
                    maxLength={16}
                    required
                  />
                </label>
                <button className="primary">Save</button>
              </form>
            )}
            {panel === "Settings" && (
              <>
                <button
                  className="row"
                  onClick={() => save({ sound: !p.sound })}
                >
                  Sound {p.sound ? "on" : "off"}
                  {p.sound ? <Volume2 /> : <VolumeX />}
                </button>
                <a className="row" href="/guide">
                  Racing guide & privacy
                  <CircleHelp />
                </a>
                <p>
                  Steer with A / D, ← / → or touch. Dodge red crates, grab coins
                  and hit cyan boosts. Beat the clock!
                </p>
              </>
            )}
            {panel === "Paused" && (
              <>
                <p>
                  Level {level} · {bays[Math.floor((level - 1) / 10)]}
                </p>
                <button className="primary" onClick={close}>
                  Resume
                </button>
                <button
                  className="row"
                  onClick={() => {
                    setPlaying(false);
                    setPanel("");
                  }}
                >
                  Exit to menu
                  <Home />
                </button>
              </>
            )}
            {panel === "Graphics unavailable" && (
              <p>Enable WebGL 2 in your browser to race.</p>
            )}
            {(panel === "Finish!" || panel === "Time’s up") && hud && (
              <>
                <Stars n={rating} />
                <p>
                  Level {level} · +{hud.coins * 5 + (rating ? 100 : 0)} coins
                </p>
                <p>
                  Coins {hud.coins}/{hud.total} · {hud.hits} collisions
                </p>
                <p>
                  Finish, collect half the coins and avoid collisions for all
                  three stars.
                </p>
                <button
                  className="primary"
                  onClick={() =>
                    start(rating && level < 100 ? level + 1 : level)
                  }
                >
                  {rating && level < 100 ? "Next level" : "Retry"}
                </button>
                <div className="row">
                  <button onClick={close}>
                    <Home /> Menu
                  </button>
                  <button onClick={() => start(level)}>
                    <RotateCcw /> Replay
                  </button>
                </div>
              </>
            )}
            {notice && <div className="toast">{notice}</div>}
          </section>
        </div>
      )}
    </main>
  );
}
