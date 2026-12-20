import { ankleHeight, clamp, eye, mix, rest, smooth, toeLength, type Pose } from './gait';

// The medial edges follow the actual inseam and the gap between the shoes.
// Adjacent patches share their upper edge, then separate below the crotch.
const columns = 32, rows = 128, stride = 5;
const patch = (columns + 1) * (rows + 1);

function bindVertex(index: number) {
  const i = index >= patch ? 1 : 0;
  const y = Math.floor((index % patch) / (columns + 1)) * 8;
  const seam = 340 - 6*smooth(540,598,y) - 15*smooth(630,725,y) - 22*smooth(725,910,y);
  const x = mix(seam, i ? 558 : 102, (index % (columns+1))/columns);
  const upper = 1-smooth(205,455,y);
  const head = 1-smooth(157,215,y);
  const thigh = clamp((y-rest.hipY)/(rest.kneeY-rest.hipY));
  const shin = clamp((y-rest.kneeY)/(rest.ankleY-rest.kneeY));
  const center = mix(mix(rest.hipX[i],rest.kneeX[i],thigh),rest.ankleX[i],shin);
  const edge = Math.abs(x-seam);
  const coat = smooth(i ? 83 : 88,110,edge)*(1-smooth(534,560,y));
  const leg = mix(smooth(548,600,y),smooth(495,564,y),smooth(0,48,edge))*(1-coat);
  const chest = 67 * Math.sqrt(clamp(1 - ((x-337)/165)**2));
  const radius = mix(50,25,(thigh+shin)/2);
  const depth = radius*clamp(1-((x-center)/(radius*1.15))**2);
  return { x,y,i,head,upper,chest,thigh,shin,leg,depth,coat,
    forefoot: i ? smooth(335,383,x) : smooth(261,230,x),
    toe: clamp((y-rest.ankleY)/ankleHeight), turn: smooth(838,935,y) };
}

function torso(pose: Pose) {
  const { dx,dy,sway,yaw,weight,phase } = pose;
  // The neck travels with the clavicles. Only the small compensating tilt
  // lags the shoulders. The entire head stays rigid around that moving pivot.
  const shoulder = .034*sway;
  const angle = shoulder + .017*weight*Math.sin(phase-.43) - .062*weight;
  const turn = .105*yaw;
  const lift = dy - 4*weight*Math.cos(phase*2-.41);
  const neckX = dx-4*sway-67*Math.sin(turn);
  const neckY = lift+4*shoulder;
  return { shoulder,turn,lift,neckX,neckY,cos:Math.cos(angle),sin:Math.sin(angle) };
}

