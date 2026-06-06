import { useState, useEffect, useRef, useCallback } from "react";

const COLORS = ["#ff2d6b", "#00f0ff", "#ffe600", "#7c3aff"];
const COLORS_DIM = ["#3a0010", "#002a30", "#2a2400", "#12003a"];
const TILE_COLOR = [0, 1, 2, 0, 3, 1, 2, 3, 0]; // which color each tile uses

const ICONS = ["◆", "●", "▲", "◆", "★", "●", "▲", "★", "◆"];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export default function EchoGame() {
  const [sequence, setSequence] = useState([]);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | showing | input | gameover
  const [litTiles, setLitTiles] = useState([]);
  const [playerPos, setPlayerPos] = useState(0);
  const [statusMsg, setStatusMsg] = useState("PRESS START");
  const [statusType, setStatusType] = useState(""); // "" | warn | success
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [wrongTile, setWrongTile] = useState(null);
  const [correctFlash, setCorrectFlash] = useState(null);
  const [gameOverData, setGameOverData] = useState(null);

  const phaseRef = useRef(phase);
  const sequenceRef = useRef(sequence);
  const playerPosRef = useRef(playerPos);
  const scoreRef = useRef(score);
  const levelRef = useRef(level);
  const inputLocked = useRef(false);

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { sequenceRef.current = sequence; }, [sequence]);
  useEffect(() => { playerPosRef.current = playerPos; }, [playerPos]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { levelRef.current = level; }, [level]);

  function getSpeed(lvl) {
    if (lvl <= 3) return 700;
    if (lvl <= 6) return 550;
    if (lvl <= 10) return 420;
    if (lvl <= 15) return 320;
    return 240;
  }

  const playSequence = useCallback(async (seq, lvl) => {
    setPhase("showing");
    setStatusMsg("WATCH THE SEQUENCE…");
    setStatusType("");
    setProgress({ done: 0, total: seq.length });

    const speed = getSpeed(lvl);
    const gap = Math.max(speed * 0.35, 100);

    for (let i = 0; i < seq.length; i++) {
      await sleep(gap);
      setLitTiles([seq[i]]);
      setProgress({ done: i + 1, total: seq.length });
      await sleep(speed * 0.65);
      setLitTiles([]);
      await sleep(60);
    }

    await sleep(350);
    setPhase("input");
    setStatusMsg("YOUR TURN — REPEAT THE SEQUENCE");
    setProgress({ done: 0, total: seq.length });
    inputLocked.current = false;
  }, []);

  async function startGame() {
    inputLocked.current = false;
    const firstSeq = [Math.floor(Math.random() * 9)];
    setSequence(firstSeq);
    setLevel(1);
    setScore(0);
    setPlayerPos(0);
    setLitTiles([]);
    setWrongTile(null);
    setCorrectFlash(null);
    setGameOverData(null);
    setStatusMsg("GET READY…");
    setStatusType("");
    await sleep(600);
    playSequence(firstSeq, 1);
  }

  async function handleTileClick(tileIdx) {
    if (phaseRef.current !== "input" || inputLocked.current) return;
    inputLocked.current = true;

    const pos = playerPosRef.current;
    const seq = sequenceRef.current;
    const currentScore = scoreRef.current;
    const currentLevel = levelRef.current;

    if (tileIdx === seq[pos]) {
      // Correct
      setCorrectFlash(tileIdx);
      setLitTiles([tileIdx]);
      await sleep(220);
      setLitTiles([]);
      setCorrectFlash(null);

      const newPos = pos + 1;
      setProgress({ done: newPos, total: seq.length });

      if (newPos === seq.length) {
        // Level complete
        const newScore = currentScore + currentLevel * 10;
        const newLevel = currentLevel + 1;
        setScore(newScore);
        scoreRef.current = newScore;
        if (newScore > best) setBest(newScore);
        setStatusMsg(`✓ LEVEL ${currentLevel} CLEAR!`);
        setStatusType("success");
        await sleep(900);
        setLevel(newLevel);
        levelRef.current = newLevel;
        const newSeq = [...seq, Math.floor(Math.random() * 9)];
        setSequence(newSeq);
        setPlayerPos(0);
        playerPosRef.current = 0;
        await sleep(300);
        playSequence(newSeq, newLevel);
      } else {
        setPlayerPos(newPos);
        playerPosRef.current = newPos;
        inputLocked.current = false;
      }
    } else {
      // Wrong
      setWrongTile(tileIdx);
      setLitTiles([tileIdx]);
      await sleep(180);
      setLitTiles([seq[pos]]);
      setWrongTile(null);
      await sleep(500);
      setLitTiles([]);
      setPhase("gameover");
      setStatusMsg("WRONG! GAME OVER");
      setStatusType("warn");
      await sleep(700);
      setGameOverData({ score: currentScore, level: currentLevel });
    }
  }

  const speedTier = level <= 3 ? 0 : level <= 6 ? 1 : level <= 10 ? 2 : level <= 15 ? 3 : 4;

  return (
    <div style={{
      background: "#080810",
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      padding: "20px",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Grid BG */}
      <div style={{
        position: "fixed", inset: 0,
        backgroundImage: "linear-gradient(rgba(0,240,255,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(0,240,255,0.04) 1px,transparent 1px)",
        backgroundSize: "48px 48px",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "fixed", inset: 0,
        background: "radial-gradient(ellipse 80% 60% at 50% 50%,transparent 40%,rgba(8,8,16,0.9) 100%)",
        pointerEvents: "none",
      }} />

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>

        {/* Title */}
        <div style={{ textAlign: "center" }}>
          <div style={{
            fontSize: "clamp(2.4rem,8vw,3.8rem)",
            fontWeight: 900,
            letterSpacing: "0.3em",
            background: "linear-gradient(90deg,#ff2d6b,#00f0ff)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            filter: "drop-shadow(0 0 18px rgba(0,240,255,0.4))",
            lineHeight: 1,
          }}>ECHO</div>
          <div style={{ fontSize: "0.65rem", letterSpacing: "0.4em", color: "#44445a", marginTop: 5, textTransform: "uppercase" }}>
            Watch · Remember · Repeat
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
          {[["LEVEL", level, "#00f0ff"], ["SCORE", score, "#00f0ff"], ["BEST", best, "#ffe600"]].map(([lbl, val, col]) => (
            <div key={lbl} style={{ textAlign: "center" }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, color: col, lineHeight: 1, textShadow: `0 0 18px ${col}66` }}>{val}</div>
              <div style={{ fontSize: "0.58rem", letterSpacing: "0.25em", color: "#44445a", marginTop: 2 }}>{lbl}</div>
            </div>
          ))}
        </div>

        {/* Status */}
        <div style={{
          fontSize: "0.78rem",
          letterSpacing: "0.18em",
          color: statusType === "warn" ? "#ff2d6b" : statusType === "success" ? "#ffe600" : "#00f0ff",
          textShadow: `0 0 12px ${statusType === "warn" ? "#ff2d6b" : statusType === "success" ? "#ffe600" : "#00f0ff"}88`,
          minHeight: 22,
          textAlign: "center",
          fontWeight: 600,
        }}>{statusMsg}</div>

        {/* Progress */}
        <div style={{ width: "100%", maxWidth: 340 }}>
          <div style={{ height: 3, background: "#44445a", borderRadius: 2, overflow: "hidden", marginBottom: 4 }}>
            <div style={{
              height: "100%",
              background: "linear-gradient(90deg,#ff2d6b,#00f0ff)",
              borderRadius: 2,
              width: progress.total > 0 ? `${(progress.done / progress.total) * 100}%` : "0%",
              transition: "width 0.25s",
            }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.58rem", color: "#44445a", letterSpacing: "0.1em" }}>
            <span>{progress.done}</span>
            <span>{progress.total} TILES</span>
          </div>
        </div>

        {/* GRID */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 10,
          padding: 14,
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(0,240,255,0.08)",
          borderRadius: 16,
          boxShadow: "0 0 60px rgba(0,0,0,0.6)",
        }}>
          {Array.from({ length: 9 }, (_, i) => {
            const isLit = litTiles.includes(i);
            const col = COLORS[TILE_COLOR[i]];
            const colDim = COLORS_DIM[TILE_COLOR[i]];
            const isWrong = wrongTile === i;
            const isCorrect = correctFlash === i;

            return (
              <div
                key={i}
                onClick={() => handleTileClick(i)}
                style={{
                  width: "clamp(82px,19vw,106px)",
                  height: "clamp(82px,19vw,106px)",
                  borderRadius: 12,
                  cursor: phase === "input" ? "pointer" : "default",
                  border: `2px solid ${isLit ? col : col + "33"}`,
                  background: isLit ? col : colDim,
                  boxShadow: isLit ? `0 0 28px ${col}, 0 0 60px ${col}44, inset 0 0 20px rgba(255,255,255,0.15)` : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.6rem",
                  color: isLit ? "rgba(0,0,0,0.5)" : col + "33",
                  transition: "background 0.1s, box-shadow 0.1s, border-color 0.1s",
                  transform: isWrong ? "scale(0.92)" : isCorrect ? "scale(1.07)" : "scale(1)",
                  userSelect: "none",
                  WebkitUserSelect: "none",
                }}
              >
                {ICONS[i]}
              </div>
            );
          })}
        </div>

        {/* Speed indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.6rem", color: "#44445a", letterSpacing: "0.2em" }}>
          SPEED
          <div style={{ display: "flex", gap: 4 }}>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} style={{
                width: 6, height: 6, borderRadius: "50%",
                background: i <= speedTier ? "#ffe600" : "#44445a",
                boxShadow: i <= speedTier ? "0 0 6px #ffe600" : "none",
                transition: "background 0.3s",
              }} />
            ))}
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={startGame}
            style={{
              fontWeight: 700,
              fontSize: "0.72rem",
              letterSpacing: "0.15em",
              padding: "11px 28px",
              borderRadius: 8,
              border: "1px solid #00f0ff",
              color: "#00f0ff",
              background: "transparent",
              cursor: "pointer",
              textShadow: "0 0 8px rgba(0,240,255,0.4)",
              boxShadow: "0 0 16px rgba(0,240,255,0.1)",
            }}
          >
            {phase === "idle" || phase === "gameover" ? "START GAME" : "RESTART"}
          </button>
        </div>

        {/* GAME OVER CARD */}
        {gameOverData && (
          <div style={{
            position: "fixed", inset: 0, zIndex: 20,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(8,8,16,0.88)", backdropFilter: "blur(8px)",
          }}>
            <div style={{
              textAlign: "center", padding: "40px 48px",
              border: "1px solid rgba(0,240,255,0.15)", borderRadius: 20,
              background: "rgba(12,12,22,0.97)", maxWidth: 320,
              boxShadow: "0 0 80px rgba(0,0,0,0.8)",
            }}>
              <div style={{ fontSize: "2.8rem", marginBottom: 10 }}>
                {gameOverData.score >= best && gameOverData.score > 0 ? "🏆" : "💀"}
              </div>
              <div style={{
                fontSize: "1.6rem", fontWeight: 900, letterSpacing: "0.2em",
                background: "linear-gradient(90deg,#ff2d6b,#00f0ff)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                backgroundClip: "text", marginBottom: 10,
              }}>
                {gameOverData.score >= best && gameOverData.score > 0 ? "NEW BEST!" : "GAME OVER"}
              </div>
              <div style={{ fontSize: "3rem", fontWeight: 700, color: "#ffe600", textShadow: "0 0 20px #ffe60088", marginBottom: 4 }}>
                {gameOverData.score}
              </div>
              <div style={{ fontSize: "0.6rem", letterSpacing: "0.3em", color: "#44445a", marginBottom: 16 }}>SCORE</div>
              <div style={{ fontSize: "0.85rem", color: "#888", lineHeight: 1.9, marginBottom: 22 }}>
                You reached <span style={{ color: "#00f0ff" }}>level {gameOverData.level}</span>.<br />
                {gameOverData.level <= 2 ? "Keep training!" : gameOverData.level <= 5 ? "Nice memory!" : "Outstanding focus!"}
              </div>
              <button
                onClick={startGame}
                style={{
                  width: "100%", padding: "12px",
                  borderRadius: 8, border: "1px solid #00f0ff",
                  background: "transparent", color: "#00f0ff",
                  cursor: "pointer", fontWeight: 700,
                  fontSize: "0.72rem", letterSpacing: "0.15em",
                }}
              >
                PLAY AGAIN
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}