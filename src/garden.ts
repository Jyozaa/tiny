import * as T from 'three'
import {Batch,V,tone,color,type Tint} from './mesh'
import {type Item,random,tau,samples,clamp} from './world'
import {Field,smooth} from './field'
import {ground,wind,solid,water} from './light'

const greens=['#799d37','#9db439','#5c912e','#b0b934','#629144','#87a62f']
const petals=['#fffadd','#fffef0','#ffc632','#f5a6ad','#d9beff']
const stone=['#a49883','#928c7d','#b4ab93','#837d75']
export function blossom(b:Batch,x:number,y:number,z:number,s:number,c:Tint){
 for(let k=0;k<5;k++){
 const a=k*tau/5,dx=Math.cos(a)*s,dz=Math.sin(a)*s
 b.face(new V(x,y,z),new V(x+dx-dz*.51,y+.42*s,z+dz+dx*.51),new V(x+dx+dz*.51,y+.52*s,z+dz-dx*.51),c,undefined,new V(0,1,0))
 }
 b.face(new V(x-s*.48,y+s*.25,z-s*.28),new V(x,y+s*.42,z+s*.55),new V(x+s*.48,y+s*.26,z-s*.28),'#ffb51c')
}
export function vegetation(a:Item,f:Field){
 const g=new T.Group(),b=new Batch(),l=new Batch(),r=random(a.seed)
 g.position.set(a.x,f.height(a),a.z)
 const rose=a.kind==='Rose',pink=a.kind==='Blossom',s=a.w
 g.userData.tree=a.kind==="Tree"||pink
 if(a.kind==='Rock'){
 for(let i=0;i<4;i++){
 const w=i?s*(.12+.14*r()):s*.46
 b.blob(i?(r()-.5)*s:0,0,i?(r()-.5)*s:0,w,w*(.6+.6*r()),w*.8,stone[i])
 }
 g.add(b.mesh(solid));return g
 }
 const far=Math.hypot(a.x,a.z)>21
 const trunk='#715039',leaf=pink?'#f68d9b':rose?'#64852e':greens[Math.floor(r()*greens.length)]
 if(!rose){
 b.beam(new V(0,-.25,0),new V(.04*s,s*.65,0),s*.104,s*.11,trunk,8)
 for(let i=0;i<5;i++)b.beam(new V(0,.16*s,0),new V(Math.cos(i*1.25)*s*.13,-.08,Math.sin(i*1.25)*s*.13),s*.055,s*.055,trunk,6)
 }
 for(let i=0;i<(rose?8:far?10:19);i++){
 const t=i*2.4,d=i===0?0:s*(.14+.23*r()),x=d*Math.cos(t),z=d*Math.sin(t)
 const y=rose?s*(.26+r()*.22):s*(1.04+.18*r())-d*1.05
 const size=s*(.165+.108*r())
 if(!rose){
 const mid=new V(x*.68,y*.7,z*.68)
 b.beam(new V(.018*s,s*(.29+r()*.13),0),mid,s*.049,s*.046,trunk,6)
 b.beam(mid,new V(x,y,z),s*.033,s*.032,trunk,6)
 }
 const base=tone(leaf,(.6+.5*r())*(pink?1.15:1))
 l.blob(x,y,z,size*.88,size*.78,size*.88,base,far)
 for(let j=0;j<(far?8:rose?14:49);j++){
 const az=r()*tau,dy=r()*1.85-.85,rad=Math.sqrt(1-dy*dy),dx=Math.cos(az)*rad,dz=Math.sin(az)*rad
 const k=size*(.8+.27*r()),u=x+dx*k,v=y+dy*k*.85,w=z+dz*k
 const c=tone(base,(1.03+dy*.45)*(.78+r()*.65))
 const m=size*(.094+.11*r())
 if(j%5===0)l.blob(u,v,w,m*1.45,m*1.21,m*1.45,c,true)
 for(let h=0;h<(far?1:3);h++){
 const o=u+(r()-.5)*m*1.9,p=v+(r()-.5)*m*1.9,q=w+(r()-.5)*m*1.9
 const nx=r()-.5,nz=r()-.5
 l.face(new V(o-m*.68,p,q),new V(o,p+m*.73,q-m*.58),new V(o+m*.68,p+m*.15,q),c,new V(o,p-m*.45,q+m*.54),new V(dx+nx,dy+.45,dz+nz).normalize())
 }
 if(rose&&dy>0&&j%3===0)blossom(l,u,v+m,w,s*.098,petals[a.seed%petals.length])
 }
 }
 if(b.xyz.length)g.add(b.mesh(solid))
 g.add(l.mesh(wind));return g
}
export function terrain(f:Field,X:number,Z:number,size=10){
 const g=new T.Group(),b=new Batch(),lake=new Batch(),flora=new Batch(),rocks=new Batch()
 const far=Math.hypot(X+size/2,Z+size/2)>25
 const count=far?18:54,step=size/count
 const r=random(X*7831+Z*723+234)
 function vertex(x:number,z:number){
 const h=f.at(x,z),{y,road,stone,shade}=h
 const dx=(f.at(x+.15,z).y-f.at(x-.15,z).y)/.3,dz=(f.at(x,z+.15).y-f.at(x,z-.15).y)/.3
 const c=color('#9bb547').clone().lerp(color('#688f39'),clamp(.46+.25*Math.sin(x*1.61+z)+.25*Math.cos(z*.8+x*.5)+.15*Math.sin(.46*x)))
 c.lerp(color('#92866c'),smooth(Math.hypot(dx,dz)-.55)).lerp(color(stone?'#b5aa94':'#e2bc82'),road)
 if(h.water>y-.12)c.lerp(color('#c6b478'),.75)
 c.multiplyScalar(shade*(.92+.15*r()))
 b.xyz.push(x,y,z);b.rgb.push(c.r,c.g,c.b)
 const n=new V(-dx,1,-dz).normalize();b.norm.push(n.x,n.y,n.z)
 return h
 }
 const values=[]
 for(let i=0;i<=count;i++)for(let j=0;j<=count;j++){
 const x=X+i*step,z=Z+j*step,k=values.length
 const h=vertex(x,z);values.push(h)
 if(!i||!j)continue
 const u=k-count-1
 b.index.push(k,u,u-1,k,u-1,k-1)
 if(h.water>h.y-.25){
 const t=h.water,c=tone('#188e9a',.78+.28*r()).lerp(color('#8ad2b8'),clamp(1-(t-h.y)*2.5))
 lake.face(new V(x-step,t,z-step),new V(x-step,t,z),new V(x,t,z),c,new V(x,t,z-step))
 }
 }
 g.add(b.mesh(ground,false))
 if(lake.xyz.length)g.add(lake.mesh(water,false))
 if(!far){
 for(let i=0;i<4300;i++){
 const x=X+r()*size,z=Z+r()*size
 const {y,water,road,stone:stonePath,blocked,flowers,erase}=f.at(x,z)
 const pick=r(),p=r(),q=r(),t=r()*tau
 if(water>=y){
 if(y>water-.25&&pick<.3){
 if(p<.49)rocks.blob(x,y,z,.22,.21,.28,stone[i%4])
 else for(let j=0;j<6;j++)flora.face(new V(x-.032,y,z),new V(x+.032,y,z),new V(x+.2*Math.cos(j),y+.25+q*.44,z+.19*Math.sin(j)),'#839633')
 }
 continue
 }
 if(road>.2){
 if((stonePath&&pick<.58)||pick<.037){
 const m=stonePath?.13+p*.085:.025+.04*p
 rocks.blob(x,y,z,m,m*.26,m*.8,tone(stone[i%4],1.44),true)
 }
 continue
 }
 if(blocked||erase)continue
 const patch=Math.sin(x*1.8+z*1.1)+Math.cos(z*2.2-x*.8)
 if(pick<.055+patch*.039+(flowers?.43:0)){
 const h=.115+p*.17
 flora.face(new V(x-.009,y-.03,z),new V(x+.009,y-.03,z),new V(x,y+h,z),'#587426')
 blossom(flora,x,y+h,z,.052+q*.057,petals[i%5])
 }else if(i<1550){
 const c=greens[i%greens.length]
 for(let j=0;j<3;j++){
 const dx=.068*Math.cos(t+j*2),dz=.068*Math.sin(t+j*2)
 flora.face(new V(x-dz*.29,y-.035,z+dx*.29),new V(x+dz*.29,y-.035,z-dx*.29),new V(x+dx,y+.06+p*.12,z+dz),c,undefined,new V(dx*7,1,dz*7).normalize())
 }
 }
 }
 g.add(flora.mesh(wind,false))
 if(rocks.xyz.length)g.add(rocks.mesh(solid))
 }
 return g
}
export function fence(a:Item,f:Field){
 const b=new Batch(),wall=a.kind==='Wall',pts=samples(a,wall?.64:1.22)
 let prev:T.Vector3|undefined
 for(const p of pts){
 const v=new V(p.x,f.height(p),p.z)
 if(!wall){
 b.box(v.x,v.y+a.h*.46,v.z,.145,a.h*1.18,.145,'#935c33',.028)
 b.box(v.x,v.y+a.h*1.047,v.z,.16,.062,.16,'#c59255')
 }
 if(prev){
 if(wall){
 const d=v.clone().sub(prev),mid=v.clone().lerp(prev,.5)
 const n=Math.ceil(a.h/.29)
 for(let j=0;j<n;j++)b.box(mid.x,mid.y+(j-.1)*a.h/n,mid.z,Math.hypot(d.x,d.z)+.038,(a.h+Math.abs(d.y))/n+.045,j===n-1?.52:.43,tone('#b3a58d',.87+(j%3)*.1),Math.atan2(d.y,Math.hypot(d.x,d.z)),0,-Math.atan2(d.z,d.x))
 }else for(const t of [.34,.8]){
 const off=new V(0,a.h*t,0)
 b.beam(prev.clone().add(off),v.clone().add(off),.094,.116,'#b17b45')
 }
 }
 prev=v
 }
 return b.mesh(solid)
}
