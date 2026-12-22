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
  onResolved: (result: Outcome) => void
}

class PenaltyScene extends Phaser.Scene {
  private arena?: Phaser.GameObjects.Image
  private keeper?: Phaser.GameObjects.Image
  private shooter?: Phaser.GameObjects.Image
  private ball?: Phaser.GameObjects.Image
  private flight?: Phaser.Tweens.Tween
  private keeperMove?: Phaser.Tweens.Tween
  private runUp?: Phaser.Tweens.Tween
  private currentProps?: Props
  private reported = false
  private keeperBaseScaleX = 1
  private keeperBaseScaleY = 1

  constructor() { super('PenaltyScene') }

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
      this.runUp?.stop()
    })
  }

  private layout(width: number, height: number) {
    this.arena?.setPosition(0, 0).setDisplaySize(width, height)
    if (this.keeper) {
      this.keeper.setPosition(width * 0.5, height * 0.53).setDisplaySize(width * 0.17, height * 0.24)
      this.keeperBaseScaleX = this.keeper.scaleX
      this.keeperBaseScaleY = this.keeper.scaleY
    }
    this.shooter?.setPosition(width * 0.34, height * 0.96).setDisplaySize(width * 0.19, height * 0.31)
    if (!this.currentProps?.animating) {
      this.ball?.setPosition(width * 0.5, height * 0.76).setDisplaySize(width * 0.065, width * 0.065)
    }
  }

  setState(props: Props) {
    const wasAnimating = this.currentProps?.animating ?? false
    this.currentProps = props
    if (!props.animating) {
      this.flight?.stop()
      this.keeperMove?.stop()
      this.runUp?.stop()
      const w = this.scale.width, h = this.scale.height
      this.ball?.setPosition(w * 0.5, h * 0.76).setDisplaySize(w * 0.065, w * 0.065).setAngle(0).setAlpha(1)
      this.keeper?.setPosition(w * 0.5, h * 0.53).setAngle(0).setDisplaySize(w * 0.17, h * 0.24)
      this.shooter?.setPosition(w * 0.34, h * 0.96).setAngle(0)
      return
    }
    if (!wasAnimating && props.ballZone !== null && props.keeperZone !== null) this.playShot(props)
  }

  private playShot(props: Props) {
    if (!this.ball || !this.keeper || !this.shooter) return
    this.flight?.stop()
    this.keeperMove?.stop()
    this.runUp?.stop()
    this.reported = false
    const w = this.scale.width, h = this.scale.height
    const zone = props.ballZone ?? 1
    const keeperZone = props.keeperZone ?? 1
    const goalXs = [w * 0.39, w * 0.5, w * 0.61]
    const weak = props.shotQuality === 'weak'
    const strong = props.shotQuality === 'strong'
    const miss = props.plannedOutcome === 'МИМО!'
    const startX = w * 0.5, startY = h * 0.76
    let targetX = goalXs[zone]
    let targetY = h * 0.39
    if (weak) targetY = h * 0.61
    else if (strong) targetY = h * 0.12
    else if (miss) {
      targetX = zone === 0 ? w * 0.25 : zone === 2 ? w * 0.75 : w * 0.5
      targetY = zone === 1 ? h * 0.24 : h * 0.36
    }

    this.ball.setPosition(startX, startY).setDisplaySize(w * 0.065, w * 0.065).setAlpha(1).setAngle(0)
    this.keeper.setPosition(w * 0.5, h * 0.53).setAngle(0).setDisplaySize(w * 0.17, h * 0.24)
    this.keeperBaseScaleX = this.keeper.scaleX
    this.keeperBaseScaleY = this.keeper.scaleY
    this.shooter.setPosition(w * 0.34, h * 0.96).setAngle(0)

    // Keeper reacts as the shooter reaches the ball, with a lateral dive and a landing compression.
    this.keeperMove = this.tweens.add({
      targets: this.keeper,
      x: w * [0.39, 0.5, 0.61][keeperZone],
      y: h * 0.53 + (keeperZone === 1 ? 0 : h * 0.015),
      angle: (keeperZone - 1) * -13,
      scaleX: this.keeperBaseScaleX * (keeperZone === 1 ? 1 : 1.22),
      scaleY: this.keeperBaseScaleY * (keeperZone === 1 ? 1 : 0.82),
      duration: 720,
      delay: 430,
      ease: 'Cubic.easeOut',
      yoyo: false
    })

    // Two-step run-up: approach the ball, plant the support foot, then swing through.
    this.runUp = this.tweens.add({
      targets: this.shooter,
      x: w * 0.405,
      y: h * 0.945,
      angle: -3,
      duration: 390,
      ease: 'Sine.easeIn',
      onComplete: () => {
        if (!this.shooter || !this.ball) return
        this.tweens.add({
          targets: this.shooter,
          angle: 12,
          duration: 150,
          yoyo: true,
          ease: 'Quad.easeOut'
        })
        this.launchBall(props, { w, h, startX, startY, targetX, targetY, weak, strong, miss })
      }
    })
  }

  private launchBall(
    props: Props,
    shot: { w: number; h: number; startX: number; startY: number; targetX: number; targetY: number; weak: boolean; strong: boolean; miss: boolean }
  ) {
    if (!this.ball || !this.keeper) return
    const { w, h, startX, startY, targetX, targetY, weak, strong, miss } = shot
    const flight = { t: 0 }
    let collisionChecked = false
    let keeperSave = false
    this.flight = this.tweens.add({
      targets: flight,
      t: 1,
      duration: 1280,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        if (!this.ball || !this.keeper) return
        const t = flight.t
        const arc = Math.sin(t * Math.PI) * (weak ? h * 0.006 : strong ? h * 0.10 : h * 0.045)
        const x = startX + (targetX - startX) * t
        const y = startY + (targetY - startY) * t - arc
        const size = w * 0.065 * (1 - t * 0.3)
        this.ball.setPosition(x, y).setAngle(t * 1080).setDisplaySize(size, size)

        if (!collisionChecked && t >= 0.68) {
          collisionChecked = true
          const keeperCenterY = this.keeper.y - h * 0.12
          const withinKeeperHeight = y > h * 0.31 && y < h * 0.56
          keeperSave = !weak && !strong && !miss &&
            Math.abs(x - this.keeper.x) < w * 0.075 && withinKeeperHeight &&
            Math.abs(y - keeperCenterY) < h * 0.15
          if (keeperSave) {
            this.ball.setPosition(this.keeper.x, keeperCenterY)
            this.tweens.add({
              targets: this.ball,
              x: x + (x < w * 0.5 ? -1 : 1) * w * 0.10,
              y: y + h * 0.12,
              alpha: 0.65,
              duration: 260,
              ease: 'Quad.easeOut'
            })
          }
        }
        if (weak && t > 0.82) this.ball.setAlpha(1 - (t - 0.82) * 2.2)
      },
      onComplete: () => {
        if (this.reported) return
        this.reported = true
        const goalMouth = targetX > w * 0.34 && targetX < w * 0.66
        const belowCrossbar = targetY > h * 0.25
        const stoppedShort = weak
        const overBar = strong || targetY < h * 0.25
        const result: Outcome = stoppedShort || overBar || !goalMouth || !belowCrossbar
          ? 'МИМО!'
          : keeperSave ? 'СЕЙВ!' : 'ГОЛ!'
        this.currentProps?.onResolved(result)
      }
    })
  }
}

export default function FootballScene(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const game = useRef<Phaser.Game | null>(null)
  const callbackRef = useRef(props.onResolved)
  callbackRef.current = props.onResolved

  useEffect(() => {
    if (!host.current) return
    const scene = new PenaltyScene()
    game.current = new Phaser.Game({
      type: Phaser.CANVAS, parent: host.current, width: 800, height: 600,
      backgroundColor: '#0876c7', scene: [scene],
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
      render: { antialias: true, pixelArt: false, roundPixels: false },
      physics: { default: 'arcade', arcade: { debug: false } }
    })
    return () => { game.current?.destroy(true); game.current = null }
  }, [])

  const sceneProps = { ...props, onResolved: (result: Outcome) => callbackRef.current(result) }
  useEffect(() => {
    const active = game.current?.scene.getScene('PenaltyScene') as PenaltyScene | undefined
    if (active?.sys.isActive()) active.setState(sceneProps)
  }, [props.animating, props.ballZone, props.keeperZone, props.phase, props.shotQuality, props.plannedOutcome])

  return <div className="football-scene phaser-football-scene" ref={host} aria-label="Футбольная сцена Penalty Money" />
}
