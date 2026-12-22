import { useEffect, useRef } from 'react'
import * as THREE from 'three'

type Props = { animating: boolean; ballZone: number | null; keeperZone: number | null; phase: 'shoot' | 'defend' | 'finished'; shotQuality: 'weak' | 'normal' | 'strong' | null }

export default function FootballScene({ animating, ballZone, keeperZone, phase, shotQuality }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<{ ball: THREE.Group; keeper: THREE.Group; ballStart: THREE.Vector3; keeperStart: THREE.Vector3; kickLeg: THREE.Group; net: THREE.BufferGeometry; netBase: Float32Array } | null>(null)

  useEffect(() => {
    if (!host.current) return
    const root = host.current
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0879c5')
    const camera = new THREE.OrthographicCamera(-10, 10, 17, -17, 0.1, 100)
    camera.position.set(0, 17, 16)
    camera.lookAt(0, 0, -4.5)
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
      const glow = new THREE.Mesh(new THREE.SphereGeometry(.18,8,6), new THREE.MeshBasicMaterial({color:'#e9f5ff'}))
      glow.position.set(x,y,z); scene.add(glow)
    })

    const mat = (color: string, roughness=1) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true })
    const turf = new THREE.Mesh(new THREE.PlaneGeometry(34, 42), mat('#39b91f'))
    turf.rotation.x = -Math.PI/2; turf.position.set(0,-.04,-3); turf.receiveShadow=true; scene.add(turf)
    for (let i=0;i<8;i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.6), mat(i%2 ? '#43c522' : '#36b51d'))
      stripe.rotation.x=-Math.PI/2; stripe.position.set(0,-.025,-20+i*4.8); scene.add(stripe)
    }
    const lineMat=new THREE.MeshBasicMaterial({color:'#e9f3df'})
    function line(points:THREE.Vector3[], material:THREE.Material=lineMat){
      const geo=new THREE.BufferGeometry().setFromPoints(points)
      const mesh=new THREE.Line(geo,material);scene.add(mesh);return mesh
    }
    line([new THREE.Vector3(-5.3,.015,5),new THREE.Vector3(5.3,.015,5)])
    line([new THREE.Vector3(-5.3,.015,5),new THREE.Vector3(-5.3,.015,-5.7),new THREE.Vector3(5.3,.015,-5.7),new THREE.Vector3(5.3,.015,5)])
    const arc=[]
    for(let i=0;i<=40;i++){const a=Math.PI*i/40;arc.push(new THREE.Vector3(Math.cos(a)*2.1,.02,1.1+Math.sin(a)*2.1))}
    line(arc)
    const spot=new THREE.Mesh(new THREE.CircleGeometry(.11,12),lineMat);spot.rotation.x=-Math.PI/2;spot.position.set(0,.025,4.2);scene.add(spot)

    // Layered blue stadium stands with readable, cheering 2D crowd silhouettes.
    for(let row=0;row<5;row++){
      const stand=new THREE.Mesh(new THREE.BoxGeometry(28,1.05,.72),new THREE.MeshBasicMaterial({color:row%2?'#0875b9':'#07528f'}))
      stand.position.set(0,1.1+row*.72,-12.1-row*.82);scene.add(stand)
      for(let j=0;j<38;j++){
        const x=-13.1+j*.71+(row%2)*.25
        const crowdMat=new THREE.MeshBasicMaterial({color:['#07518e','#0b65a8','#104c82','#126cae'][(j+row*3)%4]})
        const person=new THREE.Group()
        const body=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,.48,5),crowdMat);body.position.y=.24;person.add(body)
        const head=new THREE.Mesh(new THREE.CircleGeometry(.115,7),crowdMat);head.position.set(0,.55,.01);person.add(head)
        const armL=new THREE.Mesh(new THREE.BoxGeometry(.09,.4,.08),crowdMat);armL.position.set(-.19,.47,0);armL.rotation.z=-.55;person.add(armL)
        const armR=armL.clone();armR.position.x=.19;armR.rotation.z=.55;person.add(armR)
        person.position.set(x,1.48+row*.72,-12.1-row*.82);scene.add(person)
      }
    }
    // Continuous pitch-side advertising ribbon in front of the supporters.
    const adMat=new THREE.MeshBasicMaterial({color:'#e9f2f4'})
    const adBoard=new THREE.Mesh(new THREE.BoxGeometry(28,.62,.22),adMat)
    adBoard.position.set(0,.82,-9.65);scene.add(adBoard)
    const adCanvas=document.createElement('canvas');adCanvas.width=1024;adCanvas.height=128
    const adCtx=adCanvas.getContext('2d')!
    adCtx.fillStyle='#073e7e';adCtx.fillRect(0,0,1024,128)
    adCtx.font='900 72px Arial';adCtx.textAlign='center';adCtx.textBaseline='middle'
    for(let x=130;x<1024;x+=340){adCtx.fillStyle='#ffca28';adCtx.fillText('♛',x-100,64);adCtx.fillStyle='#ffffff';adCtx.fillText('PENALTY MONEY',x+55,64)}
    const adTexture=new THREE.CanvasTexture(adCanvas);adTexture.colorSpace=THREE.SRGBColorSpace
    const adFace=new THREE.Mesh(new THREE.PlaneGeometry(28,.62),new THREE.MeshBasicMaterial({map:adTexture}))
    adFace.position.set(0,.82,-9.52);scene.add(adFace)
    // Floodlight banks and their blue-white glow.
    for(const side of [-1,1]){
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,6,6),new THREE.MeshBasicMaterial({color:'#b8d7e8'}))
      pole.position.set(side*12.5,5.1,-12.5);scene.add(pole)
      const bank=new THREE.Mesh(new THREE.BoxGeometry(2.4,.32,.22),new THREE.MeshBasicMaterial({color:'#d8efff'}))
      bank.position.set(side*12.5,8.1,-12.5);scene.add(bank)
      for(let k=0;k<6;k++){
        const bulb=new THREE.Mesh(new THREE.SphereGeometry(.13,7,5),new THREE.MeshBasicMaterial({color:'#ffffff'}))
        bulb.position.set(side*11.55+k*.38,8.1,-12.34);scene.add(bulb)
      }
    }

    // Full-size goal frame with a deep, visibly woven net.
    const postMat=mat('#f4f6f1',.42)
    const bar=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m
    }
    bar(.17,3.12,.17,-4.1,1.56,-5.9,postMat)
    bar(.17,3.12,.17,4.1,1.56,-5.9,postMat)
    bar(8.35,.17,.17,0,3.12,-5.9,postMat)
    bar(.12,2.9,.12,-4.02,1.48,-7.72,postMat)
    bar(.12,2.9,.12,4.02,1.48,-7.72,postMat)
    bar(8.1,.12,.12,0,2.92,-7.72,postMat)
    const netMat=new THREE.LineBasicMaterial({color:'#e0eee4',transparent:true,opacity:.68})
    const netPositions:number[]=[]
    // Back wall: tight square mesh, connected to the goal frame.
    for(let x=-4.05;x<=4.051;x+=.22)netPositions.push(x,.08,-7.72,x,2.94,-7.72)
    for(let y=.08;y<=2.941;y+=.22)netPositions.push(-4.05,y,-7.72,4.05,y,-7.72)
    // Roof and two side walls create real depth.
    for(let x=-4.05;x<=4.051;x+=.22)netPositions.push(x,2.94,-5.9,x,2.94,-7.72)
    for(let z=-7.72;z<=-5.899;z+=.22)netPositions.push(-4.05,.08,z,-4.05,2.94,z,4.05,.08,z,4.05,2.94,z)
    for(let y=.08;y<=2.941;y+=.22)netPositions.push(-4.05,y,-5.9,-4.05,y,-7.72,4.05,y,-5.9,4.05,y,-7.72)
    const netGeometry=new THREE.BufferGeometry()
    netGeometry.setAttribute('position',new THREE.Float32BufferAttribute(netPositions,3))
    scene.add(new THREE.LineSegments(netGeometry,netMat))
    const netBase=new Float32Array(netPositions)

    const skin=mat('#d7a47d'), hair=mat('#33251f'), white=mat('#f3f5ef'), green=mat('#178c35'), orange=mat('#929eaa'), dark=mat('#17242b'), sock=mat('#e9eee8'), glove=mat('#f4f0d7')
    const addMesh=(g:THREE.Group,geo:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,rz=0)=>{
      const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.z=rz;m.castShadow=true;m.receiveShadow=true;g.add(m);return m
    }
    function numberTexture(value:string,color:string){
      const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128
      const ctx=canvas.getContext('2d')!
      ctx.clearRect(0,0,128,128);ctx.font='900 100px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.lineWidth=7;ctx.strokeStyle='#26342b';ctx.strokeText(value,64,67);ctx.fillStyle=color;ctx.fillText(value,64,67)
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace
      return new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false})
    }
    function createPlayer(kit:THREE.Material,shorts:THREE.Material,num:string,goalie=false){
      const g=new THREE.Group()
      // Neck, head and hair silhouette.
      addMesh(g,new THREE.CylinderGeometry(.105,.12,.2,8),skin,0,1.86,0)
      addMesh(g,new THREE.SphereGeometry(.285,10,8),skin,0,2.12,0)
      addMesh(g,new THREE.SphereGeometry(.292,9,6,0,Math.PI*2,0,Math.PI*.48),hair,0,2.19,-.015)
      // Jersey, shoulder panels and hem.
      addMesh(g,new THREE.CylinderGeometry(.37,.43,.92,8),kit,0,1.35,0)
      addMesh(g,new THREE.BoxGeometry(.78,.12,.39),goalie?glove:green,0,1.05,0)
      for(const s of [-1,1]){
        addMesh(g,new THREE.CylinderGeometry(.13,.15,.68,7),kit,s*.43,1.39,0,s*.58)
        addMesh(g,new THREE.CylinderGeometry(.105,.12,.19,7),skin,s*.64,1.03,0,s*.58)
      }
      addMesh(g,new THREE.CylinderGeometry(.39,.35,.34,8),shorts,0,.72,0)
      for(const s of [-1,1]){
        addMesh(g,new THREE.CylinderGeometry(.13,.115,.62,7),sock,s*.19,.28,0,s*.035)
        addMesh(g,new THREE.BoxGeometry(.24,.14,.42),dark,s*.19,-.04,.12)
        addMesh(g,new THREE.BoxGeometry(.07,.55,.405),goalie?glove:green,s*.29,1.38,.205)
      }
      // Large shirt numbers on the front and back.
      const numberMat=numberTexture(num,goalie?'#ffffff':'#17242b')
      const front=addMesh(g,new THREE.PlaneGeometry(.35,.43),numberMat,0,1.39,.222)
      front.rotation.y=0
      const back=addMesh(g,new THREE.PlaneGeometry(.35,.43),numberMat,0,1.39,-.222)
      back.rotation.y=Math.PI
      if(goalie){
        for(const s of [-1,1]){
          addMesh(g,new THREE.BoxGeometry(.3,.22,.13),glove,s*.76,.98,.02,s*.12)
          addMesh(g,new THREE.BoxGeometry(.24,.07,.14),green,s*.76,.86,.02,s*.12)
        }
        addMesh(g,new THREE.BoxGeometry(.7,.1,.42),green,0,1.84,.01)
      }
      return g
    }
    const keeper=createPlayer(orange,orange,'1',true)
    keeper.position.set(0,0,-5.25);keeper.scale.set(.72,.72,.72);scene.add(keeper)
    const shooter=createPlayer(white,dark,'10',false)
    shooter.position.set(-.65,0,6.1);shooter.scale.set(.76,.76,.76);shooter.rotation.y=-.12;scene.add(shooter)
    const kickLeg=new THREE.Group()
    kickLeg.position.set(.2,.62,.03);shooter.add(kickLeg)
    addMesh(kickLeg,new THREE.CylinderGeometry(.14,.12,.43,7),dark,0,-.2,0)
    const shin=addMesh(kickLeg,new THREE.CylinderGeometry(.11,.095,.42,7),sock,.02,-.58,.08)
    shin.rotation.x=-.12
    addMesh(kickLeg,new THREE.BoxGeometry(.22,.14,.38),green,.02,-.82,.22)

    const ball=new THREE.Group()
    const sphere=new THREE.Mesh(new THREE.SphereGeometry(.29,12,10),mat('#f5f5ee',.55));ball.add(sphere)
    const patchMat=mat('#172127',.7)
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5
      const patch=new THREE.Mesh(new THREE.CircleGeometry(.105,5),patchMat)
      patch.position.set(Math.cos(a)*.23,Math.sin(a)*.23,.245);ball.add(patch)
    }
    ball.position.set(0,.34,4.2);scene.add(ball)
    const ballStart=ball.position.clone(),keeperStart=keeper.position.clone()
    sceneRef.current={ball,keeper,ballStart,keeperStart,kickLeg,net:netGeometry,netBase}

    const resize=()=>{if(!root.isConnected)return;const aspect=root.clientWidth/root.clientHeight;camera.left=-17*aspect/1.7;camera.right=17*aspect/1.7;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight)}
    const observer=new ResizeObserver(resize);observer.observe(root)
    let raf=0
    const render=()=>{raf=requestAnimationFrame(render);renderer.render(scene,camera)}
    render()
    return()=>{cancelAnimationFrame(raf);observer.disconnect();renderer.dispose();root.removeChild(renderer.domElement);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}})}
  },[])

  useEffect(()=>{
    const state=sceneRef.current
    if(!state)return
    state.ball.position.copy(state.ballStart);state.ball.rotation.set(0,0,0)
    state.keeper.position.copy(state.keeperStart);state.keeper.rotation.set(0,0,0)
    state.kickLeg.rotation.set(0,0,0)
    state.net.attributes.position.array.set(state.netBase)
    state.net.attributes.position.needsUpdate=true
    if(!animating||ballZone===null||keeperZone===null)return
    const targetX=(ballZone-1)*2.55
    const keeperX=(keeperZone-1)*2.15
    const start=performance.now(),duration=1550
    let raf=0
    const step=(now:number)=>{
      const t=Math.min(1,(now-start)/duration)
      const kick=t<.13?-Math.sin(t/.13*Math.PI)*.5:t<.34?Math.sin((t-.13)/.21*Math.PI)*1.12-.5:.62*Math.exp(-(t-.34)*5)
      state.kickLeg.rotation.x=kick
      const flight=Math.max(0,Math.min(1,(t-.22)/.68))
      const eased=flight*flight*(3-2*flight)
      const travel = shotQuality === 'weak' ? 5.2 : shotQuality === 'strong' ? 12.8 : 11.1
      const lift = shotQuality === 'weak' ? .35 : shotQuality === 'strong' ? 5.2 : 1.85
      state.ball.position.set(targetX*eased,.34+Math.sin(flight*Math.PI)*lift+(shotQuality === 'strong' ? flight*2.2 : 0),-travel*eased+4.2)
      state.ball.rotation.set(eased*5,eased*7,eased*3)
      const dive=Math.max(0,Math.min(1,(t-.24)/.48))
      state.keeper.position.set(keeperX*dive,Math.sin(dive*Math.PI)*.65,-5.25)
      state.keeper.rotation.z=(keeperZone===0?1:keeperZone===2?-1:0)*dive*.65
      // The net bows backwards at the impact point and springs back.
      const impact=shotQuality === 'normal' ? Math.max(0,Math.min(1,(t-.82)/.18)) : 0
      const positions=state.net.attributes.position.array as Float32Array
      for(let i=0;i<positions.length;i+=3){
        const x=state.netBase[i],y=state.netBase[i+1],z=state.netBase[i+2]
        const dx=x-targetX,dy=y-1.35
        const influence=Math.exp(-(dx*dx/2.1+dy*dy/1.5))
        positions[i]=x;positions[i+1]=y
        positions[i+2]=z-impact*.72*influence
      }
      state.net.attributes.position.needsUpdate=true
      if(t<1)raf=requestAnimationFrame(step)
    }
    raf=requestAnimationFrame(step)
    return()=>cancelAnimationFrame(raf)
  },[animating,ballZone,keeperZone,phase])

  return <div className="football-scene" ref={host} aria-label="Футбольное поле в мультяшном стиле 2.5D с воротами, вратарём и бьющим"><div className="scene-tag">PENALTY ARENA</div></div>
}
