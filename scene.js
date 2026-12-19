import * as T from './three.module.min.js';

const host = document.querySelector('#world');
const canvas = document.createElement('canvas');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const context = canvas.getContext('webgl2',{alpha:true,antialias:true});
if(context && !host.parentElement.hidden) init();

function init(){
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  scene.fog=new T.Fog(0x90cdca,33,48);
  const camera=new T.OrthographicCamera(-9,9,5,-5,.1,80);
  const sun=new T.DirectionalLight(0xffeee8,1.98);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.1,far:45});
  sun.shadow.mapSize.setScalar(innerWidth<700?1024:2048);
  sun.shadow.radius=5;
  sun.shadow.normalBias=.012;
  sun.shadow.bias=-.00025;
  scene.add(sun,new T.HemisphereLight(0xfff9f3,0xffdfd9,1.82));
  const stone = new T.MeshStandardMaterial({color:0xfff3e9});
  const peach = new T.MeshStandardMaterial({color:0xffb695});
  const cube=new T.BoxGeometry();
  function mesh(geometry,material,x,y,z){
    const obj=new T.Mesh(geometry,material);
    obj.position.set(x,y,z);
    obj.castShadow=obj.receiveShadow=true;
    scene.add(obj);
    return obj;
  }
  function slab(x,y,z,w,h,d,material=stone){
    const obj=mesh(cube,material,x,y-h/2,z);
    obj.scale.set(w,h,d);
    return obj;
  }
  // y denotes the walking surface. Stair flights meet on square landings.
  function steps(x,y,z,dx,dz,count){
    for(let i=0;i<count;i++){
      const t=(i+.5)*.24;
      slab(x+dx*t,y-i*.115,z+dz*t,dx ? .242 : 1.2,.65,dz ? .242 : 1.2);
    }
  }
  slab(0,0,0,5.2,.69,1.2);
  slab(2,0,-2.35,1.2,.69,3.5);
  slab(2,0,-4.7,1.2,10,1.2);
  steps(-2,0,.6,0,1,10);
  slab(-2,-1.15,3.6,1.2,10,1.2);
  slab(.6,-1.15,3.6,4,.65,1.2);
  steps(2.6,-1.15,3.6,1,0,9);
  slab(5.36,-2.185,3.6,1.2,10,1.2);
  steps(5.36,-1.035,.6,0,1,10);
  slab(5.36,-1.035,0,1.2,.65,1.2);
  slab(6.96,-1.035,0,2,.65,1.2);
  slab(8.56,-1.035,0,1.2,10,1.2);
  steps(-2.6,0,0,-1,0,8);
  slab(-5.12,-.92,0,1.2,10,1.2);
  slab(-5.12,-.92,2,1.2,.65,2.8);
  slab(-5.12,-.92,4,1.2,10,1.2);
  steps(-5.12,-.92,4.6,0,1,11);
  slab(3.2,-2.9,-2.1,7,.6,1.1);
  slab(6.15,-2.9,-2.1,1.1,9,1.1);

  function arch(x,y,z,r,angle,material){
    const w=r+.68;
    const profile=new T.Shape();
    profile.moveTo(-w,-12);
    profile.lineTo(-r,-12);
    profile.lineTo(-r,0);
    profile.absarc(0,0,r,Math.PI,0,true);
    profile.lineTo(r,-12);
    profile.lineTo(w,-12);
    profile.lineTo(w,r+.75);
    profile.lineTo(-w,r+.75);
    const geo=new T.ExtrudeGeometry(profile,{depth:1,bevelSize:.018,bevelThickness:.018,bevelSegments:2,curveSegments:36});
    geo.translate(0,0,-.5);
    mesh(geo,material,x,y,z).rotation.y=angle;
  }
  arch(-7.1,.25,1.75,1.85,Math.PI/2,peach);
  arch(1,.55,-8.3,1.7,0,stone);
  arch(9.2,-2.1,1.7,1.6,Math.PI/2,peach);
  arch(-9,-7,-5,1.3,0,stone);
  arch(-1,-6,-8,1.45,Math.PI/2,peach);
  const ball=mesh(new T.SphereGeometry(.44,56,36),
    new T.MeshStandardMaterial({color:0xff6047,roughness:.26}),0,.44,0);
  const dust=new T.BufferGeometry();
  const points=[];
  for(let i=0;i<130;i++)points.push(Math.random()*16-8,Math.random()*11-6,Math.random()*16-8);
  dust.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const motes=new T.Points(dust,new T.PointsMaterial({size:1.8,color:0xfff0c8,transparent:true,opacity:.65}));
  scene.add(motes);
  let px=0,py=0,x=0,y=0,time=0,last=0,frame;
  const target=new T.Vector3(0,-1.12,0);
  function resize(){
    const ratio=innerWidth/innerHeight;
    const height=ratio<1?Math.min(23,10.8/ratio):Math.max(9.8,15/ratio);
    camera.top=height/2;
    camera.bottom=-height/2;
    camera.right=height*ratio/2;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2600000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
    resume();
  }
  function draw(now){
    if(document.hidden || host.parentElement.hidden || context.isContextLost())return;
    const dt=Math.min(.08,(now-last)/1000);
    last=now;
    if(!motion.matches)time+=dt;
    const ease=1-Math.exp(-dt*4);
    x+=ease*(px-x);
    y+=ease*(py-y);
    const angle=Math.PI/4+(motion.matches?0:x*.049);
    camera.position.set(28*Math.sin(angle),12+(motion.matches?0:y*1.2),28*Math.cos(angle));
    camera.lookAt(target);
    sun.position.set(7+Math.sin(time*.34),12,-3);
    ball.position.x=1.12*Math.sin(time*Math.PI/4);
    ball.rotation.z=-ball.position.x/.44;
    motes.position.y=.45*Math.sin(time*.45);
    motes.position.x=.5*Math.sin(time*.3);
    renderer.render(scene,camera);
    if(!canvas.isConnected){
      host.append(canvas);
      host.classList.add('live');
    }
    if(!motion.matches)frame=requestAnimationFrame(draw);
  }
  function resume(){
    cancelAnimationFrame(frame);
    last=performance.now();
    frame=requestAnimationFrame(draw);
  }
  addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'){px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1}
  });
  canvas.addEventListener('webglcontextlost',()=>{canvas.remove();host.classList.remove('live')});
  addEventListener('resize',resize);
  motion.addEventListener('change',resume);
  document.addEventListener('visibilitychange',resume);
  resize();
}