type Vertex = ReturnType<typeof bindVertex>;
function skin(data: Float32Array, offset: number, v: Vertex, pose: Pose, spine: ReturnType<typeof torso>) {
  const { x,y,i,head,upper,thigh,shin,toe } = v;
  const { dx,dy,distance,yaw,sway,phase,weight } = pose;
  const { hip,knee,ankle,pitch,pass } = pose.legs[i];
  const turn = mix(-.11*yaw,spine.turn,upper);
  const roll = mix(-.05*sway,spine.shoulder,upper);
  const flutter = v.coat*smooth(421,547,y)*weight;
  const side = i*2-1;
  let px = x+dx - 4*sway*upper + (x-337)*(Math.cos(turn)-1) - v.chest*Math.sin(turn)
    + flutter*(side*4 + 3*Math.sin(phase-.64));
  let py = y+mix(dy,spine.lift,upper) + (x-337)*roll;
  let pz = (x-337)*Math.sin(turn) + v.chest*(Math.cos(turn)-1);
  let light = 1+(x-337)*turn*.0014;

  if (head > 0) {
    const nx = x-341, ny = y-178;
    px = mix(px,341+spine.neckX+nx*spine.cos-ny*spine.sin,head);
    py = mix(py,178+spine.neckY+ny*spine.cos+nx*spine.sin,head);
    pz *= 1-head;
    light = mix(light,1,head);
  }
  if (v.leg > 0) {
    // Blend across each joint. Forward knee travel foreshortens the
    // trouser leg while the ankle rolls from heel strike through toe-off.
    const bend = mix((knee.z-hip.z)/206,(ankle.z-knee.z)/233,smooth(664,744,y));
    const sine = bend*(1-v.turn);
    const lx = mix(mix(hip.x-rest.hipX[i],knee.x-rest.kneeX[i],thigh),ankle.x-rest.ankleX[i],shin);
    const ly = mix(mix(hip.y-rest.hipY,knee.y-rest.kneeY,thigh),ankle.y-rest.ankleY,shin);
    const lz = mix(mix(hip.z,knee.z,thigh),ankle.z,shin);
    // The right shoe is turned out in the photograph, with the heel
    // eight pixels higher than its tip. Keep that heel on the ground
    // while just the forefoot lifts on contact.
    const lever = pitch < 0 ? mix(i ? -49 : 0,toeLength,v.forefoot) : toeLength;
    const tilt = (lever*Math.sin(pitch)+ankleHeight*(Math.cos(pitch)-1))*toe;
    px = mix(px,x+lx-side*pass*v.turn*5-(i ? 14 : -4)*weight*toe,v.leg);
    py = mix(py,y+ly-v.depth*sine+tilt,v.leg);
    pz = mix(pz,lz+v.depth*(Math.sqrt(clamp(1-sine*sine))-1)
      + (toeLength*(Math.cos(pitch)-1)-ankleHeight*Math.sin(pitch))*toe,v.leg);
    light = mix(light,1+.00034*lz+sine*.055,v.leg);
  }
  const k = distance/(distance-pz);
  data[offset] = eye.x + (px-eye.x)*k;
  data[offset+1] = eye.y + (py-eye.y)*k;
  data[offset+2] = x/682;
  data[offset+3] = y/1024;
  data[offset+4] = light;
}

function triangles() {
  const indices: number[] = [];
  for (const start of [0,patch]) {
    for (let i=0; i<rows; i++) {
      for (let j=0; j<columns; j++) {
        const a = start + i*(columns+1) + j, b = a+columns+1;
        indices.push(a,b,a+1, b,b+1,a+1);
      }
    }
  }
  return new Uint16Array(indices);
}

// Both the figure and its dim reflection use the same lit, posed mesh.
function renderer(gl: WebGL2RenderingContext, source: HTMLCanvasElement, buffer: Float32Array) {
  const program = gl.createProgram()!;
  function attach(type: number, code: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec2 position;
    layout(location=1) in vec3 material;
    uniform vec2 size;
    uniform vec2 mirrors;
    uniform float keyLight;
    out vec3 uvLight;
    out float intensity;
    void main() {
      vec2 p = position;
      uvLight = material;
      // Sweep the overhead light from the hairline down to the shoes.
      float beam = smoothstep(0., .65, keyLight - material.y*.35);
      uvLight.z *= mix(.065, 1., beam);
      intensity = 1.;
      if (mirrors.x > 0.) {
        float floorY = gl_VertexID < ${patch} ? mirrors.x : mirrors.y;
        float height = max(0., floorY - p.y);
        p.y = floorY + height;
        intensity = .09 * (1. - smoothstep(0.,94.,height));
      }
      gl_Position = vec4(p / size * vec2(2.,-2.) + vec2(-1.,1.), 0., 1.);
    }`);
  attach(gl.FRAGMENT_SHADER, `#version 300 es
    precision mediump float;
    in vec3 uvLight;
    in float intensity;
    uniform sampler2D suit;
    out vec4 color;
    void main() {
      color = texture(suit, uvLight.xy) * vec4(vec3(uvLight.z), 1.) * intensity;
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const keyLight = gl.getUniformLocation(program,'keyLight');
  const mirrors = gl.getUniformLocation(program,'mirrors');
  gl.uniform2f(gl.getUniformLocation(program,'size'),gl.drawingBufferWidth,gl.drawingBufferHeight);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const array = gl.createBuffer(), cells = gl.createBuffer();
  const indices = triangles();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cells);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,array);
  gl.bufferData(gl.ARRAY_BUFFER,buffer.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,stride*4,0);
  gl.vertexAttribPointer(1,3,gl.FLOAT,false,stride*4,8);
  return {
    paint(key: number, ground: number[], front: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,buffer);
      gl.uniform1f(keyLight,key);
      gl.uniform2f(mirrors,ground[0],ground[1]);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      gl.uniform2f(mirrors,0,0);
      // Draw the support leg behind the passing leg when they overlap.
      const count = indices.length/2;
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,(1-front)*count*2);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,front*count*2);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(cells);
      gl.deleteBuffer(array);
      gl.deleteProgram(program);
    },
  };
}

