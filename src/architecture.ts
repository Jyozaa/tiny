import * as T from 'three'
import {Batch,V,tone} from './mesh'
import {angle,building,globalPoint,inside,random,tau,type Item} from './world'
import {Field} from './field'
import {flag,glass,solid} from './light'
import {blossom} from './garden'

const oak='#78412a',edge='#ab6639',shadow='#50332b',iron='#4a3830',sand='#dfc6a1'
function lantern(b:Batch,l:Batch,x:number,y:number,z:number){
 b.box(x,y+.22,z,.05,.06,.31,iron)
 l.box(x,y,z+.1,.14,.24,.14,'#ffbd47')
 for(const j of [-1,1]){
 b.box(x,y+j*.14,z+.1,.195,.053,.19,iron)
 b.box(x+j*.07,y,z+.174,.018,.26,.025,iron)
 }
}
function opening(b:Batch,l:Batch,a:Item,x:number,y:number,z:number,type:string,span:number,rand:()=>number){
 if(type==='Blank')return
 if(type==='Lantern'){lantern(b,l,x,y+1.15,z);return}
 if(type==='Door'){
 const w=Math.min(.47,span*.34),h=1.13
 b.box(x,y+h*.5,z,w*2,h,.13,shadow)
 for(let i=0;i<7;i++){
 const u=(i-3)*w/3.5,v=h+Math.sqrt(w*w-u*u)
 b.box(x+u,y+v/2,z+.065,w*.265,v,.075,tone('#9b572b',.8+rand()*.35))
 }
 for(let i=0;i<11;i++){
 const t=(i+.5)*Math.PI/11
 b.box(x+(w+.088)*Math.cos(t),y+h+(w+.088)*Math.sin(t),z+.05,.208,(w+.12)*.284,.25,tone(sand,.76+.24*rand()),t)
 }
 for(const j of [-1,1]){
 for(let i=0;i<4;i++)b.box(x+j*(w+.088),y+(i+.5)*h/4,z+.05,.19,h/4-.006,.24,tone(sand,.83+.22*rand()))
 b.box(x-w*.65,y+.61+j*.37,z+.116,w*.63,.055,.04,iron)
 }
 b.blob(x+w*.58,y+.76,z+.133,.056,.056,.053,'#dfad41')
 if(span>1.4)lantern(b,l,x+w+.29,y+1.42,z+.09)
 return
 }
 const w=Math.min(.68,span*.49),v=y+1.014,h=.876
 b.box(x,v,z,w+.14,h+.15,.13,shadow)
 l.box(x,v,z+.077,w,h,.046,'#394853')
 for(const j of [-1,1]){
 b.box(x+j*w*.5,v,z+.112,.07,h+.106,.11,edge)
 b.box(x,v+j*h*.56,z+.102,w+.21,.097,.163,oak)
 if(span>1.19&&a.finish!=='Masonry'){
 const u=x+j*(w*.5+.179)
 b.box(u,v,z+.04,.256,h+.05,.08,a.shutters)
 for(const s of [-1,1])b.box(u,v+s*.286,z+.094,.278,.063,.054,tone(a.shutters,.69))
 b.box(u,v,z+.087,.016,h,.018,tone(a.shutters,.65))
 }
 }
 b.box(x,v,z+.103,.04,h,.09,edge);b.box(x,v+.097,z+.121,w,.046,.064,edge)
 b.box(x,v-.54,z+.08,w+.29,.115,.36,sand)
 if(a.finish!=='Masonry'&&rand()>.21){
 b.box(x,v-.56,z+.244,w+.16,.177,.22,edge)
 for(let i=0;i<9;i++){
 const u=x+(i-4)*w*.115
 b.blob(u,v-.42,z+.272,.092,.092,.117,i%2?'#58702f':'#738935',true)
 blossom(b,u,v-.364+rand()*.077,z+.33,.091,i%3?'#fff7d2':'#f69375')
 }
 }
}

