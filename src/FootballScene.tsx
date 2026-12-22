import { useEffect, useState } from 'react'

type Props = { animating: boolean; ballZone: number | null; keeperZone: number | null; phase: 'shoot' | 'defend' | 'finished'; shotQuality: 'weak' | 'normal' | 'strong' | null }

export default function FootballScene({ animating, ballZone, keeperZone, phase, shotQuality }: Props) {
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
  const startX = 50
  const targetX = 50 + (zone - 1) * 23
  const ballX = startX + (targetX - startX) * eased
  const startY = 76
  const endY = weak ? 59 : strong ? 27 : 43
  const ballY = startY + (endY - startY) * eased - Math.sin(progress * Math.PI) * (weak ? 2 : strong ? 16 : 9)
  const keeperX = 50 + (keeper - 1) * 22 * Math.min(1, Math.max(0, (progress - .12) / .62))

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
