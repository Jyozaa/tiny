import * as T from 'three'
import {Batch,V} from './mesh'
import {random,tau,clamp} from './world'
import {solid} from './light'
import type {Stage} from './scene'

const rng=random(307)
function sheep(){
 const g=new T.Group(),head=new T.Group(),body=new Batch(),face=new Batch()
 const wool='#fff2d4',dark='#644a39'
 body.blob(0,.4,0,.32,.29,.49,wool)
 for(let i=0;i<23;i++){
 const t=i*2.4,u=Math.sin(i*17)
 body.blob(Math.cos(t)*.18,.44+u*.128,Math.sin(t)*.3,.17,.18,.167,wool)
 }
 for(const j of [-1,1]){
 for(const k of [-1,1])body.beam(new V(j*.16,.02,k*.26),new V(j*.15,.4,k*.26),.077,.078,dark,7)
 face.blob(j*.175,.07,.018,.104,.046,.061,dark)
 face.blob(j*.11,.013,.139,.024,.03,.032,'#241d19')
 }
 face.blob(0,0,.024,.15,.174,.19,dark)
 face.blob(0,.126,0,.166,.092,.151,wool)
 head.position.set(0,.42,.42)
 head.add(face.mesh(solid));g.add(body.mesh(solid),head)
 return {g,head,dir:rng()*tau,wait:1+rng()*2,walk:false,age:0}
}
function smokeMaterial(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`attribute float fade;varying float v;
 void main(){vec4 pos=modelViewMatrix*vec4(position,1.);v=fade;
 gl_PointSize=(1.-fade)*750./max(1.,-pos.z);gl_Position=projectionMatrix*pos;}`,
 fragmentShader:`varying float v;void main(){
 float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.965,.89,v*.48*(1.-smoothstep(.06,.5,d)));}`})
}
export class Life{
 flock=Array.from({length:6},sheep)
 smoke=new T.BufferGeometry()
 pos=new T.BufferAttribute(new Float32Array(360*3),3)
 fade=new T.BufferAttribute(new Float32Array(360),1)
 t=0
 birds:T.Group[]=[]
 constructor(public stage:Stage){
 const spots=[[-5.35,4],[-7,2.6],[-9,4.8],[7.29,.6],[10,-2],[-3,9]]
 this.flock.forEach(({g},i)=>{
 const [x,z]=spots[i];g.position.set(x,0,z);stage.scene.add(g)
 })
 const puff=new T.Points(this.smoke,smokeMaterial())
 this.smoke.setAttribute('position',this.pos);this.smoke.setAttribute('fade',this.fade)
 puff.frustumCulled=false;stage.scene.add(puff)
 for(let i=0;i<5;i++){
 const bird=new T.Group()
 for(const j of [-1,1]){
 const b=new Batch()
 b.face(new V(0,0,-.14),new V(.4*j,.03,0),new V(0,0,.14),'#493f34')
 bird.add(b.mesh(solid,false))
 }
 this.birds.push(bird);stage.scene.add(bird)
 }
 }
 step(dt:number){
 this.t+=dt
 const {field,objects}=this.stage
 for(const a of this.flock){
 const v=a.g.position
 const free=(x:number,z:number)=>{
 const f=field.at(x,z)
 return !f.blocked&&f.y>=f.water&&f.road<.2&&Math.hypot(x,z)<18
 }
 if(!free(v.x,v.z)){
 a.g.visible=false
 for(let i=0;i<16;i++){
 const x=v.x+(rng()-.5)*5,z=v.z+(rng()-.5)*5
 if(free(x,z)){v.x=x;v.z=z;a.age=0;break}
 }
 continue
 }
 a.g.visible=true;a.age+=dt;a.g.scale.setScalar(clamp(.3+a.age*1.7))
 a.wait-=dt
 if(a.wait<=0){a.walk=!a.walk;a.wait=2+rng()*6;a.dir+=rng()*3-1.5}
 if(a.walk){
 a.g.rotation.y+=(a.dir-a.g.rotation.y)*(1-Math.exp(-dt*3))
 const dx=Math.sin(a.g.rotation.y),dz=Math.cos(a.g.rotation.y)
 if(free(v.x+dx*.55,v.z+dz*.55)){v.x+=dx*dt*.32;v.z+=dz*dt*.32}
 else{a.walk=false;a.dir+=2.6}
 }
 a.head.rotation.x+=( (a.walk?.07:.87+.19*Math.sin(this.t*2+a.dir))-a.head.rotation.x)*dt*4
 a.head.position.y=.441-.206*a.head.rotation.x
 v.y=field.height(v)+(a.walk?.04*Math.abs(Math.sin(this.t*7)):0)
 }
 let n=0
 for(const {obj} of objects.values()){
 if(!obj.userData.smoke||n>=360)continue
 const at=obj.localToWorld(obj.userData.smoke.clone())
 for(let i=0;i<12;i++){
 const t=(this.t*.255+i/12+at.x*2+130)%1
 this.pos.setXYZ(n,at.x+t*t*1.37+.082*Math.sin(t*10+this.t),at.y+t*1.88,at.z+.14*Math.cos(t*6+at.x))
 this.fade.setX(n++,(1-t)*.61)
 }
 }
 this.pos.needsUpdate=this.fade.needsUpdate=true;this.smoke.setDrawRange(0,n)
 this.birds.forEach((g,i)=>{
 const t=this.t*.104+i*.108
 g.position.set(16*Math.cos(t),11+i*.42,15*Math.sin(t)+i*.44);g.rotation.y=-t
 g.children.forEach((w,k)=>w.rotation.z=(k?1:-1)*(.16+.49*Math.sin(t*78+i)))
 })
 }
}
