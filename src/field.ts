import {brush,building,boundary,clamp,globalPoint,inside,path,radius,samples, type Item,type Point} from './world'
export function smooth(n:number){n=clamp(n);return n*n*(3-2*n)}
export function relief(x:number,z:number){
 const d=Math.hypot(x,z)
 return .08*Math.sin(x*.55)*Math.cos(z*.43)+smooth((d-6)/16)*(2.5+1.6*Math.sin(.24*x+.15*z)+1.1*Math.cos(.33*z)+.65*Math.sin(.52*x-.37*z))+smooth((d-24)/34)*6
}
type Patch={a:Item,p:Point[]}
function distance(x:number,z:number,p:Point[]){
 let n=Infinity
 for(const v of p)n=Math.min(n,(x-v.x)**2+(z-v.z)**2)
 return Math.sqrt(n)
}
export const cell=(x:number,z:number)=>Math.floor(x/4)*1000+Math.floor(z/4)
export class Field{
 bins=new Map<number,Patch[]>()
 keys=new Map<Item,string>()
 constructor(public items:Item[]){
 for(const a of items){
 this.keys.set(a,JSON.stringify(a))
 const r=radius(a)+1
 const patches=new Map<number,Patch>()
 for(const v of brush(a)?samples(a,.21):[a]){
 for(let i=Math.floor((v.x-r)/4);i<=Math.floor((v.x+r)/4);i++)
 for(let j=Math.floor((v.z-r)/4);j<=Math.floor((v.z+r)/4);j++){
 const key=i*1000+j
 let patch=patches.get(key)
 if(!patch){
 patch={a,p:[]};patches.set(key,patch)
 if(!this.bins.has(key))this.bins.set(key,[])
 this.bins.get(key)!.push(patch)
 }
 patch.p.push(v)
 }
 }
 }
 }
 near(x:number,z:number,r:number){
 const set=new Set<Item>()
 for(let i=Math.floor((x-r)/4);i<=Math.floor((x+r)/4);i++)
 for(let j=Math.floor((z-r)/4);j<=Math.floor((z+r)/4);j++)
 for(const v of this.bins.get(i*1000+j)??[])set.add(v.a)
 return [...set]
 }
 at(x:number,z:number){
 let y=relief(x,z),water=-99,road=0,stone=false,blocked=false,flowers=false,shade=1,erase=false
 const pos={x,z}
 for(const {a,p} of this.bins.get(cell(x,z))??[]){
 if(building(a)){
 if(inside(a,pos,.38))blocked=true
 if(inside(a,pos,.67))shade=Math.min(shade,.69)
 continue
 }
 const d=distance(x,z,p)
 if(path(a)){
 const f=smooth((a.w*.5+.16-d+.052*Math.sin(6*x+z)*Math.sin(9*z))/.28)
 if(f>road){road=f;stone=a.kind==='Stone'}
 if(d<a.w*.52+.04)blocked=true
 }else if(boundary(a)){
 if(d<(a.kind==='Wall'?.3:.13))blocked=true
 }else if(d<a.w){
 const t=smooth(1-d/a.w)
 switch(a.kind){
 case 'Raise':case 'Lower':y+=t*(a.kind==='Raise'?1:-1)*Math.min(1.8,a.w*.53);break
 case 'Level':y+=(a.level-y)*smooth(2.1*(1-d/a.w));break
 case 'Pond':{
 const v=smooth((1-d/a.w)*2.5)
 y+=(a.level-.8-y)*v
 if(v>.08)water=a.level-.2
 break}
 case 'Erase': erase=true;break
 case 'Flowers': flowers=true;break
 default:if(d<a.w*(a.kind==='Tree'||a.kind==='Blossom'?.1:.39))blocked=true
 shade=Math.min(shade,1-t*.48)
 }
 }
 }
 return {y:clamp(y,-5,12),water,road,stone,blocked,flowers,shade,erase}
 }
 height(p:Point){return this.at(p.x,p.z).y}
 base(a:Item){
 let high=this.height(a),low=high
 const nx=Math.ceil(a.w/.6),nz=Math.ceil(a.d/.6)
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
 const p=globalPoint(a,a.w*(i/nx-.5),a.d*(j/nz-.5))
 if(!inside(a,p,.01))continue
 const y=this.height(p);high=Math.max(high,y);low=Math.min(low,y)
 }
 return {y:high+a.lift,depth:high-low+a.lift+.28}
 }
 visible(a:Item){
 if(brush(a)||building(a))return true
 const f=this.at(a.x,a.z)
 const pad=(a.kind==='Tree'||a.kind==='Blossom'?.25:.14)*a.w
 return f.water<=f.y&&f.road<.1&&!this.near(a.x,a.z,pad).some(b=>building(b)&&inside(b,a,pad))
 }
}
