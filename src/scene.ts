import * as T from 'three'
import {Field} from './field'
import {terrain,vegetation,fence} from './garden'
import {architecture} from './architecture'
import {boundary,brush,building,clamp,radius,type Item,type World} from './world'
import {Lighting,time} from './light'
import {V,dispose} from './mesh'
type Entry={key:string,obj:T.Object3D}
export class Stage{
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(29,1,.08,170)
 light=new Lighting(this.scene)
 render:T.WebGLRenderer
 objects=new Map<string,Entry>()
 field!:Field
 view:World['camera']
 aim=new V()
 last=performance.now()
 quality=1
 anim=(dt:number)=>{void dt}
 constructor(public canvas:HTMLCanvasElement,public world:World){
 this.render=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 this.render.shadowMap.enabled=true
 this.render.shadowMap.type=T.PCFSoftShadowMap
 this.view={...world.camera}
 this.sync()
 this.resize()
 addEventListener('resize',()=>this.resize())
 this.frame()
 }
 resize(){
 this.render.setPixelRatio(Math.min(devicePixelRatio,this.quality))
 this.render.setSize(innerWidth,innerHeight,false)
 this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix()
 }
 sync(){
 const f=this.field=new Field(this.world.items),seen=new Set<string>()
 const put=(id:string,key:string,build:()=>T.Object3D)=>{
 seen.add(id);const old=this.objects.get(id)
 if(old?.key===key)return
 if(old)dispose(old.obj)
 const obj=build();obj.userData.id=id;this.objects.set(id,{obj,key});this.scene.add(obj)
 }
 for(let x=-50;x<50;x+=10)for(let z=-50;z<50;z+=10){
 const key=f.near(x+5,z+5,5.2).map(a=>f.keys.get(a)).join()
 put('tile:'+x+','+z,key,()=>terrain(f,x,z))
 }
 for(const a of f.items){
 if(brush(a)&&!boundary(a)||!f.visible(a))continue
 const key=f.keys.get(a)+f.near(a.x,a.z,radius(a)).filter(v=>brush(v)||building(v)).map(v=>f.keys.get(v)).join()
 put(a.id,key,()=>building(a)?architecture(a,f):boundary(a)?fence(a,f):vegetation(a,f))
 }
 for(const [id,{obj}] of this.objects)if(!seen.has(id)){dispose(obj);this.objects.delete(id)}
 }
 object(a:Item){return this.objects.get(a.id)?.obj}
 frame=()=>{
 requestAnimationFrame(this.frame)
 const now=performance.now()
 if(document.hidden)return
 const dt=clamp((now-this.last)*.001,0,.08);this.last=now
 time.value+=dt;this.anim(dt)
 const c=this.view
 for(const k of Object.keys(c) as (keyof typeof c)[])c[k]+=(this.world.camera[k]-c[k])*(1-Math.exp(-dt*12))
 const d=c.distance*Math.max(1,1.2/this.camera.aspect)
 this.aim.set(c.x,this.field.height(c)+2.76,c.z)
 this.camera.position.set(Math.sin(c.yaw)*Math.cos(c.tilt),Math.sin(c.tilt),Math.cos(c.yaw)*Math.cos(c.tilt)).multiplyScalar(d).add(this.aim)
 this.camera.lookAt(this.aim)
 for(const {obj} of this.objects.values()){if(!obj.userData.tree)continue;const v=obj.position;const dx=v.x-c.x,dz=v.z-c.z;const u=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw);obj.visible=u<d*.35||Math.abs(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))>d*.49}
 this.light.update(this.world.hour,dt,this.aim)
 this.render.render(this.scene,this.camera)
 }
}
