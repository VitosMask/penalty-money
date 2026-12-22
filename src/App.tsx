import { useState } from 'react'
import { Zap, Trophy, Shield, Target, RotateCcw, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'

const zones = [
  { name: 'ЛЕВО', icon: ArrowLeft },
  { name: 'ЦЕНТР', icon: ArrowUp },
  { name: 'ПРАВО', icon: ArrowRight },
]

type Result = 'ГОЛ!' | 'ВРАТАРЬ СПАС!' | 'МИМО!'

export default function App() {
  const [zone, setZone] = useState(1)
  const [power, setPower] = useState(76)
  const [attempt, setAttempt] = useState(1)
  const [goals, setGoals] = useState(0)
  const [result, setResult] = useState<Result | null>(null)

  function shoot() {
    if (result) return
    const keeperZone = Math.floor(Math.random() * 3)
    const accuracy = Math.random()
    const missed = accuracy < 0.08 || power < 18
    const saved = keeperZone === zone && accuracy > 0.2
    const outcome: Result = missed ? 'МИМО!' : saved ? 'ВРАТАРЬ СПАС!' : 'ГОЛ!'
    setResult(outcome)
    if (outcome === 'ГОЛ!') setGoals(g => g + 1)
  }

  function nextShot() {
    setAttempt(a => a >= 5 ? 1 : a + 1)
    if (attempt >= 5) setGoals(0)
    setResult(null)
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">P</span><span>PENALTY<span className="green">MONEY</span></span></a>
        <div className="top-meta"><span className="live-dot" /> PROTOTYPE 0.2</div>
        <div className="profile"><span className="avatar">V</span><span>PLAYER</span></div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> THE MOMENT IS YOURS</div>
        <h1>ONE SHOT.<br/><em>ONE</em> CHANCE.</h1>
        <p className="sub">Твой удар. Твои правила. Твоя победа.</p>
      </section>

      <section className="game-layout">
        <div className="stadium-card">
          <div className="stadium-head"><span><span className="live-dot"/> PENALTY ARENA</span><span>ROUND {attempt} / 5</span></div>
          <div className="pitch">
            <div className="crowd crowd-top">●　●　●　●　●　●　●　●　●　●　●　●　●</div>
            <div className="goal">
              <div className="net" />
              <div className="goalkeeper"><span className="keeper-head"/><span className="keeper-body"/></div>
              <div className="goal-label">THREE TARGET ZONES</div>
            </div>
            <div className="penalty-spot"/>
            <div className="ball">⚽</div>
            <div className="pitch-lines"/>
            <div className="pitch-caption">PENALTY KICK • 11 METERS</div>
          </div>
          <div className="stadium-foot"><span><i/> MATCH IN PROGRESS</span><span>VS <b>ROOKIE AI</b></span></div>
        </div>

        <aside className="control-card">
          <div className="panel-title"><Target size={17}/> AIM & POWER</div>
          <p className="hint">ВЫБЕРИ НАПРАВЛЕНИЕ УДАРА</p>
          <div className="zone-grid">
            {zones.map(({ name, icon: Icon }, i) => <button key={name} aria-label={name} title={name} className={zone === i ? 'zone selected' : 'zone'} onClick={() => {setZone(i);setResult(null)}}><Icon size={20}/><span>{name}</span></button>)}
          </div>
          <div className="power-row"><span>СИЛА УДАРА</span><strong>{power}%</strong></div>
          <input aria-label="Сила удара" type="range" min="10" max="100" value={power} onChange={e => setPower(Number(e.target.value))}/>
          <div className="range-labels"><span>ТЕХНИЧНО</span><span>МОЩНО</span></div>
          <button className="shoot-btn" onClick={shoot} disabled={!!result}><Zap size={18} fill="currentColor"/> УДАРИТЬ</button>
          {result && <div className={result === 'ГОЛ!' ? 'result success' : 'result'}><strong>{result}</strong><span>{result === 'ГОЛ!' ? 'Отличное исполнение!' : result === 'МИМО!' ? 'Мяч ушёл мимо ворот.' : 'Вратарь угадал направление.'}</span><button onClick={nextShot}><RotateCcw size={14}/> СЛЕДУЮЩИЙ УДАР</button></div>}
          <div className="tip"><Shield size={15}/> Три направления. Выбери угол и силу удара.</div>
        </aside>
      </section>

      <section className="stats">
        <div><span><Trophy size={16}/> ТВОИ ГОЛЫ</span><strong>{goals}<small> / 5</small></strong></div>
        <div><span><Target size={16}/> ПОПЫТКА</span><strong>{attempt}<small> / 5</small></strong></div>
        <div><span><Zap size={16}/> СИЛА</span><strong>{power}<small>%</small></strong></div>
      </section>
      <footer>© 2026 PENALTY MONEY <span>BUILT FOR THE LOVE OF THE GAME</span></footer>
    </main>
  )
}
