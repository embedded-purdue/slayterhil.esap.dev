// Dependency-free viewer for the included, baked-coordinate GLB model.
const portraits=[];
const canvas=document.querySelector('#drone-model');
if(canvas) init().catch(error=>{console.error('Drone preview:',error);document.querySelector('.model-status').textContent='3D preview unavailable';});
async function init(){
 const surface=document.createElement('canvas'), ink=canvas.getContext('2d');
 const gl=surface.getContext('webgl',{alpha:true,antialias:true});if(!gl)throw Error('WebGL unavailable');
 const raw=await (await fetch('models/portrait-drone.glb')).arrayBuffer(),dv=new DataView(raw),jsonLength=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,jsonLength))),binOffset=28+jsonLength;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec3 position,normal;attribute vec2 uv;uniform vec3 eye,right,up,forward;uniform float aspect;varying vec3 n;varying vec2 texcoord;void main(){vec3 p=position-eye;float z=dot(p,forward);gl_Position=vec4(dot(p,right)*2.5/aspect,dot(p,up)*2.5,(30.1/29.9)*z-(6./29.9),z);n=normal;texcoord=uv;}`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec4 color;uniform sampler2D image;uniform bool textured;varying vec3 n;varying vec2 texcoord;void main(){vec3 normal=normalize(n);float light=.42+.58*max(dot(normal,normalize(vec3(-.5,1.,1.))),0.);vec4 c=textured?texture2D(image,texcoord):color;gl_FragColor=vec4(c.rgb*(textured?.92:light),1.);}`));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const uniforms=Object.fromEntries(['eye','right','up','forward','aspect','color','textured','image'].map(k=>[k,gl.getUniformLocation(program,k)]));const attrs=Object.fromEntries(['position','normal','uv'].map(k=>[k,gl.getAttribLocation(program,k)]));
 const textures=await Promise.all(g.images.map(async (im,index)=>{const v=g.bufferViews[im.bufferView],b=new Blob([raw.slice(binOffset+v.byteOffset,binOffset+v.byteOffset+v.byteLength)],{type:im.mimeType});const url=URL.createObjectURL(b);try{const img=new Image();img.src=url;await img.decode();portraits[index]=img;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}finally{URL.revokeObjectURL(url);}}));
 const parts=g.meshes.flatMap(m=>m.primitives.map(p=>{const attributes={};for(const [name,index]of Object.entries(p.attributes)){const a=g.accessors[index],v=g.bufferViews[a.bufferView],size=a.type==='VEC2'?2:3,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(raw,binOffset+v.byteOffset+(a.byteOffset||0),a.count*size),gl.STATIC_DRAW);attributes[name]={buffer:b,size};}return {attributes,count:g.accessors[p.attributes.POSITION].count,material:g.materials[p.material].pbrMetallicRoughness};}));
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);let yaw=.5,pitch=.34,distance=7.8,drag=null,auto=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,last=0;
 drawTerrain();
 const status=document.querySelector('.model-status'),spin=document.querySelector('#model-spin');status.textContent='DRAG TO ROTATE / SCROLL TO ZOOM';canvas.style.opacity=1;document.querySelector('.hero-art img').style.display='none';
 const sync=()=>{spin.textContent=auto?'Pause rotation':'Rotate model';spin.setAttribute('aria-pressed',String(auto));};sync();spin.onclick=()=>{auto=!auto;sync();};document.querySelector('#model-reset').onclick=()=>{yaw=.5;pitch=.34;distance=7.8;};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];auto=false;sync();};canvas.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.008;pitch=Math.max(-.65,Math.min(1.2,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(4.5,Math.min(12,distance+e.deltaY*.006));},{passive:false});
 canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key))return;e.preventDefault();auto=false;sync();if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;if(e.key==='ArrowUp')pitch=Math.min(1.2,pitch+.1);if(e.key==='ArrowDown')pitch=Math.max(-.65,pitch-.1);if(e.key==='+'||e.key==='=')distance=Math.max(4.5,distance-.4);if(e.key==='-')distance=Math.min(12,distance+.4);});
 new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(canvas);
 function frame(t){requestAnimationFrame(frame);if(t-last<40)return;const dt=last?Math.min((t-last)/1000,.05):0;last=t;if(!visible||document.hidden)return;if(auto)yaw+=dt*.17;const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(!w||!h)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const cols=Math.round(r.width/4.6),rows=Math.round(r.height/8);
 if(surface.width!==cols||surface.height!==rows){surface.width=cols;surface.height=rows;}
 gl.viewport(0,0,cols,rows);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const cp=Math.cos(pitch),sp=Math.sin(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw);gl.uniform3fv(uniforms.eye,[distance*sy*cp,.2+distance*sp,distance*cy*cp]);gl.uniform3fv(uniforms.right,[cy,0,-sy]);gl.uniform3fv(uniforms.up,[-sy*sp,cp,-cy*sp]);gl.uniform3fv(uniforms.forward,[-sy*cp,-sp,-cy*cp]);gl.uniform1f(uniforms.aspect,w/h);
 for(const p of parts){for(const [semantic,key]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){const a=p.attributes[semantic],loc=attrs[key];if(a){gl.bindBuffer(gl.ARRAY_BUFFER,a.buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,a.size,gl.FLOAT,false,0,0);}else{gl.disableVertexAttribArray(loc);gl.vertexAttrib2f(loc,0,0);}}const tex=p.material.baseColorTexture;gl.uniform1i(uniforms.textured,!!tex);gl.uniform4fv(uniforms.color,p.material.baseColorFactor||[1,1,1,1]);if(tex){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[g.textures[tex.index].source]);gl.uniform1i(uniforms.image,0);}gl.drawArrays(gl.TRIANGLES,0,p.count);}
 const pixels=new Uint8Array(cols*rows*4);
 gl.readPixels(0,0,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 ink.clearRect(0,0,w,h);
 ink.font='bold '+(w/cols*1.95)+'px Menlo,monospace';
 ink.fillStyle='#092422';
 const ramp='@%WM#8X+=:.';
 for(let y=0;y<rows;y++){
   let line='';
   for(let x=0;x<cols;x++){
     const i=((rows-1-y)*cols+x)*4;
     line+=pixels[i+3]<40?' ':ramp[Math.floor((pixels[i]+pixels[i+1]+pixels[i+2])/72)];
   }
   ink.fillText(line,0,(y+.9)*h/rows,w);
 }
 }
 requestAnimationFrame(frame);
}

