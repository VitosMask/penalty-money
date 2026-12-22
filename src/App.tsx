import { useEffect, useRef, useState } from 'react'
import FootballScene from './PhaserFootballScene'
import { ArrowLeft, ArrowRight, ArrowUp, Shield, Zap, RotateCcw, Trophy } from 'lucide-react'

const zones = [
  { name: 'ЛЕВО', icon: ArrowLeft },
  { name: 'ЦЕНТР', icon: ArrowUp },
  { name: 'ПРАВО', icon: ArrowRight },
]
type Phase = 'shoot' | 'defend' | 'finished'
type Outcome = 'ГОЛ!' | 'СЕЙВ!' | 'МИМО!'
type ShotQuality = 'weak' | 'normal' | 'strong' | null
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
  const [shotQuality, setShotQuality] = useState<ShotQuality>(null)
  const [plannedOutcome, setPlannedOutcome] = useState<Outcome | null>(null)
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
    if (next === 'ГОЛ!') {
      if (role === 'ТВОЙ УДАР') setPlayerGoals(v => v + 1)
      else setAiGoals(v => v + 1)
    }
    setAnimating(false)
    window.setTimeout(() => {
      setOutcome(null)
      setBallZone(null)
      setKeeperZone(null)
      setShotQuality(null)
      setPlannedOutcome(null)
      setZone(1)
      if (role === 'ТВОЙ УДАР') setPhase('defend')
      else if (round < 5) { setRound(v => v + 1); setPhase('shoot') }
      else setPhase('finished')
    }, 1400)
  }

  function shoot() {
    if (phase !== 'shoot' || animating || outcome) return
    const keeper = Math.floor(Math.random() * 3)
    const quality: ShotQuality = power < 34 ? 'weak' : power > 86 ? 'strong' : 'normal'
    const edgeMissChance = power < 45 ? (45 - power) / 35 * 0.12 : power > 78 ? (power - 78) / 22 * 0.72 : 0
    const miss = quality !== 'normal' || Math.random() < edgeMissChance
    const result: Outcome = miss ? 'МИМО!' : keeper === zone ? 'СЕЙВ!' : 'ГОЛ!'
    setPlannedOutcome(result)
    setShotQuality(quality)
    setKeeperZone(keeper)
    setBallZone(zone)
    setAnimating(true)
    window.setTimeout(() => finishTurn(result, 'ТВОЙ УДАР', round), 1600)
  }

  function defend() {
    if (phase !== 'defend' || animating || outcome) return
    const aiShot = Math.floor(Math.random() * 3)
    const miss = Math.random() < 0.07
    const result: Outcome = miss ? 'МИМО!' : aiShot === zone ? 'СЕЙВ!' : 'ГОЛ!'
    setPlannedOutcome(result)
    setShotQuality(null)
    setBallZone(aiShot)
    setKeeperZone(zone)
    setAnimating(true)
    window.setTimeout(() => finishTurn(result, 'УДАР СОПЕРНИКА', round), 1600)
  }

  function reset() {
    setPhase('shoot'); setZone(1); setPower(10); powerDirection.current = 1; setRound(1)
    setPlayerGoals(0); setAiGoals(0); setOutcome(null)
    setKeeperZone(null); setBallZone(null); setShotQuality(null); setPlannedOutcome(null); setLog([]); setAnimating(false)
  }

  const isWin = playerGoals > aiGoals
  const isDraw = playerGoals === aiGoals

  return (
    <main className="arcade-shell">
      <header className="arcade-top">
        <a className="arcade-brand" href="#"><span className="brand-ball">⚽</span><span>PENALTY <b>MONEY</b></span></a>
        <div className="round-pill">МАТЧ <strong>{round}/5</strong></div>
        <div className="top-score"><b>{playerGoals}</b><span>:</span><b>{aiGoals}</b></div>
      </header>

      <section className="arcade-score">
        <div className="team"><span className="flag">🏳️</span><small>ТЫ</small><b>{playerGoals}</b></div>
        <div className="score-center"><span>ROUND</span><strong>{round} / 5</strong><em>{phase === 'shoot' ? 'ТВОЙ УДАР' : phase === 'defend' ? 'ЗАЩИТА ВОРОТ' : 'ФИНАЛ'}</em></div>
        <div className="team"><span className="flag">🏆</span><small>ROOKIE AI</small><b>{aiGoals}</b></div>
      </section>

      <section className="arcade-field">
        <div className="field-banner"><span><i/> PENALTY ARENA</span><span>{phase === 'shoot' ? 'АТАКА' : phase === 'defend' ? 'ЗАЩИТА' : 'МАТЧ ОКОНЧЕН'}</span></div>
        <FootballScene animating={animating} ballZone={ballZone} keeperZone={keeperZone} phase={phase} shotQuality={shotQuality} plannedOutcome={plannedOutcome} />
        {outcome && <div className={outcome === 'ГОЛ!' ? 'outcome-pop goal-pop' : 'outcome-pop'}><strong>{outcome}</strong><span>{outcome === 'ГОЛ!' ? 'МЯЧ В СЕТКЕ!' : outcome === 'СЕЙВ!' ? 'ОТЛИЧНАЯ РЕАКЦИЯ!' : shotQuality === 'weak' ? 'НЕ ДОКАТИЛСЯ ДО ВОРОТ' : shotQuality === 'strong' ? 'ПЕРЕЛЕТЕЛ ВОРОТА' : 'УШЁЛ МИМО ВОРОТ'}</span></div>}
      </section>

      <section className="arcade-controls">
        <div className="control-heading">
          <div><span className="control-kicker">{phase === 'defend' ? 'ТВОЯ ОЧЕРЕДЬ' : 'ВЫБЕРИ НАПРАВЛЕНИЕ'}</span><strong>{phase === 'defend' ? 'ЗАЩИТИ ВОРОТА!' : 'КУДА ПРОБЬЁМ?'}</strong></div>
          <div className="control-badge">{phase === 'defend' ? <Shield size={20}/> : <Zap size={20}/>}</div>
        </div>

        {phase !== 'finished' ? <>
          <div className="direction-grid">
            {zones.map(({ name, icon: Icon }, i) => <button key={name} className={zone === i ? 'direction-btn active' : 'direction-btn'} onClick={() => setZone(i)} disabled={animating || !!outcome}><Icon size={22}/><span>{name}</span></button>)}
          </div>
          {phase === 'shoot' && <div className="power-block">
            <div className="power-caption"><span>СИЛА УДАРА</span><b>{power}%</b></div>
            <div className="arcade-meter"><div className="meter-zones"/><div className="meter-cursor" style={{left: `${power}%`}}/></div>
            <div className="meter-legend"><span>СЛАБО</span><b>ИДЕАЛЬНО</b><span>СИЛЬНО</span></div>
          </div>}
          {!outcome ? <button className="arcade-action" onClick={phase === 'shoot' ? shoot : defend} disabled={animating}>{phase === 'shoot' ? <><Zap size={20} fill="currentColor"/> ПРОБИТЬ</> : <><Shield size={20}/> ПРЫГНУТЬ И ОТБИТЬ</>}</button> : <div className="result-message"><b>{outcome}</b><span>{outcome === 'ГОЛ!' ? 'Красиво исполнено!' : outcome === 'СЕЙВ!' ? 'Ты прочитал удар!' : 'Попробуй ещё раз!'}</span></div>}
        </> : <div className="final-screen"><Trophy size={38}/><strong>{isWin ? 'ПОБЕДА!' : isDraw ? 'НИЧЬЯ!' : 'ПОРАЖЕНИЕ'}</strong><span>ИТОГОВЫЙ СЧЁТ {playerGoals} : {aiGoals}</span><button className="arcade-action" onClick={reset}><RotateCcw size={18}/> ИГРАТЬ ЕЩЁ</button></div>}
      </section>
      <footer className="arcade-footer"><span>© PENALTY MONEY</span><span>PLAY FAIR · SHOOT HARD</span></footer>
    </main>
  )
}