// For 2D canvas, sample each trouser leg independently. Keep the head
// in one piece and allow a small overlap at the fabric seams.
function fallback(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, data: Float32Array) {
  const strip = (row: number, count: number, start: number, end: number) => {
    const a = start + row*(columns+1)*stride;
    const b = end + row*(columns+1)*stride;
    const c = a + count*(columns+1)*stride;
    const d = b + count*(columns+1)*stride;
    const x = data[a+2]*682, w = data[b+2]*682-x, h = count*8;
    const slope = (data[b+1]-data[a+1])/w;
    const height = (data[c+1]+data[d+1]-data[a+1]-data[b+1])*.5;
    if (height <= 0) return;
    const shear = (data[c]+data[d]-data[a]-data[b] -
      (data[c+2]+data[d+2]-data[a+2]-data[b+2])*682)/(2*h);
    ctx.setTransform((data[b]-data[a])/w,slope,shear,height/h,data[a],data[a+1]);
    const overlap = row>=59 && row<75 ? 4 : 1.5;
    // Overlap the central edge until the legs separate. Otherwise two
    // independently antialiased edges let the background show through.
    const seam = row>=60 && row<74 ? 2 : 0;
    const inset = start===patch*stride ? seam : 0;
    ctx.drawImage(source,x-inset,row*8,w+seam,h+overlap,-inset,0,w+seam,h+overlap);
  };
  const left = columns*stride, right = (patch+columns)*stride;
  return {
    paint(key: number, _ground: number[], front: number) {
      ctx.canvas.style.filter = key < 1 ? 'brightness('+mix(.065,1,key)+')' : '';
      ctx.resetTransform();
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      strip(0,20,left,right);
      // Begin the split above the hips while the two sides still share
      // the torso transform. This keeps the trouser seams closed.
      for (let row=20; row<60; row++) strip(row,1,left,right);
      for (const i of [1-front,front]) {
        for (let row=60; row<rows; row++) {
          strip(row,1,i ? patch*stride : left,i ? right : 0);
        }
      }
    },
    dispose() { ctx.resetTransform(); ctx.canvas.style.removeProperty('filter'); },
  };
}

export function character(canvas: HTMLCanvasElement, art: HTMLImageElement) {
  const texture = document.createElement('canvas');
  texture.width = art.naturalWidth;
  texture.height = art.naturalHeight;
  const ctx = texture.getContext('2d')!;
  const outline = document.querySelector('#suit path')!.getAttribute('d')!;
  // The PNG fades to ~30% opacity at the shoes. Composite the same
  // photographic colour to full coverage, then antialias the edge once.
  ctx.drawImage(art,0,0);
  for (let i=0; i<4; i++) ctx.drawImage(texture,0,0);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fill(new Path2D(outline),'evenodd');

  const vertices = Array.from({length:patch*2}, (_,i)=>bindVertex(i));
  const buffer = new Float32Array(vertices.length*stride);
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false});
  const flat = gl ? null : canvas.getContext('2d');
  const surface = gl ? renderer(gl,texture,buffer) : flat && fallback(flat,texture,buffer);
  if (!surface) return;
  return {
    draw(pose: Pose, key: number, ground: number[]) {
      const spine = torso(pose);
      for (let i=0; i<vertices.length; i++) skin(buffer,i*stride,vertices[i],pose,spine);
      surface.paint(key,ground,pose.legs[0].ankle.z > pose.legs[1].ankle.z ? 0 : 1);
    },
    dispose: surface.dispose,
  };
}
