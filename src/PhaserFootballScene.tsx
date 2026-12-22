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
  private stage!: Phaser.GameObjects.Graphics
  private keeper?: Phaser.GameObjects.Image
  private shooter?: Phaser.GameObjects.Image
  private ball?: Phaser.GameObjects.Image
  private shadow?: Phaser.GameObjects.Ellipse
  private flight?: Phaser.Tweens.Tween
  private keeperMove?: Phaser.Tweens.Tween
  private runUp?: Phaser.Tweens.Tween
  private currentProps?: Props
  private reported = false
  private goal = { left: 260, right: 540, top: 180, bottom: 335 }

  constructor() { super('PenaltyScene') }

  preload() {
    this.load.image('keeper', '/penalty-money/player_goalkeeper.png')
    this.load.image('shooter', '/penalty-money/player_shooter10.png')
    this.load.image('ball', '/penalty-money/soccer_ball.png')
  }

  create() {
    this.stage = this.add.graphics()
    this.keeper = this.add.image(400, 335, 'keeper').setOrigin(.5, 1)
    this.shooter = this.add.image(400, 580, 'shooter').setOrigin(.5, 1)
    this.shadow = this.add.ellipse(400, 480, 36, 12, 0x10220b, .35)
    this.ball = this.add.image(400, 475, 'ball').setOrigin(.5).setDepth(8)
    this.layout(this.scale.width, this.scale.height)
    this.scale.on('resize', (size: Phaser.Structs.Size) => this.layout(size.width, size.height))
    this.events.on('shutdown', () => {
      this.flight?.stop()
      this.keeperMove?.stop()
      this.runUp?.stop()
    })
  }

  private drawStage(w: number, h: number) {
    const g = this.stage
    g.clear()
    // Deep blue roof and curved illuminated stadium tiers.
    g.fillGradientStyle(0x06182e, 0x06182e, 0x123e77, 0x123e77, 1)
    g.fillRect(0, 0, w, h * .53)
    g.fillStyle(0x0b2d58, 1)
    g.fillEllipse(w * .5, h * .23, w * 1.2, h * .42)
    for (let i = 0; i < 3; i++) {
      const y = h * (.19 + i * .105)
      g.lineStyle(Math.max(3, w * .009), [0x38b7ff,0x1688df,0x0b5aa7][i], 1)
      g.strokeEllipse(w * .5, y, w * (1.22 - i * .06), h * .26)
      g.fillStyle(0x1c70bb, .65)
      for (let j = 0; j < 42; j++) {
        const x = w * (j / 42)
        const sy = y + Math.sin(j * 2.4) * h * .018
        g.fillCircle(x, sy, Math.max(1.5, w * .0028))
        g.fillTriangle(x - 3, sy, x + 3, sy, x, sy - 12)
      }
    }
    // Floodlights.
    for (const x of [w * .08, w * .92]) {
      g.fillStyle(0x69d7ff, .16); g.fillCircle(x, h * .12, w * .09)
      for (let i = 0; i < 7; i++) g.fillStyle(0xffffff, .95).fillCircle(x + (i % 3 - 1) * w * .018, h * (.085 + Math.floor(i / 3) * .025), Math.max(2,w*.004))
    }
    // Pitch and perspective bands.
    g.fillGradientStyle(0x168d1a, 0x168d1a, 0x42c72b, 0x42c72b, 1)
    g.fillRect(0, h * .49, w, h * .51)
    for (let i = 0; i < 8; i++) {
      g.fillStyle(i % 2 ? 0x11851a : 0x65d43b, .23)
      g.fillRect(i * w / 8, h * .49, w / 8, h * .51)
    }
    // Penalty box and arc.
    g.lineStyle(Math.max(2,w*.004), 0xf3fff0, .95)
    g.strokePoints([{x:w*.05,y:h*.76},{x:w*.95,y:h*.76},{x:w*.91,y:h*.96},{x:w*.09,y:h*.96},{x:w*.05,y:h*.76}], true)
    g.strokeEllipse(w*.5,h*.94,w*.78,h*.20)
    g.fillStyle(0xffffff,1); g.fillCircle(w*.5,h*.58,Math.max(3,w*.006))
    // Goal posts and net. Drawn as an actual layered object, not baked into a player image.
    const left=w*.285, right=w*.715, top=h*.205, bottom=h*.51
    this.goal={left,right,top,bottom}
    g.fillStyle(0x07121c,.22); g.fillRect(left-w*.012,top,bottom?right-left+w*.024:0,bottom-top+w*.01)
    g.lineStyle(Math.max(2,w*.004),0xeaf7ff,.95)
    g.strokeRect(left,top,right-left,bottom-top)
    g.lineStyle(1,0xd7efff,.62)
    for(let i=1;i<15;i++){const x=left+(right-left)*i/15;g.lineBetween(x,top,x,bottom)}
    for(let i=1;i<9;i++){const y=top+(bottom-top)*i/9;g.lineBetween(left,y,right,y)}
    g.lineStyle(Math.max(3,w*.006),0xffffff,1)
    g.lineBetween(left,top,left,bottom);g.lineBetween(right,top,right,bottom);g.lineBetween(left,top,right,top)
    // Turf foreground subtle highlights.
    g.lineStyle(2,0xa7f36a,.35)
    for(let i=0;i<5;i++) g.lineBetween(w*(.1+i*.2),h*.52,w*(.05+i*.22),h)
  }

  private layout(width: number, height: number) {
    this.drawStage(width,height)
    this.keeper?.setPosition(width*.5,height*.53).setDisplaySize(width*.105,height*.19)
    this.shooter?.setPosition(width*.39,height*.98).setDisplaySize(width*.115,height*.24)
    if (!this.currentProps?.animating) {
      this.ball?.setPosition(width*.5,height*.72).setDisplaySize(width*.035,width*.035)
      this.shadow?.setPosition(width*.5,height*.735).setSize(width*.05,height*.016)
    }
  }

  setState(props: Props) {
    const wasAnimating=this.currentProps?.animating??false
    this.currentProps=props
    if(!props.animating){
      this.flight?.stop();this.keeperMove?.stop();this.runUp?.stop()
      const w=this.scale.width,h=this.scale.height
      this.ball?.setPosition(w*.5,h*.72).setDisplaySize(w*.035,w*.035).setAngle(0).setAlpha(1).setDepth(8)
      this.keeper?.setPosition(w*.5,h*.53).setAngle(0).setDisplaySize(w*.105,h*.19).setDepth(5)
      this.shooter?.setPosition(w*.39,h*.98).setAngle(0).setDisplaySize(w*.115,h*.24).setDepth(6)
      this.shadow?.setPosition(w*.5,h*.735).setAlpha(.35)
      return
    }
    if(!wasAnimating&&props.ballZone!==null&&props.keeperZone!==null)this.playShot(props)
  }

  private playShot(props: Props) {
    if(!this.ball||!this.keeper||!this.shooter)return
    this.flight?.stop();this.keeperMove?.stop();this.runUp?.stop()
    this.reported=false
    const w=this.scale.width,h=this.scale.height
    const zone=props.ballZone??1,keeperZone=props.keeperZone??1
    const weak=props.shotQuality==='weak',strong=props.shotQuality==='strong'
    const miss=props.plannedOutcome==='МИМО!'
    const startX=w*.5,startY=h*.72
    const goalXs=[w*.365,w*.5,w*.635]
    let targetX=goalXs[zone],targetY=h*.31
    if(weak) targetY=h*.56
    else if(strong) targetY=h*.055
    else if(miss){targetX=zone===0?w*.19:zone===2?w*.81:w*.5;targetY=zone===1?h*.12:h*.29}
    this.ball.setPosition(startX,startY).setDisplaySize(w*.035,w*.035).setAlpha(1).setAngle(0).setDepth(8)
    this.shadow?.setPosition(startX,startY+h*.018).setAlpha(.35)
    this.keeper.setPosition(w*.5,h*.53).setDisplaySize(w*.105,h*.19).setAngle(0).setDepth(5)
    this.shooter?.setPosition(w*.39,h*.98).setDisplaySize(w*.115,h*.24).setAngle(0).setDepth(6)

    this.keeperMove=this.tweens.add({
      targets:this.keeper,x:w*[.365,.5,.635][keeperZone],y:h*.53,
      angle:(keeperZone-1)*-20,scaleX:this.keeper.scaleX*(keeperZone===1?1:1.55),
      scaleY:this.keeper.scaleY*(keeperZone===1?1:.78),
      duration:560,delay:480,ease:'Cubic.easeOut'
    })
    this.runUp=this.tweens.add({
      targets:this.shooter,x:w*.445,y:h*.98,angle:-5,duration:420,ease:'Sine.easeIn',
      onComplete:()=>{
        if(!this.shooter)return
        this.tweens.add({targets:this.shooter,angle:13,duration:130,yoyo:true,ease:'Quad.easeOut'})
        this.launchBall({w,h,startX,startY,targetX,targetY,weak,strong,miss,zone,keeperZone})
      }
    })
  }

  private launchBall(s:{w:number;h:number;startX:number;startY:number;targetX:number;targetY:number;weak:boolean;strong:boolean;miss:boolean;zone:number;keeperZone:number}) {
    if(!this.ball||!this.keeper)return
    const {w,h,startX,startY,targetX,targetY,weak,strong,miss,zone,keeperZone}=s
    const flight={t:0};let save=false;let checked=false
    const goalX=[w*.365,w*.5,w*.635][zone]
    this.flight=this.tweens.add({
      targets:flight,t:1,duration:weak?1500:strong?1050:1320,ease:'Linear',
      onUpdate:()=>{
        if(!this.ball||!this.keeper)return
        const t=flight.t
        // Perspective flight: accelerate toward goal, shrink ball, lift it, add spin and a moving ground shadow.
        const depth=Phaser.Math.Easing.Cubic.In(t)
        const x=Phaser.Math.Linear(startX,targetX,depth)
        const y=Phaser.Math.Linear(startY,targetY,depth)-Math.sin(t*Math.PI)*h*(weak ? .008 : strong ? .16 : .09)
        const size=w*.035*(1-depth*.70)
        this.ball.setPosition(x,y).setDisplaySize(size,size).setAngle(t*1260)
        this.shadow?.setPosition(x,y+h*.025).setSize(size*1.35,size*.34).setAlpha(.35*(1-depth*.55))
        if(!checked&&t>.68){
          checked=true
          const keeperX=this.keeper.x, keeperY=this.keeper.y-h*.10
          save=!weak&&!strong&&!miss&&Math.abs(goalX-keeperX)<w*.085&&Math.abs(y-keeperY)<h*.13
          if(save){
            this.ball.setPosition(keeperX,keeperY).setDepth(9)
            this.tweens.add({targets:this.ball,x:keeperX+(zone===0?-1:1)*w*.10,y:keeperY+h*.13,alpha:.6,duration:300,ease:'Quad.easeOut'})
            this.tweens.add({targets:this.keeper,angle:(zone===0?1:-1)*-35,duration:170,yoyo:true})
          }
        }
      },
      onComplete:()=>{
        if(this.reported)return
        this.reported=true
        const result:Outcome=weak||strong||miss?'МИМО!':save?'СЕЙВ!':'ГОЛ!'
        this.currentProps?.onResolved(result)
      }
    })
  }
}

export default function FootballScene(props: Props) {
  const host=useRef<HTMLDivElement>(null)
  const game=useRef<Phaser.Game|null>(null)
  const callbackRef=useRef(props.onResolved)
  callbackRef.current=props.onResolved
  useEffect(()=>{
    if(!host.current)return
    const scene=new PenaltyScene()
    game.current=new Phaser.Game({
      type:Phaser.CANVAS,parent:host.current,width:800,height:600,
      backgroundColor:'#0876c7',scene:[scene],
      scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH},
      render:{antialias:true,pixelArt:false,roundPixels:false}
    })
    return()=>{game.current?.destroy(true);game.current=null}
  },[])
  const sceneProps={...props,onResolved:(result:Outcome)=>callbackRef.current(result)}
  useEffect(()=>{
    const active=game.current?.scene.getScene('PenaltyScene') as PenaltyScene|undefined
    if(active?.sys.isActive())active.setState(sceneProps)
  },[props.animating,props.ballZone,props.keeperZone,props.phase,props.shotQuality,props.plannedOutcome])
  return <div className="football-scene phaser-football-scene" ref={host} aria-label="Penalty Money: футбольное поле и ворота"/>
}
