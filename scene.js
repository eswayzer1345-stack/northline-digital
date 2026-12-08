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
    uniform float travel, assembled, tipY, split, focal, cameraZ, mobile;
    uniform vec3 touch[6], tap;
    uniform int touchCount;
    uniform float seamTime;
    float contactLight;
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
      vec3 d=vec3(split,0.,0.);
      part0(ro,rd,invRay,-d,h);part1(ro,rd,invRay,d,h);return h;
    }
    float led(vec2 grid,float radius,float aa){
      return 1.-smoothstep(max(0.,radius-aa),radius+aa,length(fract(grid)-.5));
    }
    vec3 surface(Hit h,float worldY,vec3 ray){
      vec2 grid=h.uv*29.;
      float cell=hash(floor(grid));float aa=clamp(95./res.y,.038,.19);
      float lamp=led(grid,.235,aa), core=led(grid,.125,aa);
      // Average unresolved LED cells on narrow, oblique faces.
      float incidence=max(.025,abs(dot(h.n,invModel()*ray)));
      float footprint=58.*h.t/(res.y*focal*incidence);
      float blend=mobile*smoothstep(.22,.62,footprint);
      lamp=mix(lamp,.174,blend);
      core=mix(core,.049,blend);
      cell=mix(cell,.5,blend*assembled);
      float rim=exp(-h.edge*100.),lip=exp(-h.edge*260.);
      vec3 n=h.n;float light=.55+.45*max(0.,dot(n,normalize(vec3(-.6,.85,.7))));
      float sideLight=.51+.42*max(0.,dot(n,normalize(vec3(-.8,1.,.3))));
      float face=.68+.28*sin(h.uv.x*1.2+h.uv.y*.7)+.21*cos(h.uv.y*2.);
      float intensity=mix(light*face,sideLight*.82,h.side);
      float reveal=smoothstep((1.-assembled)*.76,(1.-assembled)*.76+.18,cell+.18);
      vec3 metal=champagne*(.11+.10*light)*(.62+cell*.28)*mix(1.,mix(.58,.72,mobile),h.side);
      vec3 diode=mix(champagne,ivoryColor,cell*.45);
      float innerLip=exp(-max(0.,h.cutDistance)*mix(46.,34.,mobile));
      float exposed=smoothstep(-.075,.075,worldY-tipY);
      float hot=exp(-abs(worldY-tipY)*5.);
      vec3 cutLight=innerLip*exposed*(champagne*mix(.38+.28*h.side,.46+.47*h.side,mobile)+ivoryColor*(hot*.78+h.side*lip*.27));
      return (.8*metal+champagne*.09*exp(-abs(h.uv.y*.76+h.uv.x-.25)*2.)+diode*(lamp*(.91+cell*.69)+core*.47)*intensity
              +champagne*(rim*.43+lip*.75)*intensity+cutLight)*reveal;
    }
    float cursorGlow(vec2 uv, float onFloor){
      float glow=0.;
      for(int i=0;i<6;i++){
        if(i>=touchCount)break;
        vec2 d=uv-touch[i].xy;d.x*=res.x/res.y;
        d.y*=mix(1.,1.75,onFloor);
        float age=clamp(1.-touch[i].z/.52,0.,1.);
        float delayed=exp(-pow((length(d)-age*.16)*29.,2.));
        glow+=(exp(-dot(d,d)*540.)+.65*delayed)*touch[i].z;
      }return min(glow,1.8);
    }
    const float radius=1.46, entrance=-2.45, exitZ=-17.9, spacing=2.58;
    // Once the projected cell is smaller than two pixels, blend into its mean
    // coverage. This suppresses moire without requiring shader derivatives.
    float lattice(vec2 cells,float footprint){
      float aa=clamp(footprint*.55,.035,.25);
      return mix(led(cells,.155,aa),.075,smoothstep(.22,.80,footprint));
    }
    float tapWave(vec2 uv){
      if(tap.z<0.)return 0.;
      float d=length((uv-tap.xy)*res/min(res.x,res.y));
      float t=clamp(tap.z/1.05,0.,1.);
      float ring=(d-(.012+.38*t))/(.026+.016*t);
      return (1.-smoothstep(.42,1.,t))*(exp(-d*d*520.)*(1.-t)+1.4*exp(-ring*ring));
    }
    // A terraced strip of square columns in world space. Intersect each row
    // front to back, so the tops, side faces and the silhouette all move.
    void pixelSeam(vec3 ro,vec3 rd,inout float nearest,inout vec3 color){
      const float pitch=.124;
      float farT=(entrance-ro.z)/rd.z;
      float nearT=(entrance+10.*pitch-ro.z)/rd.z;
      float wallY=rd.y*farT+radius;
      if(travel>=.215 || nearT>=nearest || wallY>1.10 || rd.y>=0.)return;
      float envelope=1.-smoothstep(.075,.215,travel);
      float tapX=(tap.x-center.x)*2.*res.x/res.y*(ro.z-entrance)/focal;
      vec3 invRay=sign(rd+vec3(.0000001))/max(abs(rd),vec3(.000001));
      for(int row=9;row>=0;row--){
        float z=entrance+(float(row)+.5)*pitch;
        float startT=(z+.5*pitch-ro.z)/rd.z;
        if(startT>=nearest)break;
        vec3 start=ro+startT*rd;
        if(start.y+radius>1.13)continue;
        float column=floor(start.x/pitch);
        for(int i=0;i<3;i++){
          float id=column+float(i)*sign(rd.x);
          float x=(id+.5)*pitch;
          float seed=hash(vec2(id,float(row)));
          float back=1.-float(row)/10.;
          float phase=1.60*x+.44*float(row)-seamTime*1.72;
          float wave=.5+.5*cos(phase+.42*sin(x*.85+seamTime*.46));
          float crest=wave*wave;
          float impulse=0.;
          if(tap.z>=0.){
            float delta=(abs(x-tapX)-tap.z*3.5)/.53;
            impulse=exp(-delta*delta)*(1.-smoothstep(.32,1.05,tap.z));
          }
          float height=envelope*(.015+back*back*(.095+.34*crest)+(.045+.12*back)*crest+.09*seed*back+.25*impulse);
          vec3 lo=vec3(x-pitch*.474,-radius,z-pitch*.474);
          vec3 hi=vec3(x+pitch*.474,-radius+height,z+pitch*.474);
          vec3 b0=(lo-ro)*invRay,b1=(hi-ro)*invRay;
          vec3 enter=min(b0,b1),leave=max(b0,b1);
          float t=max(max(enter.x,enter.y),enter.z);
          if(t<=0.||t>=nearest||t>min(min(leave.x,leave.y),leave.z))continue;
          nearest=t;
          vec3 point=(ro+t*rd-lo)/(hi-lo);
          bool top=enter.y>=max(enter.x,enter.z);
          bool side=enter.x>enter.z;
          vec2 uv=top?point.xz:side?point.zy:point.xy;
          vec2 edges=min(uv,1.-uv);
          float bevel=1.-smoothstep(.01,.095,min(edges.x,edges.y));
          vec3 alloy=mix(jade,champagne,.22+.66*crest);
          float light=(.22+.56*crest+.23*impulse)*(top?1.:side?.50:.34);
          float facet=top?.17:.06;
          float emitter=led(uv*3.,.21,.13)*(facet+.18*crest);
          float underCopy=mix(.43,1.,max(mobile,smoothstep(.22,.55,gl_FragCoord.x/res.x)));
          color=ink*.55+underCopy*alloy*(light*(.53+.25*seed)+bevel*(.03+.095*crest)+emitter);
          color+=champagne*contactLight*(.30+bevel*.38);
        }
      }
    }
    float squareEdge(vec2 p,float extent,float corner){
      vec2 d=abs(p)-(extent-corner);
      return length(max(d,0.))+min(max(d.x,d.y),0.)-corner;
    }
    float neon(float lane){
      return mix(.075,1.,smoothstep(.355+lane*.066,.445+lane*.066,travel));
    }
    vec3 corridor(vec3 ro,vec3 rd){
      if(ro.z<=exitZ)return ivoryColor;
      vec2 direction=max(abs(rd.xy),vec2(.00001));
      vec2 sideT=vec2(radius)/direction;
      float wallT=min(sideT.x,sideT.y);
      float endT=(exitZ-ro.z)/rd.z;
      float exitLight=smoothstep(.47,.95,travel);
      vec3 sky=mix(champagne*.27,ivoryColor,.14+.86*exitLight);
      if(endT<=wallT){
        vec2 face=(ro+endT*rd).xy;
        float border=squareEdge(face,radius*.80,.065);
        vec3 surround=mix(ink*1.35,champagne*.69,exitLight);
        vec3 color=mix(sky,surround,smoothstep(-.012,.025,border));
        color+=champagne*exp(-abs(border)*44.)*(.14+.15*exitLight);
        return mix(color+champagne*contactLight*.28,ivoryColor,smoothstep(.90,.984,travel)*.78);
      }
      vec3 hit=ro+rd*wallT;
      bool side=sideT.x<sideT.y;
      bool floorFace=!side&&rd.y<0.;
      float across=side?hit.y:hit.x;
      float axial=entrance-hit.z;
      float lane=clamp(floor(axial/spacing+.5),0.,6.);
      float stripe=abs(axial-lane*spacing);
      float lit=neon(lane);
      vec3 tint=mix(champagne,jade,.25+.47*mod(lane,2.));
      vec3 material=side?mix(ink,jade,hit.x<0.?.17:.09):floorFace?mix(ink,champagne,.12):mix(ink,jade,.055);
      float incidence=max(.025,side?direction.x:direction.y);
      float pixel=2.*wallT/(focal*res.y*incidence);
      vec2 grid=vec2(across,hit.z)*12.;
      float dots=lattice(grid,pixel*12.);
      float corner=exp(-abs(radius-abs(across))*16.);
      vec3 color=material*(side?.79:floorFace?.86:.64)+jade*dots*(side?.27:floorFace?.19:.14);
      color+=champagne*contactLight*(.12+1.15*dots);
      color+=jade*(corner*.13+.11*exp(-axial*.5)*(.5+.5*across/radius));
      float band=1.-smoothstep(.07,.17,stripe);
      float filament=exp(-stripe/max(.021,pixel*.64));
      color+=tint*(band*.075+lit*(filament*.53+exp(-stripe*2.7)*.15));
      float daylight=exp(-max(0.,hit.z-exitZ)*.55)*(.15+.65*exitLight);
      color=mix(color,sky,daylight*(floorFace?.94:.72));
      return mix(color,ivoryColor,smoothstep(.875,.986,travel)*.84);
    }
    vec3 outside(vec2 uv,vec3 ro,vec3 rd,float frontT,float gateWidth,bool through){
      float groundT=rd.y<-.00001?-radius/rd.y:9999.;
      bool floorFace=groundT<frontT;
      float solidT=min(frontT,groundT);
      vec3 hit=ro+rd*solidT;
      vec2 plane=floorFace?hit.xz:hit.xy;
      float incidence=floorFace?abs(rd.y):abs(rd.z);
      float dots=lattice(plane*13.,26.*solidT/(focal*res.y*max(.03,incidence)));
      float shade=exp(-hit.x*hit.x*.10-abs(hit.y)*.18);
      float glow=cursorGlow(uv,float(floorFace));
      vec3 color=ink*.53+mix(jade,champagne,.32)*(.014+.077*shade);
      color+=(mix(jade,champagne,shade*.48)*mix(.07+shade*.19,.11+shade*.36,mobile)+glow*champagne)*dots;
      float logoOpacity=1.-smoothstep(.13,.225,travel);
      float landed=1.-smoothstep(-radius,-1.23,tipY);
      if(floorFace){
        float pool=exp(-hit.x*hit.x*1.25-(hit.z-.2)*(hit.z-.2)*.75);
        color=ink*.45+champagne*(.012+pool*.10)+champagne*dots*(.095+pool*.36+glow*.8);
        if(logoOpacity>.001 && abs(hit.x)<4. && hit.z<3.){
          vec3 reflected=vec3(rd.x,-rd.y,rd.z);
          Hit r=traceLogo(hit+.002*reflected,reflected);
          if(r.t<40.)color+=surface(r,(hit+reflected*r.t).y,reflected)*logoOpacity*(.095+.11*exp(-abs(hit.z)))*mix(1.,.34,mobile);
        }
        color+=champagne*exp(-abs(hit.x)*12.-abs(hit.z)*.76)*.34*landed*logoOpacity;
        float sill=abs(hit.z-entrance);
        color+=mix(jade,champagne,.5)*exp(-sill*9.)*exp(-max(0.,abs(hit.x)-gateWidth)*8.)*(.09+.25*neon(0.));
      }else{
        vec2 edge=abs(hit.xy)-vec2(gateWidth,radius);
        float rim=length(max(edge,0.))+min(max(edge.x,edge.y),0.);
        float reveal=smoothstep(.015,.16,travel);
        color+=reveal*(jade*.11*exp(-abs(rim-.19)*18.)+champagne*exp(-abs(rim-.05)*27.)*(.20+.39*neon(0.)));
      }
      if(through && !floorFace && travel>.025){
        color=mix(color,corridor(ro,rd),smoothstep(.025,.14,travel));
      }
      color+=champagne*contactLight*(.14+1.65*dots);
      if(mobile<.5 || tap.z>=0.)pixelSeam(ro,rd,solidT,color);
      if(logoOpacity>.001){
        Hit h=traceLogo(ro,rd);
        if(h.t<solidT){solidT=h.t;color=mix(color,surface(h,(ro+rd*h.t).y,rd)+champagne*contactLight*(.22+led(h.uv*29.,.25,.12)),logoOpacity);}
        float tAxis=-dot(ro.xz,rd.xz)/max(.00001,dot(rd.xz,rd.xz));
        vec3 axisPoint=ro+rd*tAxis;
        float dist=length(axisPoint.xz);
        float width=max(.0048,1.44*ro.z/(focal*res.y));
        float visible=step(0.,tAxis)*smoothstep(-.008,.012,solidT-tAxis)*logoOpacity;
        
        float segment=smoothstep(-.018,.018,axisPoint.y-tipY)*visible;
        color+=segment*(champagne*(exp(-dist*53.)*.64+mix(exp(-dist*14.)*.085,exp(-dist*11.)*.12,mobile))+ivoryColor*exp(-dist*dist/(width*width))*1.35);
        color+=ivoryColor*.84*exp(-length(vec2(dist,axisPoint.y-tipY))*39.)*visible;
        if(floorFace)color+=champagne*exp(-length(hit.xz*vec2(1.,.73))*16.)*landed*.95*logoOpacity;
      }
      return color;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/res;
      contactLight=tapWave(uv);
      vec2 q=(uv-center)*vec2(res.x/res.y,1.)*2.;
      vec3 ro=vec3(0.,0.,cameraZ),rd=normalize(vec3(q,-focal));
      float frontT=(entrance-ro.z)/rd.z;
      vec2 gate=(ro+frontT*rd).xy;
      float gateWidth=mix(.055,radius,smoothstep(.025,.20,travel));
      bool through=abs(gate.x)<gateWidth && abs(gate.y)<radius;
      vec3 c;
      if(ro.z<=entrance)c=corridor(ro,rd);
      else c=outside(uv,ro,rd,frontT,gateWidth,through);
      c=mix(c,ivoryColor,smoothstep(.96,.995,travel));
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
  function staticFrame(root,closing,progress=0){
    const signature=JSON.stringify([logo.contours,Object.values(palette)]);
    let hash=0;for(let i=0;i<signature.length;i++)hash=(Math.imul(hash,31)+signature.charCodeAt(i))|0;
    if((hash>>>0)!==2598690705)return;
    const frame=closing?'end':progress>=.965?'paper':progress>=.865?'exit':progress>=.635?'gallery':progress>=.493?'portal':progress>=.135?'concept':'hero';
    const box=root.querySelector('.fallback');
    if(box.dataset.frame===frame)return;
    box.dataset.frame=frame;
    if(frame==='paper')return;
    let picture=box.querySelector('picture');
    if(!picture){
      picture=document.createElement('picture');
      const source=document.createElement('source'),img=document.createElement('img');
      source.media='(max-width:680px)';img.alt='';
      picture.append(source,img);box.append(picture);
    }
    const prefix='assets/scene-';
    picture.firstElementChild.srcset=prefix+(frame==='hero'?'phone':frame+'-phone')+'.jpg';
    picture.lastElementChild.src=prefix+(frame==='hero'?'desktop':frame)+'.jpg';
  }
  const cameraPath = [
    [0,4.65,0], [.085,4.65,0], [.21,2.70,-4], [.31,2.43,-2],
    [.375,2.08,-11], [.493,-2.45,-32], [.84,-13.1,-28],
    [.963,-17.9,-28], [1,-18.48,0]
  ];
  function cameraPosition(p) {
    const i=cameraPath.findIndex(knot=>knot[0]>=p);
    if(i<=0)return i===0?cameraPath[0][1]:cameraPath.at(-1)[1];
    const [a,z0,v0]=cameraPath[i-1],[b,z1,v1]=cameraPath[i];
    const span=b-a,t=(p-a)/span,blend=t*t*(3-2*t);
    return z0+(z1-z0)*blend+span*t*(1-t)*((1-t)*v0-t*v1);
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
        loc=Object.fromEntries(['res','center','travel','assembled','tipY','split','focal','cameraZ','mobile','seamTime','tap','touchCount','touch[0]'].map(k=>[k,gl.getUniformLocation(p,k)]));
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
      const {progress,seconds,fixed,pointers,seamTime=0,tap}=state;
      const phone=root.clientWidth<=680, height=root.clientHeight;
      const aspect=root.clientWidth/height;
      const cX=closing?.5:phone?.56:.717;
      const cY=closing?.65:phone?.72:.52;
      const scale=phone?Math.min(closing?.65:.70,aspect*(closing?1.10:1.27)):closing?.74:Math.min(1.22,aspect*.74);
      const aim=ease(.025,.23,progress);
      const x=cX+((phone?.50:.59)-cX)*aim+((phone?0:-.09)*ease(.31,.49,progress));
      const y=cY+((phone?.645:.53)-cY)*aim+((phone?-.145:-.03)*ease(.33,.51,progress));
      const focal=1.72*scale+(Math.min(1.68,aspect*2.35)-1.72*scale)*aim;
      if(!live){
        root.style.setProperty('--poster-x',(x*100)+'%');root.style.setProperty('--poster-y',((1-y)*100)+'%');
        staticFrame(root,closing,progress);return;
      }
      const ratio=Math.min(devicePixelRatio||1,1.35,Math.sqrt(1350000/(root.clientWidth*height)));
      const w=Math.round(root.clientWidth*ratio),h=Math.round(height*ratio);
      if(w!==previousW||h!==previousH){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);previousW=w;previousH=h}
      gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,triangle);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
      gl.uniform2f(loc.res,w,h);gl.uniform2f(loc.center,x,y);
      gl.uniform1f(loc.seamTime,seamTime);
      gl.uniform3f(loc.tap,tap?.x??0,1-(tap?.y??0),tap?.age??-1);
      gl.uniform1f(loc.travel,progress);gl.uniform1f(loc.focal,focal);
      gl.uniform1f(loc.cameraZ,cameraPosition(progress));gl.uniform1f(loc.mobile,phone?1:0);
      const settled=fixed||closing;
      const assembly=settled?1:.30+.70*ease(0,1.30,seconds);
      const beamStart=1.22;
      const descent=settled?1:ease(beamStart,beamStart+1.44,seconds);
      const ceiling=(1-cY)*2*4.65/(1.72*scale)+.035;
      const tipY=ceiling-(ceiling+1.46)*descent;
      const opening=settled?1:ease(beamStart+.07,beamStart+.83,seconds);
      const split=.119*opening+2.55*ease(.045,.215,progress);
      gl.uniform1f(loc.assembled,assembly);gl.uniform1f(loc.tipY,tipY);gl.uniform1f(loc.split,split);
      const touchCount=fixed?0:pointers.length;
      gl.uniform1i(loc.touchCount,touchCount);
      if(touchCount){
        pointers.forEach((v,i)=>{
          trail[i*3]=v.x;
          trail[i*3+1]=1-v.y;
          trail[i*3+2]=Math.max(0,1-v.age/1.1)*.52;
        });
        gl.uniform3fv(loc['touch[0]'],trail);
      }
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(!fixed&&!closing&&assembly<1&&progress<.02)particles(x,y,w,h,assembly,scale);
      root.classList.add('live');
    }
    draw.introDuration=2.66;
    Object.defineProperty(draw,'available',{get:()=>live});return draw;
  }
  window.createNorthlineScene=createScene;
})();
