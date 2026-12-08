(() => {
  const {projects,phrases,palette,name}=window.NORTHLINE;
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content)n.textContent=content;return n};
  const image=([src,alt],cls)=>{const img=el('img',cls);img.src=src;img.alt=alt;img.loading='lazy';img.decoding='async';return img};
  const h1=$('h1'), words=name.split(' ');
  h1.replaceChildren(document.createTextNode(words.shift()),document.createElement('br'),document.createTextNode(words.join(' ')),el('span','','.'));
  const dialog=$('#case');
  let opener;
  const interiors=new Map();
  function interiorView(project) {
    const variants=project.finishes;
    const figure=el('figure'),frame=el('div','variant-frame'),choices=el('div','variant-options');
    const caption=el('figcaption','variant-caption');
    caption.setAttribute('aria-live','polite');
    let revision=0,selected=0,active=0,nearby=false,prepared=null;
    function makeFrame(index,loading){
      const item=variants[index],img=el('img','case-hero');
      img.alt=item.name+' — вид от входа';img.loading=loading;img.decoding='async';img.src=item.src;
      return img;
    }
    function prepare(){
      if(!nearby||variants.length<2)return;
      const index=(active+1)%variants.length;
      if(prepared?.index===index)return;
      const img=makeFrame(index,'eager');prepared={index,img};
      img.decode().catch(()=>{});
    }
    function addSamples(parent,finish){
      for(const color of finish.samples){
        const chip=el('i','material-chip');
        chip.style.background=color;
        chip.setAttribute('aria-hidden','true');
        parent.append(chip);
      }
    }
    function describe(index){
      const item=variants[index];
      const title=el('strong','',(index+1)+' / '+variants.length+' · '+item.name);
      const details=el('span','finish-details');
      addSamples(details,item);details.append(document.createTextNode(' '+item.caption));
      if(caption.contains(choices)){
        caption.firstElementChild.replaceWith(title);
        caption.lastElementChild.replaceWith(details);
      }else caption.append(title,choices,details);
    }
    frame.append(makeFrame(0,'lazy'));describe(0);
    figure.append(frame,caption);
    if(variants.length===1)return figure;
    const cycle=el('button','','Следующий стиль →');cycle.type='button';
    choices.append(cycle);
    const observer=new IntersectionObserver(([entry])=>{
      nearby=entry.isIntersecting;if(nearby)prepare();
    },{rootMargin:'240px'});
    observer.observe(figure);
    async function advance(step){
      const version=++revision;
      selected=(selected+step+variants.length)%variants.length;
      const index=selected;
      if(index===active)return;
      const next=prepared?.index===index?prepared.img:makeFrame(index,'eager');
      try{await next.decode()}catch{if(version===revision)selected=active;return}
      if(version!==revision||!figure.isConnected)return;
      frame.replaceChildren(frame.lastElementChild,next);
      active=index;describe(index);prepare();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        await next.animate([{opacity:0},{opacity:1}],350).finished;
      if(frame.lastElementChild===next)frame.replaceChildren(next);
    }
    cycle.onclick=()=>advance(1);
    cycle.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();advance(e.key==='ArrowLeft'?-1:1);
    };
    return figure;
  }
  function showCase(project,button) {
    opener=button;
    const body=$('#case-body');
    const title=el('h2','',project.name);title.id='case-name';
    const interior=interiors.get(project);
    const hero=interior?.view || image(project.images[0],'case-hero');
    if(interior){
      hero.querySelector('img').loading='eager';
      dialog.addEventListener('close',()=>interior.preview.append(hero),{once:true});
    }else hero.loading='eager';
    body.replaceChildren(el('p','eyebrow',project.category+' · Демо-проект'),title,hero);
    for(const [label,key] of [['Задача','task'],['Роль студии','role'],['Решение','solution'],['Результат','result']]){
      const group=el('section','case-text');
      group.append(el('h3','',label),el('p','',project[key]));body.append(group);
    }
    const gallery=el('div','case-gallery');
    project.images.slice(1).forEach(item=>{const fig=el('figure');fig.append(image(item),el('figcaption','',item[1]));gallery.append(fig)});
    const link=el('a','contact-btn',project.linkLabel);link.href=project.url;link.target='_blank';link.rel='noopener';
    body.append(gallery,link);dialog.showModal();dialog.scrollTop=0;$('.case-close').focus({preventScroll:true});
  }
  $('.case-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
  dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
  projects.forEach((p,i)=>{
    const card=el('button','project-button'+(i===0?' feature':''));card.type='button';card.id='work-'+p.slug;card.setAttribute('aria-haspopup','dialog');card.setAttribute('aria-label','Открыть кейс «'+p.name+'»');
    card.onclick=()=>showCase(p,card);
    const container=$(i===0?'#featured':'#other-projects');
    if(p.finishes){
      const preview=el('article','interior-preview');
      const view=interiorView(p),head=el('header','interior-heading');
      const heading=el('div'),action=el('span','interior-action','Открыть кейс →');
      heading.append(el('small','',p.category),el('h3','',p.name));
      card.append(heading,action);head.append(card);
      view.querySelector('.variant-options button').id='boutique-styles';
      preview.append(head,view);interiors.set(p,{preview,view});
      container.append(preview);
    }else{
      const art=el('span','project-figure');
      const cover=p.slug==='maison-moka'?['assets/moka-menu-preview.jpg','Кофейная карта Maison Moka: эспрессо в фарфоре и раздел «Классика»']:p.images[0];
      art.append(image(cover));
      const meta=el('span','project-meta'),label=el('span');label.append(el('strong','',p.name),el('small','',p.caption));meta.append(label,el('span','project-type',p.category));
      if(p.slug==='forma-privee'){
        art.classList.add('lookbook-spread');
        art.append(image(p.images[1],'lookbook-sketch'));
      }else if(p.slug==='maison-moka'){
        art.classList.add('coffee-menu-preview');
      }
      meta.append(el('span','case-link','Открыть кейс →'));
      card.append(art,meta);container.append(card);
    }
  });
  const phraseWrap=$('#phrases'),caption=phraseWrap.firstElementChild;
  const track=$('.journey'),stage=$('.stage'),intro=$('.intro'),end=$('#final'),dock=$('.dock'),toggle=$('.menu-toggle'),menu=$('.mobile-links');
  function closeMenu(){menu.hidden=true;toggle.setAttribute('aria-expanded','false')}
  toggle.onclick=()=>{menu.hidden=!menu.hidden;toggle.setAttribute('aria-expanded',String(!menu.hidden))};
  document.addEventListener('click',e=>{if(!dock.contains(e.target)||e.target.closest('.dock a'))closeMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();toggle.focus()}});
  let paused=false,calm=false,runtime=null;
  const media=matchMedia('(prefers-reduced-motion: reduce)'), motion=$('.motion');
  const drawScene=window.createNorthlineScene($('#opening-art'),$('#closing-art'));
  const waves=$$('[data-wave]').map(node=>({node,c:node.firstElementChild,reverse:node.classList.contains('reverse'),last:-9}));
  const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  const clamp=x=>Math.max(0,Math.min(1,x));
  const colorMix=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')';
  const rgb=key=>[1,3,5].map(i=>parseInt(palette[key].slice(i,i+2),16));
  const waveColors=['#babfb8',palette.ink,...Array.from({length:16},(_,i)=>colorMix(rgb('champagne'),rgb('jade'),i/15))];
  function paintWave(w,force){
    const box=w.node.getBoundingClientRect();if(box.bottom<0||box.top>innerHeight)return;
    const ratio=Math.min(1.5,devicePixelRatio||1);const width=box.width,height=box.height;
    const t=calm?.5:clamp((innerHeight-box.top)/(innerHeight+height));
    if(!force&&Math.abs(t-w.last)<.001)return;w.last=t;
    const cw=Math.round(width*ratio),ch=Math.round(height*ratio);
    if(w.c.width!==cw||w.c.height!==ch){w.c.width=cw;w.c.height=ch}
    const ctx=w.c.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.fillStyle=palette.ivory;ctx.fillRect(0,0,width,height);
    const step=width<600?8:11;
    const paths=waveColors.map(()=>new Path2D());
    for(let x=0;x<width+step;x+=step){
      const edge=height*(.45+.15*Math.sin(x/width*8+t*4)+.065*Math.cos(x/width*16-t*4)+(t-.5)*.24);
      for(let y=-step;y<height+step;y+=step){
        const dist=((w.reverse?height-y:y)-edge)/height;
        const size=.6+step*.73*smooth(-.21,.19,dist);
        const crest=Math.sin(x*.021+y*.091)*.5+.5;
        const bin=dist<-.17?0:dist<.055&&crest>.36?2+Math.round(crest*15):1;
        paths[bin].moveTo(x+size,y);paths[bin].arc(x,y,size,0,Math.PI*2);
      }
    }
    paths.forEach((path,i)=>{ctx.fillStyle=waveColors[i];ctx.fill(path)});
  }
  const headerLinks=$$('.head-links a,.dock-links a,.mobile-links a'),bars=$$('.scene-bars a');
  const index=$('.scene-index b'),scrollLink=$('.scroll-hint');
  // Marker locations use the same pinned distance as the camera.
  const markers={concept:.24,portal:.375};
  for(const [id,t] of Object.entries(markers)){
    $('#'+id).style.top='calc('+t*100+'% - '+t*100+'svh)';
  }
  const cueWindows=[[.137,.178,.296,.345],[.505,.536,.591,.626],[.646,.680,.744,.785]];
  const chapterAt=p=>p>=.865?3:p>=markers.portal-.002?2:p>=.135?1:0;
  function stillAt(p){
    if(p>=.965)return 1;
    if(p>=.865)return .915;
    if(p>=.635)return .71;
    if(p>=.493)return .56;
    if(p>=markers.portal-.002)return markers.portal;
    return chapterAt(p)===1?markers.concept:0;
  }
  let lastStage=-1,lastSection='',firstVisible=true,endVisible=false;
  let progress=0,targetProgress=0,lastTextProgress=-1,lastPose=-1;
  let redraw=true,lastView=null,pausedChapter=0,pausedPose=0;
  let activeCue=-1;
  function paintText(position){
    if(position===lastTextProgress)return;
    lastTextProgress=position;
    const remaining=1-smooth(.012,.128,position);
    intro.hidden=remaining===0;
    intro.style.opacity=remaining;
    intro.style.translate=calm||paused?'none':(-position*90)+'px 0';
    intro.inert=remaining<.08;

    const cue=cueWindows.findIndex(([start,,,end])=>position>start&&position<end);
    if(cue!==activeCue){
      caption.textContent=cue<0?'':phrases[cue];
      phraseWrap.hidden=cue<0;
      activeCue=cue;
    }
    if(cue>=0){
      const [start,inFull,leave,end]=cueWindows[cue];
      const opacity=calm||paused?1:smooth(start,inFull,position)*(1-smooth(leave,end,position));
      caption.style.opacity=opacity;
      caption.style.transform=calm||paused?'none':'translateY('+((1-opacity)*7)+'px)';
    }
    const chapter=chapterAt(position);
    if(chapter!==lastStage){
      index.textContent='0'+(chapter+1);
      bars.forEach((a,i)=>{if(chapter===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
      lastStage=chapter;
    }
    scrollLink.href=chapter<1?'#concept':chapter===1?'#portal':'#portfolio';
    stage.classList.toggle('light-exit',position>.88);
    stage.style.setProperty('--reading-shade',String(remaining));
    stage.style.setProperty('--paper-blend',String(smooth(.955,.995,position)));
  }
  function layout(force=false){
    const trackRect=track.getBoundingClientRect(),endRect=end.getBoundingClientRect();
    const workRect=$('#portfolio').getBoundingClientRect(),contactRect=$('#contacts').getBoundingClientRect();
    const wasVisible=firstVisible;
    const stageRect=stage.getBoundingClientRect();
    firstVisible=stageRect.bottom>0&&stageRect.top<innerHeight;
    endVisible=endRect.top<innerHeight&&endRect.bottom>0;
    targetProgress=clamp(-trackRect.top/Math.max(1,trackRect.height-stage.offsetHeight));
    // Land direct links on their destination. Smooth the short steps of a drag or wheel.
    if(force||calm||paused||!wasVisible||!firstVisible||Math.abs(targetProgress-progress)>.24){
      if(progress!==targetProgress)redraw=true;
      progress=targetProgress;
    }
    const dockVisible=workRect.top<innerHeight*.76;dock.classList.toggle('show',dockVisible);dock.inert=!dockVisible;
    dock.classList.toggle('expanded',endRect.top<innerHeight*.7);if(!dockVisible||innerWidth>680)closeMenu();
    const section=contactRect.top<innerHeight*.65?'#contacts':dockVisible?'#portfolio':'#concept';
    if(section!==lastSection){headerLinks.forEach(a=>{if(a.hash===section)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});lastSection=section}
    waves.forEach(w=>paintWave(w,force));
    if(force){redraw=true;lastTextProgress=-1}
    // Text follows the scroll position even while the camera is easing back.
    paintText(targetProgress);
    if(firstVisible||endVisible)queue();
  }
  let frame=0,layoutFrame=0,elapsed=0,previous=null;
  let gesture=null,pressedNode=null,releaseTimer=0,tap=null,seamTime=0;
  function clearPress(){
    clearTimeout(releaseTimer);pressedNode?.classList.remove('pressed');pressedNode=null;
  }
  function cancelGesture(){gesture=null;clearPress()}
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'&&e.pointerType!=='pen')return;
    cancelGesture();
    if(!e.isPrimary)return;
    const control=e.target.closest('a,button');
    const scene=e.target.closest('.stage,.end-scene');
    if(!control&&!scene)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,control,scene,start:performance.now()};
    if(control){pressedNode=control;control.classList.add('pressed')}
  },{passive:true});
  document.addEventListener('pointermove',e=>{
    if(gesture?.id===e.pointerId&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>9)cancelGesture();
  },{passive:true});
  document.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const {scene,control,start,x,y}=gesture;gesture=null;
    if(Math.hypot(e.clientX-x,e.clientY-y)>9){clearPress();return}
    if(control){
      releaseTimer=setTimeout(clearPress,Math.max(45,180-(performance.now()-start)));
      return;
    }
    const bounds=scene.getBoundingClientRect();
    const u=(e.clientX-bounds.left)/bounds.width,v=(e.clientY-bounds.top)/bounds.height;
    if(calm||paused){
      const dot=el('span','tap-pixels');dot.setAttribute('aria-hidden','true');
      dot.style.left=u*100+'%';dot.style.top=v*100+'%';scene.append(dot);
      setTimeout(()=>dot.remove(),220);
    }else{
      tap={x:u,y:v,scene,time:performance.now(),age:0};queue();
    }
  },{passive:true});
  for(const name of ['pointercancel','lostpointercapture']){
    document.addEventListener(name,e=>{if(gesture?.id===e.pointerId)cancelGesture()},{passive:true,capture:true});
  }
  window.addEventListener('blur',cancelGesture);
  window.addEventListener('pagehide',cancelGesture);
  const pointers=[];let lastPoint=0;
  function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render)}
  function render(now){
    frame=0;
    if(document.hidden||(!firstVisible&&!endVisible)){previous=null;return}
    const dt=previous===null?1/60:Math.min(.25,Math.max(0,(now-previous)/1000));
    previous=now;
    const wasMoving=progress!==targetProgress;
    if(wasMoving){
      progress+=(targetProgress-progress)*(1-Math.exp(-dt/.073));
      if(Math.abs(targetProgress-progress)<.00014)progress=targetProgress;
    }
    const playIntro=firstVisible&&!calm&&!paused&&elapsed<drawScene.introDuration;
    if(playIntro)elapsed=Math.min(drawScene.introDuration,Math.max(elapsed+dt,drawScene.introDuration*smooth(.018,.14,progress)));
    const hadTrail=pointers.length>0;
    for(const p of pointers)p.age=(now-p.time)/1000;
    while(pointers.length&&pointers[0].age>1.1)pointers.shift();
    const isClosing=endVisible&&!firstVisible;
    const cycling=!calm&&!paused&&(isClosing||progress<.215);
    if(cycling)seamTime+=dt;
    const hadTap=Boolean(tap);
    if(tap){
      tap.age=Math.max(0,(now-tap.time)/1000);
      if(tap.age>=1.05||tap.scene!==(isClosing?end:stage))tap=null;
    }
    const chapter=chapterAt(progress);
    if(paused && chapter!==pausedChapter){pausedChapter=chapter;pausedPose=stillAt(progress)}
    const pose=isClosing?0:calm?stillAt(progress):paused?pausedPose:progress;
    if(cycling||hadTap||redraw||lastView!==isClosing||lastPose!==pose||(!isClosing&&(playIntro||hadTrail))){
      drawScene({progress:pose,seconds:elapsed,seamTime,tap,fixed:calm||isClosing||(paused&&pose>.10),pointers},isClosing);
      lastView=isClosing;lastPose=pose;redraw=false;
    }
    if(cycling||tap||(!calm&&!paused&&firstVisible&&(elapsed<drawScene.introDuration||pointers.length||progress!==targetProgress)))queue();
    else previous=null;
  }
  function scheduleLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;layout()})}
  stage.addEventListener('pointermove',e=>{
    if(calm||paused||e.pointerType==='touch'||performance.now()-lastPoint<32)return;
    const r=stage.getBoundingClientRect();lastPoint=performance.now();
    pointers.push({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,time:lastPoint,age:0});
    if(pointers.length>6)pointers.shift();queue();
  },{passive:true});
  function setMode(){
    calm=media.matches||!drawScene.available;
    tap=null;
    runtime?.destroy();runtime=null;
    document.documentElement.classList.toggle('still-scenes',calm);
    motion.hidden=calm;
    window.removeEventListener('scroll',scheduleLayout);
    if(!calm&&window.ScrollCraft)runtime=window.ScrollCraft.mount(document);
    window.addEventListener('scroll',scheduleLayout,{passive:true});
    layout(true);
  }
  motion.onclick=()=>{
    paused=!paused;
    pausedChapter=chapterAt(progress);pausedPose=lastPose<0?progress:lastPose;
    pointers.length=0;tap=null;redraw=true;previous=null;lastTextProgress=-1;
    motion.classList.toggle('off',paused);
    motion.setAttribute('aria-pressed',String(paused));
    motion.setAttribute('aria-label',paused?'Включить анимацию':'Приостановить анимацию');
    motion.title=motion.getAttribute('aria-label');
    layout();
  };
  motion.setAttribute('aria-pressed','false');
  media.addEventListener('change',setMode);
  window.addEventListener('sceneavailability',setMode);
  let stageWidth=stage.offsetWidth,stageHeight=stage.offsetHeight;
  window.addEventListener('resize',()=>{
    const changed=stage.offsetWidth!==stageWidth||stage.offsetHeight!==stageHeight;
    stageWidth=stage.offsetWidth;stageHeight=stage.offsetHeight;
    if(changed)runtime?.layout();layout(changed);
  });
  window.addEventListener('pageshow',()=>{runtime?.layout();layout(true)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelGesture();tap=null;cancelAnimationFrame(frame);cancelAnimationFrame(layoutFrame);frame=layoutFrame=0;previous=null}else layout(true)});
  setMode();
})();

// Older project pages link to the original homepage sections.
(() => {
  const aliases = { '#projects': '#portfolio', '#contact': '#contacts', '#top': '#start' };
  const privacy = document.getElementById('privacy');
  function followLegacyLink() {
    const target = aliases[location.hash];
    if (target) {
      history.replaceState(history.state, '', target);
      document.querySelector(target).scrollIntoView();
    }
    if (location.hash === '#privacy') {
      if (!privacy.open) privacy.showModal();
    } else if (privacy.open) {
      privacy.close();
    }
  }
  privacy.addEventListener('close', () => {
    if (location.hash === '#privacy') history.replaceState(history.state, '', location.pathname + location.search);
  });
  window.addEventListener('hashchange', followLegacyLink);
  followLegacyLink();
})();
