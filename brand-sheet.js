(() => {
  const identity=window.NorthlineIdentity;
  const axis=document.querySelector('#axis');
  const {contours}=window.NORTHLINE.logo;
  const halves=contours.map((points,i)=>{
    const edgeX=i===0?Math.max(...points.map(p=>p[0])):Math.min(...points.map(p=>p[0]));
    const cut=points.filter(p=>p[0]===edgeX);
    const path='M'+points.map(p=>p.join(' ')).join('L')+'Z';
    return '<g class="'+(i===0?'left-half':'right-half')+'"><path d="'+path+'" fill="currentColor"/><path class="cut-edges" d="M'+cut.map(p=>p.join(' ')).join('L')+'" fill="none" stroke="var(--ivory)" stroke-width=".8"/></g>';
  }).join('');
  const ray='<g class="light-path"><rect x="48.7" y="-80" width="2.6" height="260" fill="currentColor" opacity=".6" filter="url(#glow)"/><rect x="49.8" y="-80" width=".4" height="260" fill="var(--ivory)"/></g>';
  axis.innerHTML=identity.svg('-30 -24 160 148','<defs><filter id="glow" x="-700%" width="1500%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>'+halves+ray);
  document.querySelector('#replay-cut').addEventListener('click',()=>{
    for(const animation of axis.getAnimations({subtree:true})){animation.currentTime=0;animation.play()}
  });
  const labels={original:'Векторный знак',lockup:'Знак с названием',mono:'Монохромный знак',dots:'Точечный знак'};
  for(const [key,svg] of Object.entries(identity.assets)){
    const a=document.createElement('a');a.className='download';a.download='northline-'+key+'.svg';a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    const figure=document.createElement('figure');figure.innerHTML=svg;
    const label=document.createElement('span');label.textContent=labels[key];
    const format=document.createElement('small');format.textContent='Скачать SVG';a.append(figure,label,format);document.querySelector('#downloads').append(a);
  }
  function swatches(id,colors,names){
    colors.forEach((value,i)=>{
      const sample=document.createElement('div'),chip=document.createElement('i'),label=document.createElement('span'),hex=document.createElement('code');
      chip.style.background=value;label.textContent=names[i];hex.textContent=value;sample.append(chip,label,hex);document.querySelector(id).append(sample);
    });
  }
  swatches('#primary-colors',Object.values(window.NORTHLINE.palette),['Чернила','Слоновая кость','Шампань','Нефрит']);
})();
