// Scoped lifecycle for the apartment renderer. Each mount owns its events and GPU resources.
import * as T from 'three';
import { build, flooring, home, limits, dayMinute, hhmm } from './scene.mjs';

export function mountLiveScene(options) {
  const {canvas, slider, play, day, clock, period, reset, closer, farther, orientation, modelUrl, furnitureUrl, signal:external, onPhase, onReady, onError}=options;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=canvas.clientWidth<760 || navigator.deviceMemory<=4 || navigator.hardwareConcurrency<=4;
  const pointers=new Map(),homePitch=50,rad=Math.PI/180,clamp=T.MathUtils.clamp;
  let live=false,stopped=false,raf=0,angle=home,pitch=homePitch,zoom=1,aspect=1,last,frame=0,state;
  let playing=null;
  let auto=false,inView=true,dirty=true,tween=null,renderer,gl,world,observer,size;
  const abort=new AbortController(),{signal}=abort;
  const on=(el,event,handler,settings)=>el.addEventListener(event,handler,{signal,...settings});
  function releasePointers(){
    for(const id of pointers.keys()) if(canvas.hasPointerCapture?.(id))try{canvas.releasePointerCapture(id)}catch{}
    pointers.clear();
  }

  function dispose() {
    if(stopped)return;
    stopped=true;live=false;abort.abort();cancelAnimationFrame(raf);raf=0;
    observer?.disconnect();size?.disconnect();
    external?.removeEventListener('abort',dispose);
    releasePointers();playing=null;tween=null;last=undefined;
    if(world){
      const geometries=new Set(),materials=new Set(),textures=new Set();
      world.scene.traverse(object=>{
        if(object.geometry)geometries.add(object.geometry);
        if(object.material)for(const m of Array.isArray(object.material)?object.material:[object.material])materials.add(m);
      });
      for(const m of materials)for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
      for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();
      world.sun.shadow.dispose();world.scene.clear();world=undefined;
    }
    if(renderer){
      renderer.dispose();
      // Listener was aborted above; releasing an abandoned canvas is not a user-visible error.
      if(!gl?.isContextLost())renderer.forceContextLoss();
      renderer=undefined;
    }
  }
  function fail(error){if(stopped)return;dispose();onError(error);}
  if(external?.aborted){dispose();return{ready:Promise.resolve(false),dispose}}
  external?.addEventListener('abort',dispose,{once:true});
  on(canvas,'webglcontextlost',event=>{event.preventDefault();fail(Error('WebGL context lost'));});

  function nextFrame(){
    return new Promise((resolve,reject)=>{
      if(signal.aborted){reject(new DOMException('Aborted','AbortError'));return;}
      let id=0;
      function cancel(){cancelAnimationFrame(id);reject(new DOMException('Aborted','AbortError'));}
      signal.addEventListener('abort',cancel,{once:true});
      id=requestAnimationFrame(()=>{signal.removeEventListener('abort',cancel);resolve();});
    });
  }
  async function asset(url,type){const response=await fetch(url,{signal,credentials:'same-origin'});if(!response.ok)throw Error('Asset '+response.status);return response[type]();}
  function resize(){
    if(stopped||!renderer)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    aspect=w/h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,compact?1.6:2,Math.sqrt((compact?540000:1800000)/(w*h))));
    renderer.setSize(w,h,false);dirty=true;request();
  }
  function request(){if(live&&!stopped&&!raf&&inView&&!document.hidden)raf=requestAnimationFrame(draw);}
  function describeView(){
    const text='Поворот '+(Math.round(angle/rad)%360+360)%360+'°, наклон '+Math.round(pitch)+'°, масштаб '+Math.round(zoom*100)+'%';
    if(orientation.textContent!==text)orientation.textContent=text;
  }
  function toggle(value){
    auto=value&&inView&&!document.hidden;last=undefined;
    play.textContent=auto?'Пауза':'Вращать';
    play.setAttribute('aria-label',auto?'Приостановить вращение':'Вращать планировку');
    play.setAttribute('aria-pressed',String(auto));if(auto)request();
  }
  function view(a,p,z){toggle(false);angle=a;pitch=clamp(p,limits.low,limits.high);zoom=clamp(z,limits.far,limits.near);describeView();dirty=true;request();}
  function resetView(){view(home,homePitch,1);}
  function applyTime(m,track=true){
    state=world.time(m);
    if(track)slider.value=String(Math.round(m));
    const text=hhmm(m);if(clock.value!==text)clock.value=text;
    const value=slider.valueAsNumber;
    slider.setAttribute('aria-valuetext',hhmm(value)+', местное время');slider.style.setProperty('--pos',value/1439*100+'%');
    const daylight=state.solar.aboveHorizon?'Солнечный свет':'Солнце за горизонтом';if(period.textContent!==daylight)period.textContent=daylight;
    dirty=true;
  }
  function setDay(next){
    playing=next;day.textContent=playing?'Пауза дня':'Проиграть день';
    day.setAttribute('aria-pressed',String(!!playing));
  }
  function pause(){
    if(!playing&&!tween)return;
    setDay(null);tween=null;applyTime(slider.valueAsNumber);request();
  }
  function seek(){
    const m=slider.valueAsNumber;setDay(null);tween=null;
    if(!inView||document.hidden||reduced.matches||Math.abs(state.minutes-m)<=1)applyTime(m);
    else{tween={from:state.minutes,to:m,start:performance.now(),duration:Math.min(165,90+.15*Math.abs(m-state.minutes))};slider.setAttribute('aria-valuetext',hhmm(m)+', местное время');}
    request();
  }
  function draw(now){
    raf=0;if(stopped||live&&(!inView||document.hidden))return;
    try{
      if(playing){const m=dayMinute(playing.from,now-playing.start);applyTime(m);if(m===1439)setDay(null);}
      else if(tween){const p=clamp((now-tween.start)/tween.duration,0,1);applyTime(p===1?tween.to:tween.from+(tween.to-tween.from)*p,false);if(p===1)tween=null;}
      if(auto&&last!==undefined){angle+=Math.min(now-last,80)*.000042;describeView();dirty=true;}
      last=now;
      if(dirty){world.orbit(angle,aspect,pitch,zoom);renderer.info.reset();renderer.render(world.scene,world.camera);frame++;dirty=false;}
      if(auto||tween||playing)request();
    }catch(error){fail(error);}
  }
  function suspend(){releasePointers();toggle(false);pause();cancelAnimationFrame(raf);raf=0;}
  function visibility(){last=undefined;if(inView&&!document.hidden){dirty=true;request();}else suspend();}

  async function boot(){
    if(stopped)return false;
    gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL 2 unavailable');
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.debug.onShaderError=(gl,program)=>{throw Error(gl.getProgramInfoLog(program)||'Shader error')};
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.06;renderer.setClearColor(0,0);renderer.info.autoReset=false;
    onPhase('assets');
    const [meta,bytes]=await Promise.all([asset(modelUrl,'json'),asset(furnitureUrl,'arrayBuffer')]);if(stopped)return false;
    if(meta.model?.revision!=='7dc4ebe09dbc9d1c206a1e795cc2a718a6371e7768097e2004f6282c871a6649'||meta.binaryHash!=='21371076dddd92ac96ed41f2ea466c4a484ec8ea23c83fba1d2f090e7b4094e3'||bytes.byteLength!==693162)throw Error('Incomplete or unmatched scene data');
    world=build(meta,bytes,compact);const {scene,camera,sun,floor}=world;floor.material.map=flooring(meta);
    onPhase('render');resize();applyTime(slider.valueAsNumber);toggle(false);setDay(null);describeView();
    await renderer.compileAsync(scene,camera);if(stopped)return false;
    draw(performance.now());if(stopped)return false;
    if(!frame||!renderer.info.render.calls||!sun.shadow.map||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('First WebGL frame unavailable');
    performance.mark('rieltor-live-first-render');await nextFrame();if(stopped)return false;
    live=true;
    on(slider,'input',seek);on(slider,'pointerdown',pause);
    on(slider,'keydown',event=>{if(/^(Arrow|Page|Home|End)/.test(event.key))pause();});
    on(day,'click',()=>{
      if(playing||!inView||document.hidden){pause();return;}
      pause();const from=slider.valueAsNumber===1439?0:slider.valueAsNumber;
      applyTime(from);setDay({from,start:performance.now()});request();
    });
    on(play,'click',()=>toggle(!auto));on(reset,'click',resetView);
    on(closer,'click',()=>view(angle,pitch,zoom+.1));on(farther,'click',()=>view(angle,pitch,zoom-.1));
    on(canvas,'keydown',event=>{
      if(event.ctrlKey||event.metaKey||event.altKey)return;
      const steps={ArrowLeft:[-15,0,0],ArrowRight:[15,0,0],ArrowUp:[0,8,0],ArrowDown:[0,-8,0],'+':[0,0,.1],'=':[0,0,.1],'-':[0,0,-.1]};
      if(event.key===' ')toggle(!auto);
      else if(event.key==='Home')resetView();
      else if(Object.hasOwn(steps,event.key)){const [a,p,z]=steps[event.key];view(angle+a*rad,pitch+p,zoom+z);}
      else return;
      event.preventDefault();
    });
    on(canvas,'wheel',event=>{event.preventDefault();const unit=event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1;view(angle,pitch,zoom*Math.exp(-event.deltaY*unit*.0015));},{passive:false});
    on(canvas,'pointerdown',e=>{if(e.button!==0||pointers.size>=2)return;toggle(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});});
    const separation=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));};
    on(canvas,'pointermove',e=>{const point=pointers.get(e.pointerId);if(!point)return;const distance=pointers.size===2?separation():0;const dx=e.clientX-point.x,dy=e.clientY-point.y;point.x=e.clientX;point.y=e.clientY;if(distance)view(angle,pitch,zoom*separation()/distance);else view(angle-dx*Math.PI*2/canvas.clientWidth,pitch-dy*90/canvas.clientHeight,zoom);});
    for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,e=>pointers.delete(e.pointerId));
    on(reduced,'change',()=>{toggle(false);pause();});
    on(document,'visibilitychange',visibility);on(window,'pagehide',suspend);on(window,'pageshow',visibility);
    observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;visibility()});size=new ResizeObserver(resize);size.observe(canvas);observer.observe(canvas);
    performance.mark('rieltor-live-ready');onReady();
    const rect=canvas.getBoundingClientRect();inView=rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth;
    // Start the gentle camera orbit once, only after the actual ready frame.
    toggle(!reduced.matches);request();return true;
  }
  const ready=Promise.resolve().then(boot).catch(error=>{if(!signal.aborted)fail(error);return false});
  return {ready,dispose};
}
