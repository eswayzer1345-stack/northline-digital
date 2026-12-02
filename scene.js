/* A perspective camera intersects the room and the extruded vector contours.
   The same intersection routine supplies the floor reflection. */
(() => {
  const { logo, palette } = window.NORTHLINE;
  const number = n => Number(n).toFixed(5);
  const local = ([x,y]) => [(x-50)/32,(50-y)/32];
  const vec = xy => 'vec2(' + xy.map(number).join(',') + ')';
  const rgb = color => [1,3,5].map(i => parseInt(color.slice(i,i+2),16)/255);
  const col = key => 'vec3(' + rgb(palette[key]).map(number).join(',') + ')';
  const halfGap = Math.min(...logo.contours.flat().map(p => Math.abs(local(p)[0])));
  const segments = logo.contours.map((poly,index) => {
    const edges = poly.map((point,i) => [local(point),local(poly[(i+1)%poly.length])]);
    const coordinates = poly.map(local);
    const lower = [0,1].map(axis => Math.min(...coordinates.map(p => p[axis])));
    const upper = [0,1].map(axis => Math.max(...coordinates.map(p => p[axis])));
    return `
    void part${index}(vec3 ro, vec3 rd, vec3 invRay, vec3 offset, inout Hit h) {
      ro -= offset;
      vec3 a=(vec3(${vec(lower)},-depth)-ro)*invRay;
      vec3 b=(vec3(${vec(upper)}, depth)-ro)*invRay;
      vec3 entry=min(a,b),exitAt=max(a,b);
      float nearT=max(0.,max(entry.x,max(entry.y,entry.z)));
      if(min(exitAt.x,min(exitAt.y,exitAt.z))<nearT || nearT>h.t)return;
      float planeZ = rd.z < 0. ? depth : -depth;
      float t = (planeZ-ro.z)/rd.z;
      vec2 xy = ro.xy + t*rd.xy;
      float edge = 100.; bool inside = false;
      ${edges.map(([a,b]) => 'edgeTest(xy,'+vec(a)+','+vec(b)+',edge,inside);').join('\n')}
      if (inside && t>.001 && t<h.t) { h = Hit(t,vec3(0.,0.,sign(planeZ)),xy,edge,0.,abs(xy.x)-kerf); }
      ${edges.map(([a,b]) => 'sideTest(ro,rd,'+vec(a)+','+vec(b)+',h);').join('\n')}
    }`;
  }).join('\n');
  const fragment = `
    precision highp float;
    uniform vec2 res, center;
    uniform float travel, assembled, tipY, split, modelScale;
    uniform vec3 touch[6];
    const vec3 champagne=${col('champagne')}, jade=${col('jade')}, ivoryColor=${col('ivory')}, ink=${col('ink')};
    const float depth=.235, kerf=${number(halfGap)};
    struct Hit {float t; vec3 n; vec2 uv; float edge; float side; float cutDistance;};
    float hash(vec2 p){return fract(sin(dot(mod(p,647.),vec2(12.9898,78.233)))*43758.5453);}
    mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
    void edgeTest(vec2 p,vec2 a,vec2 b,inout float dist,inout bool inside){
      vec2 d=b-a; dist=min(dist,length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)));
      if((a.y>p.y)!=(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y+.0000001)+a.x)inside=!inside;
    }
    void sideTest(vec3 ro,vec3 rd,vec2 a,vec2 b,inout Hit h) {
      vec2 d=b-a; vec2 n=normalize(vec2(-d.y,d.x));float den=dot(rd.xy,n);
      if(abs(den)<.00001)return;
      float t=dot(a-ro.xy,n)/den;if(t<.001 || t>=h.t)return;
      vec3 p=ro+t*rd;float u=dot(p.xy-a,d)/length(d);
      if(abs(p.z)<=depth && u>=0. && u<=length(d)){
        h=Hit(t,vec3(n*sign(-den),0.),vec2(u,p.z),min(depth-abs(p.z),min(u,length(d)-u)),1.,abs(p.x)-kerf);
      }
    }
    ${segments}
    // Pitch comes after yaw in world space. A vertical gap stays vertical.
    mat3 invModel(){return rotY(.175)*rotX(.135);}
    Hit traceLogo(vec3 ro, vec3 rd){
      mat3 inv=invModel();ro=inv*ro;rd=inv*rd;
      vec3 invRay=mix(vec3(-1.),vec3(1.),step(vec3(0.),rd))/max(abs(rd),vec3(.000001));
      Hit h=Hit(999.,vec3(0.),vec2(0.),0.,0.,0.);
      vec3 d=vec3((1.-assembled)*.32+split,0.,-(1.-assembled)*1.1);
      part0(ro,rd,invRay,-d,h);part1(ro,rd,invRay,d,h);return h;
    }
    float led(vec2 grid,float radius,float aa){
      return 1.-smoothstep(max(0.,radius-aa),radius+aa,length(fract(grid)-.5));
    }
    vec3 surface(Hit h,float worldY){
      vec2 grid=h.uv*29.;
      float cell=hash(floor(grid));float aa=clamp(95./res.y,.038,.19);
      float lamp=led(grid,.235,aa), core=led(grid,.125,aa);
      float rim=exp(-h.edge*100.),lip=exp(-h.edge*260.);
      vec3 n=h.n;float light=.55+.45*max(0.,dot(n,normalize(vec3(-.6,.85,.7))));
      float sideLight=.51+.42*max(0.,dot(n,normalize(vec3(-.8,1.,.3))));
      float face=.68+.28*sin(h.uv.x*1.2+h.uv.y*.7)+.21*cos(h.uv.y*2.);
      float intensity=mix(light*face,sideLight*.82,h.side);
      float reveal=smoothstep((1.-assembled)*.76,(1.-assembled)*.76+.18,cell+.18);
      vec3 metal=champagne*(.11+.10*light)*(.62+cell*.28)*mix(1.,.72,h.side);
      vec3 diode=mix(champagne,ivoryColor,cell*.45);
      float innerLip=exp(-max(0.,h.cutDistance)*34.);
      float exposed=smoothstep(-.075,.075,worldY-tipY);
      float hot=exp(-abs(worldY-tipY)*5.);
      vec3 cutLight=innerLip*exposed*(champagne*(.46+.47*h.side)+ivoryColor*hot*.89);
      return (.8*metal+champagne*.09*exp(-abs(h.uv.y*.76+h.uv.x-.25)*2.)+diode*(lamp*(.91+cell*.69)+core*.47)*intensity
              +champagne*(rim*.43+lip*.75)*intensity+cutLight)*reveal;
    }
    float cursorGlow(vec2 uv, float onFloor){
      float glow=0.;
      for(int i=0;i<6;i++){
        vec2 d=uv-touch[i].xy;d.x*=res.x/res.y;
        d.y*=mix(1.,1.75,onFloor);
        float age=clamp(1.-touch[i].z/.52,0.,1.);
        float delayed=exp(-pow((length(d)-age*.16)*29.,2.));
        glow+=(exp(-dot(d,d)*540.)+.65*delayed)*touch[i].z;
      }return min(glow,1.8);
    }
    vec3 room(vec2 uv){
      vec2 q=(uv-center)*vec2(res.x/res.y,1.)*2.;
      float zoom=smoothstep(.015,.245,travel);
      float camZ=mix(4.65,.17,zoom);
      vec3 ro=vec3(0.,0.,camZ);
      vec3 rd=normalize(vec3(q,-1.72*modelScale));
      float back=(-2.45-ro.z)/rd.z;
      float ground=rd.y<-.001 ? -1.46/rd.y : 999.;
      float isFloor=step(ground,back);
      vec3 p=ro+rd*min(ground,back);
      vec2 plane=mix(p.xy,p.xz,isFloor);
      vec2 grid=plane*mix(13.,14.,isFloor);
      float nearest=length(fract(grid)-.5), cell=hash(floor(grid));
      float shade=exp(-p.x*p.x*.10)*exp(-abs(p.y)*.18);
      float glow=cursorGlow(uv,isFloor);
      float dots=1.-smoothstep(.085,.225,nearest);
      float landed=1.-smoothstep(-1.46,-1.23,tipY);
      float broad=exp(-dot(q*vec2(.85,1.),q)*1.5);
      vec3 color=ink*.51+mix(jade,champagne,.32)*(.014+.077*broad);
      float panel=pow(max(0.,1.-abs(sin(plane.x*1.12))),30.);
      color+=champagne*panel*.016*shade;
      color+=(mix(jade,champagne,shade*.48)*(.11+shade*.36)*(.52+.65*cell)+glow*champagne)*dots;
      if(isFloor>.5){
        float pool=exp(-p.x*p.x*1.25-(p.z-.2)*(p.z-.2)*.75);
        color=ink*.40+champagne*(.012+pool*.11)+champagne*dots*(.10+pool*.39+glow*.8)*(.35+cell*.7);
        float horizon=exp(-abs(p.z+2.45)*14.);
        color+=champagne*horizon*.055*shade;
        if(abs(p.x)<2.4 && p.z<3.){
          vec3 reflected=vec3(rd.x,-rd.y,rd.z);
          Hit r=traceLogo(p+.002*reflected,reflected);
          if(r.t<40.)color+=surface(r,(p+reflected*r.t).y)*(.105+.12*exp(-abs(p.z)))*(.57+.43*hash(floor(uv*res*.7)));
        }
        color+=champagne*exp(-abs(p.x)*12.)*exp(-abs(p.z)*.76)*(.33+cell*.12)*landed;
      }
      float solidT=min(back,ground);
      Hit h=traceLogo(ro,rd);
      if(h.t<solidT){solidT=h.t;color=surface(h,(ro+rd*h.t).y);}
      // Closest approach to the vertical light in the slit, limited by the first
      // solid the camera ray encounters. The metal can occlude the light.
      float tAxis=-dot(ro.xz,rd.xz)/max(.00001,dot(rd.xz,rd.xz));
      vec3 axisPoint=ro+rd*tAxis;
      float radius=length(axisPoint.xz);
      float pixelWidth=2.*camZ/(1.72*modelScale*res.y);
      float width=max(.0048,pixelWidth*.72);
      float visible=step(0.,tAxis)*smoothstep(-.008,.012,solidT-tAxis);
      float segment=smoothstep(-.018,.018,axisPoint.y-tipY)*visible;
      float core=exp(-radius*radius/(width*width));
      float bloom=exp(-radius*53.)*.64+exp(-radius*11.)*.12;
      color+=segment*(champagne*bloom+ivoryColor*core*1.35);
      float nose=length(vec2(radius,axisPoint.y-tipY));
      color+=mix(champagne,ivoryColor,.42)*exp(-nose*39.)*visible;
      if(isFloor>.5)color+=champagne*exp(-length(p.xz*vec2(1.,.73))*16.)*landed*.95;
      float grain=hash(floor(uv*res));
      color*=1.-.33*min(1.,dot(uv-.5,uv-.5)*2.);
      return color+(grain-.5)*.021;
    }
    float roundedSquare(vec2 p,float r){vec2 d=abs(p)-(1.-r);return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
    vec3 tunnel(vec2 uv){
      vec2 q=(uv-.5)*vec2(res.x/res.y,1.)*2.;
      float z=travel*15.;float d=max(abs(q.x),abs(q.y));
      float side=step(abs(q.y),abs(q.x));
      vec2 coord=vec2(mix(q.x,q.y,side)/max(.02,d),1.7/max(.028,d)+z);
      float farFade=smoothstep(.015,.36,d);
      float dots=led(coord*vec2(23.,13.),.18,.075)*farFade;
      float seam=exp(-abs(abs(q.x)-abs(q.y))*66.);
      float rib=pow(1.-abs(fract(coord.y*.53)-.5)*2.,17.);
      vec3 base=ink*.39+jade*(.025+seam*.14+rib*.096)*farFade+dots*mix(jade,champagne,.27)*(.26+.18*rib);
      base+=champagne*exp(-d*6.)*.07;
      float onset=smoothstep(.64,.8,travel);
      float size=.12/max(.040,1.-smoothstep(.75,.942,travel));
      float front=roundedSquare(q/size,.095)*size;
      float rear=roundedSquare(q/(size*.79),.095)*size*.79;
      float frame=step(front,0.)*step(0.,rear);
      base+=onset*(champagne*(exp(-abs(front)*160.)+exp(-abs(front)*17.)*.35+frame*.26)+jade*exp(-abs(rear)*133.)*.6);
      base+=onset*champagne*exp(-abs(abs(q.x)-size)*20.)*smoothstep(.0,.8,-q.y)*.14;
      float chamber=smoothstep(.90,.947,travel);
      if(chamber>0.){
        float wallDepth=min(3.,1./max(.001,d));vec2 hit=q*wallDepth;
        float back=step(d,.3333);
        float floorPlane=(1.-back)*(1.-side)*step(q.y,0.);
        float pulse=smoothstep(.921,1.,travel);
        float planeDelay=(1.-back)*.18+floorPlane*.19;
        float spread=1.-smoothstep(pulse*3.4,pulse*3.4+.4,length(hit));
        float illumination=spread*smoothstep(planeDelay,.74+planeDelay,pulse);
        vec2 faceUV=mix(vec2(mix(hit.x,hit.y,side),wallDepth),hit,back);
        vec3 chamberColor=ink*.6+jade*led(faceUV*26.,.17,.075)*.22;
        chamberColor+=champagne*exp(-length(q)*mix(220.,4.,pulse))*1.6;
        chamberColor=mix(chamberColor,ivoryColor,illumination);
        base=mix(base,chamberColor,chamber);
      }
      float burst=smoothstep(.965,1.,travel);
      float walls=mix(.32,mix(.66,.88,side),farFade);
      base=mix(base,ivoryColor,smoothstep(.0,1.,burst*(1.9-walls)+burst*burst*.8));
      base+=champagne*exp(-length(q)*mix(80.,1.,burst))*.8*smoothstep(.9,.97,travel)*(1.-burst);
      return base;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/res;
      float mixScene=smoothstep(.16,.27,travel);
      vec3 c;
      if(mixScene<=0.)c=room(uv);else if(mixScene>=1.)c=tunnel(uv);else c=mix(room(uv),tunnel(uv),mixScene);
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
    }`;
  const vertex='attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}';
  function program(gl, vs=vertex, fs=fragment) {
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);return p;
  }
  function assemblyPoints(gl){
    const points=[];
    for(const poly of logo.contours){
      const shape=poly.map(local);
      for(let x=-42;x<42;x++)for(let y=-34;y<34;y++){
        const a=(x+.5)/29,b=(y+.5)/29;let inside=false;
        shape.forEach((v,i)=>{const w=shape[(i+1)%shape.length];if((v[1]>b)!==(w[1]>b)&&a<(w[0]-v[0])*(b-v[1])/(w[1]-v[1])+v[0])inside=!inside});
        if(inside)points.push(a,b);
      }
    }
    const p=program(gl,`
      attribute vec2 point; uniform vec2 middle,screen;uniform float assembly,magnify;varying float bright;
      void main(){
        float group=fract(sin(dot(floor(point*3.),vec2(36.8,77.4)))*2934.2);
        float t=smoothstep(group*.42, .61+group*.39,assembly);
        float cy=cos(.175),sy=sin(.175),cx=cos(.135),sx=sin(.135);
        vec3 n=vec3(point,.24);
        n=vec3(n.x*cy-n.z*sy,n.y,n.x*sy+n.z*cy);
        n=vec3(n.x,n.y*cx+n.z*sx,-n.y*sx+n.z*cx);
        vec3 origin=vec3(n.xy*(1.15+.15*group)+vec2(group-.5,.45-group)*.9,-2.43);
        vec3 v=mix(origin,n,t);
        vec2 xy=(middle-.5)*2.+v.xy*1.72*magnify/(4.65-v.z)*vec2(screen.y/screen.x,1.);
        gl_Position=vec4(xy,0.,1.);gl_PointSize=clamp(screen.y*.005*magnify/(1.3-.45*t),1.,5.);
        bright=(1.-smoothstep(.77,1.,t))*(.22+.78*sin(t*2.7));
      }`,`precision mediump float;varying float bright;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(${col('champagne')}*1.14,(1.-smoothstep(.15,.5,r))*bright);}`);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(p,'point');
    const uniforms=Object.fromEntries(['middle','screen','assembly','magnify'].map(k=>[k,gl.getUniformLocation(p,k)]));
    return (x,y,w,h,t,scale)=>{
      gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
      gl.uniform2f(uniforms.middle,x,y);gl.uniform2f(uniforms.screen,w,h);gl.uniform1f(uniforms.assembly,t);gl.uniform1f(uniforms.magnify,scale);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.drawArrays(gl.POINTS,0,points.length/2);gl.disable(gl.BLEND);
    };
  }
  function poster(root,closing){
    const box=document.createElement('div');box.className='fallback';root.append(box);
    box.innerHTML='<div class="poster-wall"></div><div class="poster-floor"></div><div class="poster-mark">'+window.NorthlineIdentity.assets.dots+'</div><div class="poster-ray"></div><div class="poster-portal"></div>';
    if(closing)box.classList.add('closing');
  }
  // Use captured frames only while they match the current editable identity.
  function staticFrame(root,closing){
    const signature=JSON.stringify([logo.contours,Object.values(palette)]);
    let hash=0;for(let i=0;i<signature.length;i++)hash=(Math.imul(hash,31)+signature.charCodeAt(i))|0;
    if((hash>>>0)!==2598690705||root.querySelector('picture'))return;
    const picture=document.createElement('picture'),source=document.createElement('source'),img=document.createElement('img');
    source.media='(max-width:680px)';source.srcset='assets/scene-'+(closing?'end-phone':'phone')+'.jpg';
    img.alt='';img.src='assets/scene-'+(closing?'end':'desktop')+'.jpg';
    picture.append(source,img);root.querySelector('.fallback').append(picture);
  }
  function createScene(openingRoot,closingRoot){
    poster(openingRoot,false);poster(closingRoot,true);
    let root=openingRoot;
    const canvas=document.createElement('canvas');root.append(canvas);
    let gl,p,loc,triangle,pos,particles,previousW=0,previousH=0,live=false;
    const init=()=>{
      try{
        gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
        if(!gl)return;
        p=program(gl);triangle=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,triangle);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        pos=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
        loc=Object.fromEntries(['res','center','travel','assembled','tipY','split','modelScale','touch[0]'].map(k=>[k,gl.getUniformLocation(p,k)]));
        particles=assemblyPoints(gl);live=true;
      }catch(err){console.warn('Northline 3D',err.message)}
    };
    init();
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();live=false;root.classList.remove('live');staticFrame(root,root===closingRoot);window.dispatchEvent(new Event('sceneavailability'))});
    canvas.addEventListener('webglcontextrestored',()=>{init();previousW=0;window.dispatchEvent(new Event('sceneavailability'));window.dispatchEvent(new Event('resize'))});
    const trail=new Float32Array(18);
    const ease=(start,end,value)=>{
      const t=Math.max(0,Math.min(1,(value-start)/(end-start)));return t*t*(3-2*t);
    };
    function draw(state,closing=false){
      const destination=closing?closingRoot:openingRoot;
      if(destination!==root){
        root.classList.remove('live');root=destination;root.append(canvas);
      }
      const {progress,seconds,fixed,pointers}=state;
      const phone=root.clientWidth<=680, height=root.clientHeight;
      const cX=closing?.5:phone?.56:.717;
      const cY=closing?.635:phone?.72:.52;
      const scale=closing?.74:phone?Math.min(.70,root.clientWidth/height*1.27):Math.min(1.22,root.clientWidth/height*.74);
      const zoom=ease(0,.23,progress);
      const x=cX+(.5-cX)*zoom,y=cY+(.5-cY)*zoom;
      if(!live){
        root.style.setProperty('--poster-x',(x*100)+'%');root.style.setProperty('--poster-y',((1-y)*100)+'%');
        staticFrame(root,closing);return;
      }
      const ratio=Math.min(devicePixelRatio||1,1.35,Math.sqrt(1500000/(root.clientWidth*height)));
      const w=Math.round(root.clientWidth*ratio),h=Math.round(height*ratio);
      if(w!==previousW||h!==previousH){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);previousW=w;previousH=h}
      gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,triangle);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
      gl.uniform2f(loc.res,w,h);gl.uniform2f(loc.center,x,y);
      gl.uniform1f(loc.travel,progress);gl.uniform1f(loc.modelScale,scale);
      const settled=fixed||closing;
      const assembly=settled?1:.30+.70*ease(0,1.30,seconds);
      const descent=settled?1:ease(1.32,3.38,seconds);
      const tipY=5.2-6.66*descent;
      const split=.119*(1.-ease(-.40,.56,tipY))+.26*ease(.026,.2,progress);
      gl.uniform1f(loc.assembled,assembly);gl.uniform1f(loc.tipY,tipY);gl.uniform1f(loc.split,split);
      trail.fill(0);if(!fixed)pointers.forEach((v,i)=>{trail[i*3]=v.x;trail[i*3+1]=1-v.y;trail[i*3+2]=Math.max(0,1-v.age/1.1)*.52});
      gl.uniform3fv(loc['touch[0]'],trail);gl.drawArrays(gl.TRIANGLES,0,3);
      if(!fixed&&!closing&&assembly<1&&progress<.02)particles(x,y,w,h,assembly,scale);
      root.classList.add('live');
    }
    draw.introDuration=3.38;
    Object.defineProperty(draw,'available',{get:()=>live});return draw;
  }
  window.createNorthlineScene=createScene;
})();
