import { useEffect, useRef, useState } from 'react'
import FootballScene from './FootballScene'
import { Zap, Trophy, Shield, Target, RotateCcw, ArrowLeft, ArrowRight, ArrowUp, Hand } from 'lucide-react'

const zones = [
  { name: 'ЛЕВО', icon: ArrowLeft },
  { name: 'ЦЕНТР', icon: ArrowUp },
  { name: 'ПРАВО', icon: ArrowRight },
]
type Phase = 'shoot' | 'defend' | 'finished'
type Outcome = 'ГОЛ!' | 'СЕЙВ!' | 'МИМО!'
type LogItem = { n: number; role: string; outcome: Outcome }

export default function App() {
  const [phase, setPhase] = useState<Phase>('shoot')
  const [zone, setZone] = useState(1)
  const [power, setPower] = useState(10)
  const powerDirection = useRef(1)

  const [round, setRound] = useState(1)
  const [playerGoals, setPlayerGoals] = useState(0)
  const [aiGoals, setAiGoals] = useState(0)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [keeperZone, setKeeperZone] = useState<number | null>(null)
  const [ballZone, setBallZone] = useState<number | null>(null)
  const [log, setLog] = useState<LogItem[]>([])
  const [animating, setAnimating] = useState(false)

  useEffect(() => {
    if (phase !== 'shoot' || animating || outcome) return
    const timer = window.setInterval(() => {
      setPower(current => {
        let next = current + powerDirection.current * 2
        if (next >= 100) { next = 100; powerDirection.current = -1 }
        if (next <= 10) { next = 10; powerDirection.current = 1 }
        return next
      })
    }, 28)
    return () => window.clearInterval(timer)
  }, [phase, animating, outcome])

  function finishTurn(next: Outcome, role: string, n: number) {
    setOutcome(next)
    setLog(items => [...items, { n, role, outcome: next }])
    window.setTimeout(() => {
      setOutcome(null)
      setBallZone(null)
      setKeeperZone(null)
      setZone(1)
      if (role === 'ТВОЙ УДАР') {
        setPhase('defend')
      } else if (round < 5) {
        setRound(v => v + 1)
        setPhase('shoot')
      } else {
        setPhase('finished')
      }
    }, 1400)
    if (next === 'ГОЛ!') {
      if (role === 'ТВОЙ УДАР') setPlayerGoals(v => v + 1)
      else setAiGoals(v => v + 1)
    }
    setAnimating(false)
  }

  function shoot() {
    if (phase !== 'shoot' || animating || outcome) return
    const keeper = Math.floor(Math.random() * 3)
    const tooWeak = power < 34
    const tooStrong = power > 86
    const edgeMissChance = power < 45 ? (45 - power) / 35 * 0.12 : power > 78 ? (power - 78) / 22 * 0.72 : 0
    const miss = tooWeak || tooStrong || Math.random() < edgeMissChance
    setKeeperZone(keeper)
    setBallZone(zone)
    setAnimating(true)
    window.setTimeout(() => finishTurn(miss ? 'МИМО!' : keeper === zone ? 'СЕЙВ!' : 'ГОЛ!', 'ТВОЙ УДАР', round), 1050)
  }

  function defend() {
    if (phase !== 'defend' || animating || outcome) return
    const aiShot = Math.floor(Math.random() * 3)
    const miss = Math.random() < 0.07
    setBallZone(aiShot)
    setKeeperZone(zone)
    setAnimating(true)
    window.setTimeout(() => finishTurn(miss ? 'МИМО!' : aiShot === zone ? 'СЕЙВ!' : 'ГОЛ!', 'УДАР СОПЕРНИКА', round), 1050)
  }

  function reset() {
    setPhase('shoot'); setZone(1); setPower(10); powerDirection.current = 1; setRound(1)
    setPlayerGoals(0); setAiGoals(0); setOutcome(null)
    setKeeperZone(null); setBallZone(null); setLog([]); setAnimating(false)
  }

  const isWin = playerGoals > aiGoals
  const isDraw = playerGoals === aiGoals

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">P</span><span>PENALTY<span className="green">MONEY</span></span></a>
        <div className="top-meta"><span className="live-dot" /> MATCH MODE</div>
        <div className="profile"><span className="avatar">V</span><span>PLAYER</span></div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> THE MOMENT IS YOURS</div>
        <h1>ONE SHOT.<br/><em>ONE</em> CHANCE.</h1>
        <p className="sub">Пять ударов. Пять сейвов. Докажи, кто здесь чемпион.</p>
      </section>

      <section className="scoreboard">
        <div><small>ТЫ</small><strong>{playerGoals}</strong></div>
        <div className="score-mid"><span>РАУНД</span><b>{round} / 5</b><i>{phase === 'shoot' ? 'ТВОЙ УДАР' : phase === 'defend' ? 'ТЫ В ВОРОТАХ' : 'МАТЧ ОКОНЧЕН'}</i></div>
        <div><small>СОПЕРНИК</small><strong>{aiGoals}</strong></div>
      </section>

      <section className="game-layout">
        <div className="stadium-card">
          <div className="stadium-head"><span><span className="live-dot"/> PENALTY ARENA</span><span>{phase === 'shoot' ? 'АТАКА' : phase === 'defend' ? 'ЗАЩИТА' : 'ФИНАЛ'}</span></div>
          <FootballScene animating={animating} ballZone={ballZone} keeperZone={keeperZone} phase={phase} />
          <div className="stadium-foot"><span><i/> {phase === 'shoot' ? 'ТЫ БЬЁШЬ' : phase === 'defend' ? 'ОТРАЗИ УДАР' : 'МАТЧ ЗАВЕРШЁН'}</span><span>VS <b>ROOKIE AI</b></span></div>
        </div>

        <aside className="control-card">
          <div className="panel-title">{phase === 'defend' ? <Shield size={17}/> : <Target size={17}/>} {phase === 'defend' ? 'ЗАЩИТА ВОРОТ' : phase === 'finished' ? 'РЕЗУЛЬТАТ МАТЧА' : 'ПОДГОТОВЬ УДАР'}</div>
          {phase !== 'finished' ? <>
            <p className="hint">{phase === 'shoot' ? 'ВЫБЕРИ, КУДА НАПРАВИТЬ МЯЧ' : 'ВЫБЕРИ, КУДА ПРЫГНЕТ ВРАТАРЬ'}</p>
            <div className="zone-grid">
              {zones.map(({ name, icon: Icon }, i) => <button key={name} className={zone === i ? 'zone selected' : 'zone'} onClick={() => setZone(i)} disabled={animating || !!outcome}><Icon size={20}/><span>{name}</span></button>)}
            </div>
            {phase === 'shoot' && <><div className="power-row"><span>СИЛА УДАРА</span><strong>{power}%</strong></div><div className="power-meter" aria-label={`Сила удара ${power}%`}><div className="power-meter-track"><div className="power-meter-fill" style={{ width: `${power}%` }}/><div className="power-optimal" /></div></div><div className="range-labels"><span>СЛАБО — НЕ ДОКАТИТСЯ</span><span>СИЛЬНО — МИМО</span></div><div className="power-hint">Нажми «ПРОБИТЬ», когда шкала в зелёной зоне</div></>}
            {!outcome ? <button className="shoot-btn" onClick={phase === 'shoot' ? shoot : defend} disabled={animating}>{phase === 'shoot' ? <><Zap size={18} fill="currentColor"/> ПРОБИТЬ</> : <><Hand size={18}/> ПРЫГНУТЬ И ОТБИТЬ</>}</button> : <div className={outcome === 'ГОЛ!' ? 'result success' : 'result'}><strong>{outcome}</strong><span>{outcome === 'ГОЛ!' ? 'Мяч в сетке!' : outcome === 'СЕЙВ!' ? 'Отличная реакция!' : power < 34 ? 'Слишком слабый удар — мяч не докатился до ворот.' : power > 86 ? 'Слишком сильный удар — мяч перелетел ворота.' : 'Мяч прошёл мимо ворот.'}</span></div>}
            {animating && <div className="action-status">УДАР! СМОТРИ ЗА МЯЧОМ…</div>}
          </> : <div className="final-result"><strong>{isWin ? 'ПОБЕДА!' : isDraw ? 'НИЧЬЯ!' : 'ПОРАЖЕНИЕ'}</strong><p>Итоговый счёт {playerGoals} : {aiGoals}</p><button className="shoot-btn" onClick={reset}><RotateCcw size={16}/> ИГРАТЬ ЕЩЁ</button></div>}
          <div className="tip"><Shield size={15}/> Сначала пробей пенальти, затем встань на ворота и попробуй отбить удар соперника.</div>
        </aside>
      </section>

      <section className="stats">
        <div><span><Trophy size={16}/> ТВОИ ГОЛЫ</span><strong>{playerGoals}<small> / 5</small></strong></div>
        <div><span><Shield size={16}/> ТВОИ СЕЙВЫ</span><strong>{log.filter(x => x.role === 'УДАР СОПЕРНИКА' && x.outcome === 'СЕЙВ!').length}<small> / 5</small></strong></div>
        <div><span><Target size={16}/> УДАРЫ</span><strong>{log.filter(x => x.role === 'ТВОЙ УДАР').length}<small> / 5</small></strong></div>
      </section>
      <footer>© 2026 PENALTY MONEY <span>BUILT FOR THE LOVE OF THE GAME</span></footer>
    </main>
  )
}