export function architecture(a:Item,f:Field){
 const g=new T.Group(),b=new Batch(),l=new Batch(),roof=new Batch(),cloth=new Batch(),r=random(a.seed)
 const {y,depth}=f.base(a),h=a.h,w=a.w,d=a.d,p=a.pitch,e=a.eaves
 const near=f.near(a.x,a.z,Math.max(w,d)).filter(v=>building(v)&&v.id!==a.id).map(v=>({v,top:f.base(v).y+v.h+(v.flat?0:v.pitch)}))
 const covered=(x:number,z:number,height:number,pad=.25)=>{
 const pos=globalPoint(a,x,z)
 return near.some(({v,top})=>top>height+y&&inside(v,pos,pad))
 }
 g.position.set(a.x,y,a.z);g.rotation.y=angle(a)
 const tower=a.kind==='Tower',masonry=a.finish==='Masonry'
 const sides=tower?28:4,levels=Math.max(1,Math.floor(h/1.8))
 const offset=(a.seed%109)*.00009
 // A small stable course offset prevents coplanar joins along aligned wings.
 const coreTop=h+offset
 if(!tower){
 b.box(0,(coreTop-depth)/2,0,w+offset,coreTop+depth,d+offset,masonry?tone(a.wall,.72):a.wall)
 b.box(0,(.38-depth)/2,0,w+.045,.38+depth,d+.045,'#a79480')
 }
 if(tower){
 const body=new T.CylinderGeometry(.5,.5,h+depth,sides)
 b.add(body,new V(0,(h-depth)/2,0),new V(w,1,d),tone(a.wall,masonry?.72:1));body.dispose()
 }
 for(let i=0;i<sides;i++){
 const t=i*tau/sides
 const width=tower?Math.hypot(w*Math.cos(t),d*Math.sin(t))*Math.PI/sides:i%2?d:w
 const z=tower?0:(i%2?w:d)*.5+offset
 if(tower){
 const n=Math.atan2(Math.sin(t)*d,Math.cos(t)*w)
 for(const m of [b,l])m.place(w*.5*Math.sin(t),0,d*.5*Math.cos(t),n)
 }else for(const m of [b,l])m.place(0,0,0,t)
 const rows=Math.ceil(((masonry?h:.38)+depth)/.305)
 const row=((masonry?h:.38)+depth)/rows
 for(let j=0;j<rows;j++){
 const v=-depth+(j+.5)*row
 if(tower){
 const u=t+(j%2)*Math.PI/sides
 b.place(w*.5*Math.sin(u),0,d*.5*Math.cos(u),Math.atan2(Math.sin(u)*d,Math.cos(u)*w))
 b.box(0,v,0,width*.996,row-.009,.118+r()*.034,tone(a.wall,.77+r()*.31))
 }else{
 const count=Math.ceil(width/.6),bw=width/count
 for(let k=0;k<count+j%2;k++){
 const short=j%2&&(k===0||k===count)
 b.box(-width/2+bw*(k+(j%2?0:.5)+(short?(k?-.25:.25):0)),v,z,bw*(short?.5:1)-.011,row-.009,.133+r()*.038,tone(masonry?a.wall:sand,.7+.33*r()))
 }
 }
 }
 if(tower){
 b.place(w*.5*Math.sin(t),0,d*.5*Math.cos(t),Math.atan2(Math.sin(t)*d,Math.cos(t)*w))
 b.box(0,h-.09,0,width*1.16,.22,.36,sand)
 b.box(0,h-.49,0,width*1.11,.095,.18,tone(sand,.83))
 if(i%2===0)b.box(0,h-.294,.063,width*.61,.29,.238,tone(sand,.95))
 }else{
 for(const sign of [-1,1]){
 b.box(sign*(width*.5-.04),h*.5,z,.16,h,.145,oak)
 for(let j=0;j<h/.35-1;j++)if(j<3||a.finish!=='Timber')b.box(sign*(width*.5-.091),j*.35+.17,z,.28+.11*(j%2),.335,.221,tone(sand,.78+.22*r()))
 }
 for(let j=1;j<=levels;j++)b.box(0,h*j/levels-.072,z,width+.18,.153,.205,oak)
 if(!a.flat&&i%2===0){
 b.face(new V(-width/2,h,z),new V(width/2,h,z),new V(0,h+p,z),a.wall)
 for(let k=-2;k<=2;k++){
 const x=k*width*.155,H=p*(1-2*Math.abs(x)/width)
 b.box(x,h+H*.5,z+.021,.113,H,.14,oak)
 if(k!==0)b.beam(new V(x,h,z+.017),new V(x*.5,h+H*.68,z+.017),.096,.106,oak)
 }
 }
 }
 if(tower&&i%7)continue
 let bays=tower?1:Math.max(1,Math.floor(width/1.35))
 if(i===0&&!tower&&bays===2)bays=3
 const span=width/bays
 for(let k=0;k<bays;k++){
 const x=-width/2+(k+.5)*span
 if(a.finish==='Timber'&&k&&!tower){
 b.box(x-span*.5,h*.5,z+.016,.112,h,.123,oak)
 for(let j=1;j<=levels;j++)for(const sign of [-1,1]){
 const v=j*h/levels
 b.beam(new V(x-span*.5,v-.51,z+.035),new V(x-span*.5+sign*.43,v-.06,z+.035),.087,.12,oak)
 }
 }
 for(let j=0;j<levels;j++){
 const v=j*h/levels
 const xx=x*Math.cos(t)+(tower?w*.5:z)*Math.sin(t),zz=(tower?d*.5:z)*Math.cos(t)-x*Math.sin(t)
 if(covered(xx,zz,v+.34,.57))continue
 const index=tower?i/7*10+j:i*100+k*10+j
 const type=a.bays[index]??(i===0&&k===Math.floor(bays/2)&&!j?'Door':'Window')
 const delta=tower||masonry?.088:.016
 opening(b,l,a,x,v,z+delta,type,tower?1.12:span,r)
 if(type==='Door'&&!j){
 const foot=globalPoint(a,xx+Math.sin(t)*.3,zz+Math.cos(t)*.3)
 const rise=Math.max(.08,y-f.height(foot)),steps=Math.min(8,Math.ceil(rise/.18))
 for(let s=0;s<steps;s++){
 const height=rise*(steps-s)/steps
 b.box(x,height-rise-.08-depth*.5,z+.23+s*.23,1.29,depth+.16,.5,s%2?sand:'#c9ae8b')
 }
 }
 }
 }
 }
 if(a.flat){
 if(!tower)roof.box(0,h+.04,0,w+e,.14,d+e,a.roof)
 for(let j=0;j<sides;j++){
 const t=j*tau/sides,L=j%2?d:w
 if(tower){
 roof.place(w*.5*Math.sin(t),0,d*.5*Math.cos(t),Math.atan2(d*Math.sin(t),w*Math.cos(t)))
 roof.box(0,h+.13,0,Math.hypot(w*Math.cos(t),d*Math.sin(t))*.128,j%2?.29:.72,.33,a.wall)
 }else{
 roof.place(0,0,0,t)
 const count=Math.ceil(L/.78)
 for(let k=0;k<count;k++)roof.box((k+.5)*L/count-L*.5,h+.25,(j%2?w:d)/2,L/count*.56,.49,.31,a.wall)
 }
 }
 }else if(tower){
 const rows=Math.ceil(p/.24)
 for(let j=0;j<rows;j++){
 const count=Math.max(9,Math.ceil(2*Math.PI*(1-j/rows)*(w+d)*.25/.39))
 for(let k=0;k<count;k++){
 function v(i:number,n:number){
 const t=(k+i+(j%2)*.5)*tau/count,rate=(j+n)/rows,scale=(1-rate)*(1-rate*.26)+(n?0:.019)
 return new V(Math.sin(t)*(w/2+e)*scale,h+rate*p,Math.cos(t)*(d/2+e)*scale)
 }
 const A=v(0,0),B=v(1,0),C=v(1,1),D=v(0,1)
 roof.face(A,B,C,tone(a.roof,.78+r()*.49),D)
 roof.face(A,A.clone().setY(A.y-.061),B.clone().setY(B.y-.061),tone(a.roof,.55),B)
 }
 }
 const core=new T.CylinderGeometry(.015,1,p,sides)
 roof.add(core,new V(0,h+p*.5,0),new V((w/2+e)*.825,1,(d/2+e)*.825),tone(a.roof,.55));core.dispose()
 const apex=h+p
 roof.box(0,apex+.26,0,.062,1,.062,oak)
 roof.blob(0,apex+.77,0,.092,.103,.092,'#f9ab3f')
 for(let i=0;i<15;i++){
 const pt=(k:number,j:number)=>new V(k*.113,apex+.65-j*.36-.014*k+.07*Math.sin(k*.42),.1*Math.sin(k*.49))
 cloth.face(pt(i,0),pt(i,1),pt(i+1,1),'#cf3929',pt(i+1,0))
 }
 }else{
 const run=w/2+e,slant=Math.hypot(run,p),len=d+2*e,rows=Math.ceil(slant/.307),cols=Math.ceil(len/.4)
 for(const sign of [-1,1]){
 const rot=-sign*Math.atan2(p,run)
 roof.box(sign*run*.5,h+p*.5,0,slant+.08,.155,len,shadow,rot)
 for(let j=0;j<rows;j++){
 const u=(j+.5)/rows,x=sign*run*(1-u),v=h+p*u+.12
 for(let k=0;k<cols+j%2;k++){
 const short=j%2&&(k===0||k===cols),z=-len/2+len/cols*(k+(j%2?0:.5)+(short?(k?-.25:.25):0))
 if(near.some(({v:other})=>other.h+f.height(other)>y+v+.23&&inside(other,globalPoint(a,x,z),-.3)))continue
 roof.box(x,v+r()*.016,z,slant/rows+.018,.105,len/cols*(short?.5:1)-.016,tone(a.roof,.8+.37*r()),rot-sign*.165)
 }
 }
 for(const side of [-1,1])roof.box(sign*run*.5,h+p*.5,side*len*.5,slant+.15,.226,.123,edge,rot)
 roof.box(sign*run,h-.02,0,.17,.232,len+.12,oak)
 }
 for(let i=0;i<cols;i++)roof.beam(new V(0,h+p+.12,i*len/cols-len*.5),new V(0,h+p+.12,(i+1)*len/cols-len*.5),.345,.345,tone(a.roof,1+r()*.27),9)
 }
 roof.place()
 const [cx,cz]=[[-.22*w,-d*.18],[-.22*w,d*.19],[.23*w,-d*.17],[.22*w,d*.15]].find(([x,z])=>!covered(x,z,h,.48))??[0,0]
 if(a.chimney&&!tower&&!covered(cx,cz,h,.48)){
 const top=h+(a.flat?.84:p+.72)
 roof.box(cx,(h+top)*.5,cz,.5,top-h,.51,'#9a7356')
 for(let i=0;i<(top-h)/.23;i++)for(const j of [-1,1])roof.box(cx+j*.144,h+.23*i,cz,.28,.219,.555,tone(sand,.66+.38*r()))
 roof.box(cx,top,cz,.687,.168,.68,sand)
 roof.box(cx,top+.166,cz,.39,.213,.394,edge)
 g.userData.smoke=new V(cx,top+.32,cz)
 }
 g.add(b.mesh(solid),roof.mesh(solid))
 if(l.xyz.length)g.add(l.mesh(glass))
 if(cloth.xyz.length)g.add(cloth.mesh(flag))
 return g
}
