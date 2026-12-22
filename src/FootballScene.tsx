import { useEffect, useState } from 'react'

type Outcome = 'ГОЛ!' | 'СЕЙВ!' | 'МИМО!'
type Props = {
  animating: boolean
  ballZone: number | null
  keeperZone: number | null
  phase: 'shoot' | 'defend' | 'finished'
  shotQuality: 'weak' | 'normal' | 'strong' | null
  plannedOutcome: Outcome | null
}

export default function FootballScene({ animating, ballZone, keeperZone, phase, shotQuality, plannedOutcome }: Props) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!animating || ballZone === null || keeperZone === null) {
      setProgress(0)
      return
    }
    const start = performance.now()
    const duration = 1550
    let frame = 0
    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / duration)
      setProgress(next)
      if (next < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [animating, ballZone, keeperZone])

  const zone = ballZone ?? 1
  const keeper = keeperZone ?? 1
  const eased = progress * progress * (3 - 2 * progress)
  const weak = shotQuality === 'weak'
  const strong = shotQuality === 'strong'
  // Goal mouth in the supplied stadium artwork spans roughly 30–72% of the scene.
  // Aim points are kept safely inside the posts rather than at the outer edges.
  const goalX = [39, 50, 61][zone]
  const keeperXTarget = [39, 50, 61][keeper]
  const isMiss = plannedOutcome === 'МИМО!'
  const missX = zone === 0 ? 20 : zone === 2 ? 80 : 50
  const targetX = isMiss && !weak && !strong ? missX : goalX
  const targetY = weak ? 58 : strong ? 18 : isMiss ? (zone === 1 ? 18 : 35) : 35
  const ballX = 50 + (targetX - 50) * eased
  const ballY = 76 + (targetY - 76) * eased - Math.sin(progress * Math.PI) * (weak ? 1 : strong ? 12 : 5)
  const keeperX = 50 + (keeperXTarget - 50) * Math.min(1, Math.max(0, (progress - .12) / .62))

  return (
    <div className="football-scene" aria-label="Аркадная футбольная сцена 2D">
      <img className="scene-arena" src="/penalty-money/penalty_stadium_pitch.png" alt="" draggable="false" />
      <img className="scene-keeper" src="/penalty-money/player_goalkeeper.png" alt="Вратарь" draggable="false"
        style={{ left: `${keeperX}%`, transform: `translateX(-50%) rotate(${progress > .15 ? (keeper - 1) * -13 : 0}deg)` }} />
      <img className="scene-shooter" src="/penalty-money/player_shooter10.png" alt="Бьющий игрок номер 10" draggable="false"
        style={{ transform: `translateX(-50%) rotate(${animating && progress < .35 ? -9 * Math.sin(progress / .35 * Math.PI) : 0}deg)` }} />
      <img className="scene-ball" src="/penalty-money/soccer_ball.png" alt="Футбольный мяч" draggable="false"
        style={{ left: `${animating ? ballX : 50}%`, top: `${animating ? ballY : 76}%`, transform: `translate(-50%,-50%) rotate(${progress * 900}deg) scale(${1 - eased * .28})`, opacity: animating && weak && progress > .88 ? .45 : 1 }} />
      <div className="scene-shadow" />
    </div>
  )
}