// Draw distant ridgelines once per layout change.
const terrain=document.querySelector('#terrain');
function drawTerrain(){
 const {width:w,height:h}=terrain.getBoundingClientRect();
 const scale=Math.min(devicePixelRatio,2);
 terrain.width=w*scale;
 terrain.height=h*scale;
 const ctx=terrain.getContext('2d');
 ctx.scale(scale,scale);
 ctx.font='10px Menlo,monospace';
 const colors=['#b4beb0','#829e93','#527e75','#28544f','#102f2d'];
 for(let layer=0;layer<5;layer++){
   ctx.fillStyle=colors[layer];
   for(let x=0;x<w;x+=6){
     const u=x/w, a=u*11+layer*7;
     const ridge=.74+layer*.052+.046*Math.sin(a)+.019*Math.sin(a*3.2)+.009*Math.cos(a*9)+.004*Math.sin(a*21)-.105*u**4;
     const top=Math.round(ridge*h/9)*9;
     ctx.fillRect(x,top+8,6,h-top);
     for(let y=top;y<h;y+=9){
       const value=Math.sin(x*43.4+y*24.6);
       ctx.fillStyle=y===top?colors[layer]:'#eee9d8';
       ctx.globalAlpha=y===top?1:.06+.22*(1-layer/5)*(1+value);
       ctx.fillText(' .:;+*#%@'[Math.floor((value+1)*4.49)],x,y+8);
     }
     ctx.globalAlpha=1;
     ctx.fillStyle=colors[layer];
   }
 }
 // Reuse the two original JPEGs embedded in the model. A feathered
 // mask preserves the ridgeline and the character texture underneath.
 const size=Math.min(196,h*.235,w*.27);
 const positions=w<=900?[[.15,.82],[.85,.82]]:[[.31,.855],[.91,.81]];
 portraits.forEach((photo,index)=>{
   const tile=document.createElement('canvas');
   tile.width=tile.height=Math.ceil(size*scale);
   const brush=tile.getContext('2d');
   brush.scale(scale,scale);
   brush.drawImage(photo,0,0,size,size);
   brush.globalCompositeOperation='destination-in';
   const mask=brush.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
   mask.addColorStop(0,'black');
   mask.addColorStop(.55,'rgba(0,0,0,.92)');
   mask.addColorStop(1,'transparent');
   brush.fillStyle=mask;
   brush.fillRect(0,0,size,size);
   const [x,y]=positions[index];
   ctx.save();
   ctx.globalCompositeOperation='luminosity';
   ctx.globalAlpha=.46;
   ctx.drawImage(tile,w*x-size/2,h*y-size/2,size,size);
   ctx.restore();
 });
}
new ResizeObserver(drawTerrain).observe(terrain);
