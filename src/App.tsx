import { useEffect, useRef, useState } from 'react';

type Side = 'left' | 'center' | 'right';
type Motion = { kind: 'player' | 'opponent'; side: Side; keeperSide: Side; power: number; started: number };
type Visual = { ballX: number; ballY: number; ballScale: number; shooterX: number; keeperX: number; keeperTilt: number; keeperScaleY: number };

const SIDES: Side[] = ['left', 'center', 'right'];
const SIDE_X: Record<Side, number> = { left: 28, center: 50, right: 72 };
const sideLabel: Record<Side, string> = { left: 'ЛЕВО', center: 'ЦЕНТР', right: 'ПРАВО' };

export default function App() {
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'shoot' | 'defend' | 'result'>('shoot');
  const [direction, setDirection] = useState<Side>('center');
  const [diveDirection, setDiveDirection] = useState<Side>('center');
  const [power, setPower] = useState(50);
  const [powerUp, setPowerUp] = useState(true);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [message, setMessage] = useState('ТВОЙ УДАР');
  const [motion, setMotion] = useState<Motion | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState('');
  const [gameOver, setGameOver] = useState(false);
  const [visual, setVisual] = useState<Visual>({ ballX: 50, ballY: 67.2, ballScale: 1, shooterX: 37.5, keeperX: 50, keeperTilt: 0, keeperScaleY: 1 });
  const powerRef = useRef(50);
  const powerDirection = useRef(1);
  const motionDone = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (phase !== 'shoot' || busy) return;
    const timer = window.setInterval(() => {
      const next = powerRef.current + powerDirection.current * 1.8;
      if (next >= 100) { powerRef.current = 100; powerDirection.current = -1; }
      else if (next <= 0) { powerRef.current = 0; powerDirection.current = 1; }
      else powerRef.current = next;
      setPower(Math.round(powerRef.current));
    }, 28);
    return () => window.clearInterval(timer);
  }, [phase, busy]);

  useEffect(() => {
    if (!motion) return;
    let frame = 0;
    const start = motion.started;
    const duration = motion.kind === 'player' ? 1350 : 1250;
    const animate = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - t, 2.2);
      const targetX = SIDE_X[motion.side];
      const startY = 67.2;
      const weakShot = motion.kind === 'player' && motion.power < 42;
      const overhitShot = motion.kind === 'player' && motion.power > 82;

      // Three visibly different flight paths:
      // weak: short roll that stops well before the goal;
      // normal: reaches the selected area of the goal;
      // overhit: rises above the crossbar or bends wide outside the posts.
      let x: number;
      let y: number;
      let scale: number;

      if (weakShot) {
        const roll = 1 - Math.pow(1 - t, 2.4);
        const travel = 5 + (motion.power / 42) * 7;
        x = 50 + (targetX - 50) * roll * 0.28;
        y = startY - travel * roll;
        // A tiny settling movement makes it read as a ball losing speed on grass.
        y += t > 0.78 ? Math.sin((t - 0.78) * Math.PI * 5) * 0.22 : 0;
        scale = 1 - 0.07 * roll;
      } else if (overhitShot) {
        const fly = 1 - Math.pow(1 - t, 1.65);
        const excess = (motion.power - 82) / 18;
        const wideDirection = motion.side === 'left' ? -1 : motion.side === 'right' ? 1 : (Math.random() < 0.5 ? -1 : 1);
        const lateralMiss = motion.side === 'center' ? 13 + 7 * excess : 18 + 10 * excess;
        x = 50 + (targetX - 50) * fly + wideDirection * lateralMiss * fly;
        // Crosses the goal plane far above the crossbar, not into the net.
        y = startY - (43 + 13 * excess) * fly - 8 * Math.sin(Math.PI * t);
        scale = 1 - 0.38 * fly;
      } else {
        const fly = 1 - Math.pow(1 - t, 2.2);
        const arc = 7.5 * Math.sin(Math.PI * t);
        x = 50 + (targetX - 50) * fly;
        y = startY + (37.5 - startY) * fly - arc;
        scale = 1 - 0.24 * fly;
      }
      const dive = motion.keeperSide === 'left' ? -1 : motion.keeperSide === 'right' ? 1 : 0;
      setVisual({
        ballX: x, ballY: y, ballScale: scale,
        shooterX: motion.kind === 'player' ? 37.5 + 12 * Math.min(1, t * 2.5) : 37.5,
        keeperX: 50 + dive * 13 * ease,
        keeperTilt: dive * 58 * ease,
        keeperScaleY: 1 - 0.12 * ease
      });
      if (t < 1) frame = requestAnimationFrame(animate);
      else {
        setMotion(null);
        motionDone.current?.();
        motionDone.current = null;
      }
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [motion]);

  const resetVisual = () => setVisual({ ballX: 50, ballY: 67.2, ballScale: 1, shooterX: 37.5, keeperX: 50, keeperTilt: 0, keeperScaleY: 1 });

  const startMotion = (next: Motion, done: () => void) => {
    if (busy) return;
    setBusy(true);
    motionDone.current = done;
    setMotion(next);
  };

  const kick = () => {
    if (phase !== 'shoot' || busy) return;
    const kickPower = powerRef.current;
    setMessage('УДАР!');
    const aiKeeperSide = SIDES[Math.floor(Math.random() * SIDES.length)];
    startMotion({ kind: 'player', side: direction, keeperSide: aiKeeperSide, power: kickPower, started: performance.now() }, () => {
      const accurate = kickPower >= 42 && kickPower <= 82;
      const saved = accurate && aiKeeperSide === direction;
      const scored = accurate && !saved;
      if (scored) setPlayerScore(v => v + 1);
      setLastResult(scored ? 'ГОЛ!' : saved ? 'ВРАТАРЬ ОТБИЛ!' : kickPower < 42 ? 'СЛАБЫЙ УДАР' : 'ПЕРЕЛЁТ!');
      setMessage(scored ? 'ГОЛ!' : saved ? 'СЕЙВ ВРАТАРЯ' : 'МИМО ВОРОТ');
      window.setTimeout(() => {
        resetVisual();
        setBusy(false);
        setPhase('defend');
        setMessage('ТЕПЕРЬ ЗАЩИЩАЙСЯ');
        setLastResult('');
      }, 650);
    });
  };

  const defend = () => {
    if (phase !== 'defend' || busy) return;
    const aiSide = SIDES[Math.floor(Math.random() * SIDES.length)];
    setMessage('СОПЕРНИК БЬЁТ!');
    startMotion({ kind: 'opponent', side: aiSide, keeperSide: diveDirection, power: 62, started: performance.now() }, () => {
      const saved = diveDirection === aiSide;
      if (!saved) setAiScore(v => v + 1);
      setLastResult(saved ? 'ТЫ ОТБИЛ УДАР!' : 'СОПЕРНИК ЗАБИЛ');
      setMessage(saved ? 'ОТЛИЧНЫЙ СЕЙВ!' : 'ГОЛ СОПЕРНИКА');
      window.setTimeout(() => {
        resetVisual();
        setBusy(false);
        setLastResult('');
        if (round >= 5) {
          setPhase('result');
          setGameOver(true);
          setMessage('МАТЧ ОКОНЧЕН');
        } else {
          setRound(v => v + 1);
          setPhase('shoot');
          setMessage('ТВОЙ УДАР');
          setDirection('center');
          setDiveDirection('center');
          powerRef.current = 50;
          setPower(50);
        }
      }, 700);
    });
  };

  const restart = () => {
    setRound(1); setPlayerScore(0); setAiScore(0); setPhase('shoot'); setDirection('center'); setDiveDirection('center');
    setPower(50); powerRef.current = 50; setMessage('ТВОЙ УДАР'); setGameOver(false); setBusy(false); setLastResult(''); resetVisual();
  };

  return (
    <main className="game-screen">
      <header className="game-header">
        <span className="brand-ball">⚽</span>
        <h1>PENALTY <span>MONEY</span></h1>
        <div className="score-pill"><b>{playerScore}</b><i>:</i><b>{aiScore}</b></div>
      </header>
      <section className="match-bar">
        <div><small>РАУНД</small><strong>{round} / 5</strong></div>
        <div className="turn-label">{message}</div>
        <div className="teams"><span>ТЫ</span><b>{playerScore}</b><span>ROOKIE AI</span><b>{aiScore}</b></div>
      </section>
      <section className="stadium" aria-label="Игровое поле">
        <div className="stadium-art">
          <img className="stadium-background" src="/penalty-money/Симметричный футбольный стадион с воротами.png" alt="Футбольный стадион" />
          <img className="match-ball" src="/penalty-money/%D0%A0%D0%B5%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D0%B8%D1%87%D0%BD%D1%8B%D0%B9%20%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9%20%D0%BC%D1%8F%D1%87%20%D0%BD%D0%B0%20%D0%BF%D1%80%D0%BE%D0%B7%D1%80%D0%B0%D1%87%D0%BD%D0%BE%D0%BC%20%D1%84%D0%BE%D0%BD%D0%B5.png" alt="Мяч" style={{ left: visual.ballX + '%', top: visual.ballY + '%', width: (5.5 * visual.ballScale) + '%' }} />
          <img className="goalkeeper" src="/penalty-money/Jalkapallomaalivahti%20valmis%20torjuntaan.png" alt="Вратарь" style={{ left: visual.keeperX + '%', transform: 'translateX(-50%) rotate(' + visual.keeperTilt + 'deg) scaleY(' + visual.keeperScaleY + ')' }} />
          <img className="shooter" src="/penalty-money/Футболист%20в%20бело-зелёной%20форме%20%E2%84%9610.png" alt="Игрок номер 10" style={{ left: visual.shooterX + '%' }} />
        </div>
      </section>
      <section className="controls">
        {phase === 'shoot' && !gameOver && <>
          <div className="control-heading"><span>ВЫБЕРИ НАПРАВЛЕНИЕ</span><b>КУДА ПРОБЬЁМ?</b></div>
          <div className="direction-row">
            {SIDES.map(side => <button key={side} className={direction === side ? 'direction active' : 'direction'} onClick={() => setDirection(side)} disabled={busy}>{side === 'left' ? '←' : side === 'right' ? '→' : '↑'} <span>{sideLabel[side]}</span></button>)}
          </div>
          <div className="power-title"><span>СИЛА УДАРА</span><b>{power}%</b></div>
          <div className="power-track"><div className="power-zone" /><div className="power-marker" style={{ left: power + '%' }} /></div>
          <div className="power-labels"><span>СЛАБО</span><span>ИДЕАЛЬНО</span><span>СИЛЬНО</span></div>
          <button className="action-button" onClick={kick} disabled={busy}>⚡ ПРОБИТЬ</button>
        </>}
        {phase === 'defend' && !gameOver && <>
          <div className="control-heading"><span>ВЫБЕРИ НАПРАВЛЕНИЕ ПРЫЖКА</span><b>КУДА БУДЕМ ПРЫГАТЬ?</b></div>
          <div className="direction-row">
            {SIDES.map(side => <button key={side} className={diveDirection === side ? 'direction active' : 'direction'} onClick={() => setDiveDirection(side)} disabled={busy}>{side === 'left' ? '←' : side === 'right' ? '→' : '↑'} <span>{sideLabel[side]}</span></button>)}
          </div>
          <button className="action-button" onClick={defend} disabled={busy}>🧤 ЗАЩИЩАТЬ ВОРОТА</button>
        </>}
        {phase === 'result' && <div className="final-result"><h2>{playerScore > aiScore ? 'ПОБЕДА!' : playerScore < aiScore ? 'ПОРАЖЕНИЕ' : 'НИЧЬЯ'}</h2><p>Итоговый счёт {playerScore} : {aiScore}</p><button className="action-button" onClick={restart}>ИГРАТЬ ЕЩЁ</button></div>}
        {lastResult && <div className="last-result">{lastResult}</div>}
      </section>
    </main>
  );
}
