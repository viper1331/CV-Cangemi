/* Architecture vivante — tracés de circuits et paquets de données.
   Pas de dépendance, pas de requête réseau, pas de donnée réelle. */
(() => {
  "use strict";
  const canvas = document.getElementById("circuit-canvas");
  const button = document.getElementById("motion-toggle");
  if (!canvas || !button) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  const body = document.body;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const label = button.querySelector(".motion-label");
  let paused = false, raf = 0, previous = 0, elapsed = 0, w = 0, h = 0, dpr = 1, traces = [];
  let pointer = { x: -1000, y: -1000 };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const palette = ["104,221,235", "146,170,255", "96,207,177"];
  function makeTrace(points, color, index, lineAlpha = .24) {
    const segments = [];
    let length = 0;
    for (let i=1;i<points.length;i++) {
      const [x0,y0]=points[i-1], [x1,y1]=points[i];
      const size=Math.hypot(x1-x0,y1-y0);
      if(size<1)continue;
      segments.push({x0,y0,x1,y1,start:length,size});
      length+=size;
    }
    return {points,segments,length,color,index,lineAlpha,speed:44+(index%5)*11,phase:index*.137};
  }
  function resize() {
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    dpr=Math.min(window.devicePixelRatio||1,1.75);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const narrow=w<650;
    const edge=clamp(w*.22,90,310);
    const top=clamp(h*.10,58,100);
    const bottom=h+20;
    traces=[];
    // Deux réseaux latéraux de pistes à angles droits et à 45°.
    // Les parcours sont calculés dans la géométrie du viewport.
    for(let side=0;side<2;side++){
      const n=narrow?5:8;
      const flip=x=>side?w-x:x;
      const mirror=pts=>pts.map(([x,y])=>[flip(x),y]);
      for(let i=0;i<n;i++){
        const y=top+(h-top)*(.07+i*.105);
        const run=edge*(.29+(i%4)*.17);
        const bend=clamp(edge*.17,18,42);
        const rise=(i%2===0?-1:1)*(18+(i%3)*16);
        const endX=edge*(.67+(i%3)*.16);
        const endY=y+rise+(i%2===0?-bend:bend);
        const pts=[[-24,y],[run,y],[run+bend,y+rise],[run+bend,y+rise+(i%2===0?-bend:bend)],[endX,endY]];
        traces.push(makeTrace(mirror(pts),palette[(i+side)%3],side*8+i,.26));
      }
      const trunk=edge*.48;
      const bend=clamp(edge*.16,15,34);
      traces.push(makeTrace(mirror([[-20,bottom-45],[trunk,bottom-45],[trunk+bend,bottom-45-bend],[trunk+bend,h*.53],[trunk+bend*2,h*.53-bend],[edge*1.03,h*.53-bend]]),palette[side],16+side,.23));
      traces.push(makeTrace(mirror([[edge*.12,-20],[edge*.12,top*.7],[edge*.12+bend,top*.7+bend],[edge*.83,top*.7+bend],[edge*.83+bend,top*.7+bend*2]]),palette[2],18+side,.22));
    }
    // Un bus de données discret traverse la partie haute et basse.
    if(!narrow){
      traces.push(makeTrace([[w*.16,h*.16],[w*.32,h*.16],[w*.36,h*.105],[w*.64,h*.105],[w*.68,h*.16],[w*.84,h*.16]],palette[0],20,.16));
      traces.push(makeTrace([[w*.04,h*.89],[w*.22,h*.89],[w*.27,h*.95],[w*.49,h*.95],[w*.53,h*.89],[w*.78,h*.89],[w*.82,h*.83],[w*.96,h*.83]],palette[1],21,.17));
    }
    draw(elapsed);
  }
  function pointAt(trace, distance) {
    const d=clamp(distance,0,trace.length);
    const s=trace.segments.find(seg=>d<=seg.start+seg.size)||trace.segments[trace.segments.length-1];
    if(!s)return trace.points[0];
    const f=clamp((d-s.start)/s.size,0,1);
    return [s.x0+(s.x1-s.x0)*f,s.y0+(s.y1-s.y0)*f];
  }
  function draw(time) {
    if(!w||!h)return;
    ctx.clearRect(0,0,w,h);
    // Lumière locale suivant doucement le pointeur, seulement sur écran de bureau.
    if(pointer.x>=0&&w>=650&&!paused&&!media.matches){
      const glow=ctx.createRadialGradient(pointer.x,pointer.y,0,pointer.x,pointer.y,170);
      glow.addColorStop(0,"rgba(92,214,231,.045)");glow.addColorStop(1,"rgba(92,214,231,0)");
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    }
    ctx.lineJoin="round";ctx.lineCap="round";
    for(const t of traces){
      ctx.beginPath();
      t.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.strokeStyle="rgba("+t.color+","+t.lineAlpha+")";ctx.lineWidth=1.15;ctx.stroke();
      const last=t.points[t.points.length-1];
      ctx.fillStyle="rgba("+t.color+",.14)";
      ctx.fillRect(last[0]-5,last[1]-5,10,10);
      ctx.strokeStyle="rgba("+t.color+",.36)";
      ctx.strokeRect(last[0]-3,last[1]-3,6,6);
      if(!t.length)continue;
      // Un paquet lumineux se déplace le long des pistes, sans clignotement.
      const period=t.length+125;
      const pos=(time*t.speed+t.phase*period)%period-62;
      if(pos<0||pos>t.length)continue;
      const [x,y]=pointAt(t,pos);
      const tail=Math.max(0,pos-34);
      ctx.beginPath();
      for(let a=tail;a<pos;a+=4){const q=pointAt(t,a);a===tail?ctx.moveTo(...q):ctx.lineTo(...q)}
      ctx.lineTo(x,y);
      ctx.lineWidth=2.1;ctx.strokeStyle="rgba("+t.color+",.46)";ctx.stroke();
      const halo=ctx.createRadialGradient(x,y,0,x,y,10);
      halo.addColorStop(0,"rgba("+t.color+",.8)");halo.addColorStop(1,"rgba("+t.color+",0)");
      ctx.fillStyle=halo;ctx.fillRect(x-10,y-10,20,20);
      ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fillStyle="#d7faff";ctx.fill();
    }
  }
  function frame(now) {
    raf=0;
    if(media.matches){sync();return;}
    if(paused||document.hidden)return;
    if(!previous)previous=now;
    const delta=now-previous;
    if(delta>=32){elapsed+=Math.min(delta,80)/1000;previous=now;draw(elapsed)}
    raf=requestAnimationFrame(frame);
  }
  function sync(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;previous=0;
    const running=!paused&&!media.matches&&!document.hidden;
    body.classList.toggle("motion-running",running);
    const stopped=paused||media.matches;
    button.setAttribute("aria-pressed",String(stopped));
    button.setAttribute("aria-label",media.matches?"Animations désactivées par votre préférence système":stopped?"Reprendre l’animation":"Mettre l’animation en pause");
    button.disabled=media.matches;
    button.title=media.matches?"Animations désactivées par votre préférence système":"";
    label.textContent=media.matches?"Mouvement réduit":stopped?"Reprendre":"Pause";
    draw(elapsed);
    if(running)raf=requestAnimationFrame(frame);
  }
  button.addEventListener("click",()=>{if(media.matches)return;paused=!paused;sync()});
  const preferenceChanged=()=>sync();
  if(media.addEventListener)media.addEventListener("change",preferenceChanged);
  else media.addListener(preferenceChanged);
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("focus",sync);
  window.addEventListener("resize",resize,{passive:true});
  window.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&!paused&&!media.matches)pointer={x:e.clientX,y:e.clientY}},{passive:true});
  document.addEventListener("pointerleave",()=>{pointer={x:-1000,y:-1000}},{passive:true});
  button.hidden=false;
  resize();sync();
})();
