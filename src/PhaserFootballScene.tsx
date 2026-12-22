import { useEffect, useRef } from 'react'
import Phaser from 'phaser'

type Outcome = 'ГОЛ!' | 'СЕЙВ!' | 'МИМО!'
type ShotQuality = 'weak' | 'normal' | 'strong' | null
type Props = {
  animating: boolean
  ballZone: number | null
  keeperZone: number | null
  phase: 'shoot' | 'defend' | 'finished'
  shotQuality: ShotQuality
  plannedOutcome: Outcome | null
}

class PenaltyScene extends Phaser.Scene {
  private arena?: Phaser.GameObjects.Image
  private keeper?: Phaser.GameObjects.Image
  private shooter?: Phaser.GameObjects.Image
  private ball?: Phaser.GameObjects.Image
  private flight?: Phaser.Tweens.Tween
  private keeperMove?: Phaser.Tweens.Tween
  private currentProps?: Props

  constructor() {
    super('PenaltyScene')
  }

  preload() {
    this.load.image('arena', '/penalty-money/penalty_stadium_pitch.png')
    this.load.image('keeper', '/penalty-money/player_goalkeeper.png')
    this.load.image('shooter', '/penalty-money/player_shooter10.png')
    this.load.image('ball', '/penalty-money/soccer_ball.png')
  }

  create() {
    this.arena = this.add.image(0, 0, 'arena').setOrigin(0)
    this.keeper = this.add.image(0, 0, 'keeper').setOrigin(0.5, 1)
    this.shooter = this.add.image(0, 0, 'shooter').setOrigin(0.5, 1)
    this.ball = this.add.image(0, 0, 'ball').setOrigin(0.5)
    this.layout(this.scale.width, this.scale.height)
    this.scale.on('resize', (size: Phaser.Structs.Size) => this.layout(size.width, size.height))
    this.events.on('shutdown', () => {
      this.flight?.stop()
      this.keeperMove?.stop()
    })
  }

  private layout(width: number, height: number) {
    this.arena?.setPosition(0, 0).setDisplaySize(width, height)
    this.keeper?.setPosition(width * 0.5, height * 0.53).setDisplaySize(width * 0.17, height * 0.24)
    this.shooter?.setPosition(width * 0.34, height * 0.96).setDisplaySize(width * 0.19, height * 0.31)
    this.ball?.setPosition(width * 0.5, height * 0.76).setDisplaySize(width * 0.065, width * 0.065)
    if (!this.currentProps?.animating) this.ball?.setAlpha(1)
  }

  setState(props: Props) {
    const wasAnimating = this.currentProps?.animating ?? false
    this.currentProps = props
    if (!props.animating) {
      this.flight?.stop()
      this.keeperMove?.stop()
      if (this.ball) {
        this.ball.setPosition(this.scale.width * 0.5, this.scale.height * 0.76)
        this.ball.setAngle(0).setScale(1).setAlpha(1)
      }
      if (this.keeper) this.keeper.setPosition(this.scale.width * 0.5, this.scale.height * 0.53).setAngle(0)
      return
    }
    if (!wasAnimating && props.ballZone !== null && props.keeperZone !== null) this.playShot(props)
  }

  private playShot(props: Props) {
    if (!this.ball || !this.keeper || !this.shooter) return
    this.flight?.stop()
    this.keeperMove?.stop()
    const w = this.scale.width
    const h = this.scale.height
    const zone = props.ballZone ?? 1
    const keeperZone = props.keeperZone ?? 1
    const goalXs = [w * 0.39, w * 0.5, w * 0.61]
    const weak = props.shotQuality === 'weak'
    const strong = props.shotQuality === 'strong'
    const miss = props.plannedOutcome === 'МИМО!'
    let targetX = goalXs[zone]
    let targetY = h * 0.39
    if (weak) targetY = h * 0.59
    else if (strong) targetY = h * 0.16
    else if (miss) {
      targetX = zone === 0 ? w * 0.13 : zone === 2 ? w * 0.87 : w * 0.5
      targetY = zone === 1 ? h * 0.13 : h * 0.34
    }

    const startX = w * 0.5
    const startY = h * 0.76
    this.ball.setPosition(startX, startY).setAlpha(1).setScale(1)
    this.keeper.setPosition(w * 0.5, h * 0.53).setAngle(0)
    this.shooter.setAngle(0)

    this.keeperMove = this.tweens.add({
      targets: this.keeper,
      x: w * ([0.39, 0.5, 0.61][keeperZone]),
      angle: (keeperZone - 1) * -13,
      duration: 950,
      delay: 120,
      ease: 'Sine.easeOut'
    })
    this.tweens.add({
      targets: this.shooter,
      angle: -8,
      duration: 170,
      yoyo: true,
      ease: 'Sine.easeInOut'
    })

    const flight = { t: 0 }
    this.flight = this.tweens.add({
      targets: flight,
      t: 1,
      duration: 1500,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        if (!this.ball) return
        const t = flight.t
        const arc = Math.sin(t * Math.PI) * (weak ? h * 0.008 : strong ? h * 0.11 : h * 0.055)
        this.ball.setPosition(
          startX + (targetX - startX) * t,
          startY + (targetY - startY) * t - arc
        )
        this.ball.setAngle(t * 900)
        this.ball.setScale(1 - t * 0.27)
        if (weak && t > 0.88) this.ball.setAlpha(1 - (t - 0.88) / 0.12 * 0.45)
      }
    })
  }
}

export default function FootballScene(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const game = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    if (!host.current) return
    const scene = new PenaltyScene()
    game.current = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: host.current,
      width: 800,
      height: 600,
      transparent: false,
      backgroundColor: '#0876c7',
      scene: [scene],
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
      render: { antialias: true, pixelArt: false, roundPixels: false },
      physics: { default: 'arcade', arcade: { debug: false } }
    })
    return () => {
      game.current?.destroy(true)
      game.current = null
    }
  }, [])

  useEffect(() => {
    const active = game.current?.scene.getScene('PenaltyScene') as PenaltyScene | undefined
    if (active?.sys.isActive()) active.setState(props)
  }, [props.animating, props.ballZone, props.keeperZone, props.phase, props.shotQuality, props.plannedOutcome])

  return <div className="football-scene phaser-football-scene" ref={host} aria-label="Футбольная сцена Penalty Money" />
}
