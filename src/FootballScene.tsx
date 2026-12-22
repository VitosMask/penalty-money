import { useEffect, useRef } from 'react'
import * as THREE from 'three'

type Props = { animating: boolean; ballZone: number | null; keeperZone: number | null; phase: 'shoot' | 'defend' | 'finished' }

export default function FootballScene({ animating, ballZone, keeperZone, phase }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<{ ball: THREE.Group; keeper: THREE.Group; ballStart: THREE.Vector3; keeperStart: THREE.Vector3; kickLeg: THREE.Group; net: THREE.BufferGeometry; netBase: Float32Array } | null>(null)

  useEffect(() => {
    if (!host.current) return
    const root = host.current
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#08131a')
    scene.fog = new THREE.Fog('#08131a', 18, 48)
    const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 100)
    camera.position.set(0, 7.4, 15.8)
    camera.lookAt(0, 1.5, -4.5)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setSize(root.clientWidth, root.clientHeight)
    root.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight('#d9efff', '#19351e', 2.1))
    const moon = new THREE.DirectionalLight('#dceaff', 2.3)
    moon.position.set(-7, 13, 7); moon.castShadow = true; scene.add(moon)
    ;[[-10,9,-7],[10,9,-7],[-8,8,5],[8,8,5]].forEach(([x,y,z]) => {
      const lamp = new THREE.PointLight('#d9edff', 90, 24, 2)
      lamp.position.set(x,y,z); scene.add(lamp)
      const glow = new THREE.Mesh(new THREE.SphereGeometry(.18,6,5), new THREE.MeshBasicMaterial({color:'#e9f5ff'}))
      glow.position.set(x,y,z); scene.add(glow)
    })

    const mat = (color: string, roughness=1) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true })
    const turf = new THREE.Mesh(new THREE.PlaneGeometry(34, 42), mat('#26713b'))
    turf.rotation.x = -Math.PI/2; turf.position.set(0,-.04,-3); turf.receiveShadow=true; scene.add(turf)
    for (let i=0;i<8;i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.6), mat(i%2 ? '#286d3a' : '#2d7941'))
      stripe.rotation.x=-Math.PI/2; stripe.position.set(0,-.025,-20+i*4.8); scene.add(stripe)
    }
    const lineMat = new THREE.MeshBasicMaterial({color:'#e9f3df'})
    function line(points: THREE.Vector3[], material: THREE.Material=lineMat) {
      const geo = new THREE.BufferGeometry().setFromPoints(points)
      const mesh = new THREE.Line(geo, material); scene.add(mesh); return mesh
    }
    line([new THREE.Vector3(-5.3,.015,5),new THREE.Vector3(5.3,.015,5)])
    line([new THREE.Vector3(-5.3,.015,5),new THREE.Vector3(-5.3,.015,-5.7),new THREE.Vector3(5.3,.015,-5.7),new THREE.Vector3(5.3,.015,5)])
    const arc=[]
    for(let i=0;i<=40;i++){const a=Math.PI*i/40;arc.push(new THREE.Vector3(Math.cos(a)*2.1,.02,1.1+Math.sin(a)*2.1))}
    line(arc)
    const spot=new THREE.Mesh(new THREE.CircleGeometry(.11,12),lineMat); spot.rotation.x=-Math.PI/2; spot.position.set(0,.025,4.2); scene.add(spot)

    // Low-poly stands and a simplified crowd silhouette.
    for(let row=0;row<5;row++){
      const stand=new THREE.Mesh(new THREE.BoxGeometry(28,1.05,1.2),mat(row%2?'#172b3b':'#20394a'))
      stand.position.set(0,1.15+row*.72,-12.1-row*.82); scene.add(stand)
      for(let j=0;j<54;j++){
        const x=-13.2+j*.5+(row%2)*.2
        const person=new THREE.Mesh(new THREE.ConeGeometry(.16,.42,5),mat(['#d85c42','#e2b65b','#5b83a6','#b9c5c6','#6e9a62'][(j+row*3)%5]))
        person.position.set(x,1.9+row*.72,-12.1-row*.82); scene.add(person)
      }
    }

    // Goal frame and visible net volume.
    const postMat=mat('#f3f5ef',.55)
    const bar=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;scene.add(m);return m
    }
    bar(.16,3.05,.16,-4.1,1.52,-5.9,postMat); bar(.16,3.05,.16,4.1,1.52,-5.9,postMat); bar(8.35,.16,.16,0,3.02,-5.9,postMat)
    const netMat=new THREE.LineBasicMaterial({color:'#d9e8dc',transparent:true,opacity:.5})
    const netPositions:number[]=[]
    for(let x=-4;x<=4.001;x+=.4){netPositions.push(x,.08,-5.88,x,2.95,-5.88,x,2.95,-7.7)}
    for(let y=.12;y<=2.961;y+=.38)netPositions.push(-4.05,y,-5.88,4.05,y,-5.88)
    for(let z=-5.9;z>=-7.701;z-=.35){netPositions.push(-4.05,.08,z,-4.05,2.95,z,4.05,.08,z,4.05,2.95,z)}
    const netGeometry=new THREE.BufferGeometry()
    netGeometry.setAttribute('position',new THREE.Float32BufferAttribute(netPositions,3))
    const netLines=new THREE.LineSegments(netGeometry,netMat);scene.add(netLines)
    const netBase=new Float32Array(netPositions)

    const skin=mat('#d7a47d'), white=mat('#eef1e8'), green=mat('#9ce64a'), orange=mat('#ed762b'), dark=mat('#18242a'), glove=mat('#f1f0dc')
    function person(x:number,z:number,kit:THREE.Material,goalie=false){
      const g=new THREE.Group();g.position.set(x,0,z);scene.add(g)
      const torso=new THREE.Mesh(new THREE.CylinderGeometry(.34,.43,.95,6),kit);torso.position.y=1.28;torso.castShadow=true;g.add(torso)
      const head=new THREE.Mesh(new THREE.IcosahedronGeometry(.27,0),skin);head.position.y=2.02;g.add(head)
      const shorts=new THREE.Mesh(new THREE.CylinderGeometry(.38,.34,.35,6),goalie?kit:dark);shorts.position.y=.64;g.add(shorts)
      for(const side of [-1,1]){
        const leg=new THREE.Mesh(new THREE.CylinderGeometry(.12,.1,.7,5),dark);leg.position.set(side*.2,.25,0);leg.rotation.z=side*-.08;g.add(leg)
        const arm=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.72,5),kit);arm.position.set(side*.43,1.35,0);arm.rotation.z=side*.65;g.add(arm)
        if(goalie){const hand=new THREE.Mesh(new THREE.BoxGeometry(.23,.18,.22),glove);hand.position.set(side*.67,1.02,0);g.add(hand)}
      }
      return g
    }
    const keeper=person(0,-5.25,orange,true)
    keeper.scale.set(.9,.9,.9)
    const shooter=person(-2.25,6.1,white,false)
    shooter.rotation.y=-.12
    const kickLeg=new THREE.Group()
    kickLeg.position.set(.2,.62,.03)
    shooter.add(kickLeg)
    const thigh=new THREE.Mesh(new THREE.CylinderGeometry(.13,.12,.43,5),dark)
    thigh.position.y=-.2;kickLeg.add(thigh)
    const shin=new THREE.Mesh(new THREE.CylinderGeometry(.105,.09,.42,5),dark)
    shin.position.set(.02,-.58,.08);shin.rotation.x=-.12;kickLeg.add(shin)
    const boot=new THREE.Mesh(new THREE.BoxGeometry(.2,.13,.36),green)
    boot.position.set(.02,-.82,.22);kickLeg.add(boot)
    const greenBand=new THREE.Mesh(new THREE.BoxGeometry(.72,.12,.38),green);greenBand.position.set(-2.25,1.35,6.1);scene.add(greenBand)

    const ball=new THREE.Group()
    const sphere=new THREE.Mesh(new THREE.IcosahedronGeometry(.32,1),mat('#f5f5ee',.55));ball.add(sphere)
    const patchMat=mat('#172127',.7)
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5
      const patch=new THREE.Mesh(new THREE.CircleGeometry(.105,5),patchMat)
      patch.position.set(Math.cos(a)*.23,Math.sin(a)*.23,.245);ball.add(patch)
    }
    ball.position.set(0,.34,4.2);scene.add(ball)
    const ballStart=ball.position.clone(), keeperStart=keeper.position.clone()
    sceneRef.current={ball,keeper,ballStart,keeperStart,kickLeg,net:netGeometry,netBase}

    const resize=()=>{if(!root.isConnected)return;camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight)}
    const observer=new ResizeObserver(resize);observer.observe(root)
    let raf=0
    const render=()=>{raf=requestAnimationFrame(render);renderer.render(scene,camera)}
    render()
    return()=>{cancelAnimationFrame(raf);observer.disconnect();renderer.dispose();root.removeChild(renderer.domElement);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}})}
  }, [])

  useEffect(()=>{
    const state=sceneRef.current
    if(!state)return
    state.ball.position.copy(state.ballStart);state.ball.rotation.set(0,0,0)
    state.keeper.position.copy(state.keeperStart);state.keeper.rotation.set(0,0,0)
    state.kickLeg.rotation.set(0,0,0)
    state.net.attributes.position.array.set(state.netBase)
    state.net.attributes.position.needsUpdate=true
    if(!animating || ballZone===null || keeperZone===null)return
    const targetX=(ballZone-1)*2.55
    const keeperX=(keeperZone-1)*2.15
    const start=performance.now()
    const duration=1550
    let raf=0
    const step=(now:number)=>{
      const t=Math.min(1,(now-start)/duration)
      // Short backswing, then a sharp forward swing at ball contact.
      const kick=t<.13 ? -Math.sin(t/.13*Math.PI)*.5 : t<.34 ? Math.sin((t-.13)/.21*Math.PI)*1.12-.5 : .62*Math.exp(-(t-.34)*5)
      state.kickLeg.rotation.x=kick
      const flight=Math.max(0,Math.min(1,(t-.22)/.68))
      const eased=flight*flight*(3-2*flight)
      state.ball.position.set(targetX*eased,.34+Math.sin(flight*Math.PI)*1.85,-11.1*eased+4.2)
      state.ball.rotation.set(eased*5,eased*7,eased*3)
      const dive=Math.max(0,Math.min(1,(t-.24)/.48))
      state.keeper.position.set(keeperX*dive,Math.sin(dive*Math.PI)*.65,-5.25)
      state.keeper.rotation.z=(keeperZone===0?1:keeperZone===2?-1:0)*dive*.65
      // The ball pushes the goal net backwards after crossing the goal line.
      const impact=Math.max(0,Math.min(1,(t-.82)/.18))
      const positions=state.net.attributes.position.array as Float32Array
      for(let i=0;i<positions.length;i+=3){
        const x=state.netBase[i],y=state.netBase[i+1],z=state.netBase[i+2]
        const dx=x-targetX,dy=y-1.35
        const influence=Math.exp(-(dx*dx/2.1+dy*dy/1.5))
        positions[i]=x
        positions[i+1]=y
        positions[i+2]=z-impact*.72*influence
      }
      state.net.attributes.position.needsUpdate=true
      if(t<1)raf=requestAnimationFrame(step)
    }
    raf=requestAnimationFrame(step)
    return()=>cancelAnimationFrame(raf)
  },[animating,ballZone,keeperZone,phase])

  return <div className="football-scene" ref={host} aria-label="Объёмная футбольная сцена с воротами, вратарём и бьющим"><div className="scene-tag">NIGHT MATCH · 3D ARENA</div></div>
}
