function renderer(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  });
  if (!gl) throw Error("请在支持 WebGL 2 的浏览器中开启硬件加速。");
  const { TEXTURE_2D: T, FRAMEBUFFER: F, ARRAY_BUFFER: B } = gl;
  function program(v, f) {
    const p = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const loc = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) {
      const k = gl.getActiveUniform(p, i).name;
      loc[k] = gl.getUniformLocation(p, k);
    }
    return { p, ...loc };
  }
  const splat = program(vertex, fragment),
    brush = program(fullVertex, maskFragment),
    post = program(fullVertex, postFragment);
  const fb = gl.createFramebuffer(),
    vao = gl.createVertexArray(),
    index2 = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(B, index2);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 4, 0);
  gl.bindVertexArray(null);
  let W = 0,
    H = 0,
    RW = 0,
    RH = 0,
    fast,
    art,
    mask,
    points,
    N = 0;
  function tex(filter2) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(T, t);
    gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, filter2 === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, filter2);
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(t) {
    if (!t) {
      gl.bindFramebuffer(F, null);
      return;
    }
    gl.bindFramebuffer(F, fb);
    gl.framebufferTexture2D(F, gl.COLOR_ATTACHMENT0, T, t, 0);
  }
  function resize() {
    const h = Math.round(
      Math.min(2048, Math.max(910, canvas.clientHeight * Math.max(devicePixelRatio, 1.88))),
    );
    const w = Math.round((h * canvas.clientWidth) / Math.max(canvas.clientHeight, 1));
    if ((w === W && h === H) || !w) return;
    canvas.width = W = w;
    canvas.height = H = h;
    gl.viewport(0, 0, W, H);
    if (art) {
      gl.deleteTexture(art);
      gl.deleteTexture(mask);
      gl.deleteTexture(fast);
    }
    RH = Math.round(Math.min(H, 782, Math.max(590, canvas.clientHeight * 1.22)));
    RW = Math.round((W * RH) / H);
    fast = tex(gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage2D(T, 1 + Math.floor(Math.log2(Math.max(RW, RH))), gl.RGBA8, RW, RH);
    art = tex(gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage2D(T, 1 + Math.floor(Math.log2(Math.max(W, H))), gl.RGBA8, W, H);
    mask = tex(gl.LINEAR);
    gl.texStorage2D(T, 1, gl.RGBA8, W, H);
    target(mask);
    gl.useProgram(brush.p);
    gl.uniform1f(brush.aspect, H / W);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    target(null);
  }
  function update(order2) {
    N = order2.length;
    gl.bindBuffer(B, index2);
    gl.bufferData(B, order2, gl.DYNAMIC_DRAW);
  }
  function draw(camera, moving = true) {
    if (!points) return;
    resize();
    if (!W) return;
    const output = moving ? fast : art;
    const w = moving ? RW : W,
      h = moving ? RH : H;
    target(output);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0.012, 0.017, 0.036, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(splat.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(T, points);
    gl.uniform3fv(splat.R, camera.R);
    gl.uniform3fv(splat.U, camera.U);
    gl.uniform3fv(splat.Eye, camera.eye);
    gl.uniform3fv(splat.V, camera.v);
    gl.uniform2fv(splat.origin, camera.o);
    gl.uniform2f(splat.screen, w, h);
    gl.uniform1f(splat.px, h / camera.h);
    gl.uniform1f(splat.cutoff, moving ? 2.33 : 3.33);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    target(null);
    gl.viewport(0, 0, W, H);
    gl.bindTexture(T, output);
    gl.generateMipmap(T);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(T, mask);
    gl.useProgram(post.p);
    gl.uniform1i(post.picture, 0);
    gl.uniform1i(post.paint, 1);
    gl.uniform1f(post.lod, Math.log2(w / 235));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const flow = `#version 300 es
  precision highp float;
  uniform sampler2D oldInk,newInk;
  uniform float time,dir;
  uniform vec2 size;
  float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
  }
  float ridge(vec2 p){
      float x=(p.x-.5)*dir;
      return .5+x*.62+(p.y-.5)*.155+.048*sin(p.y*7.2+x*4.)+.017*sin(22.*p.y-x*7.);
  }
  float phase(vec2 p){return time*1.53-.26-ridge(p);}
  `;
  const wash = program(
    fullVertex,
    flow +
      `
  in vec2 uv;
  out vec4 frag;
  void main(){
      if(dir==0.){frag=mix(texture(oldInk,uv),texture(newInk,uv),time);return;}
      float s=phase(uv),g=hash(floor(uv*size*.45))-.5;
      float v=s+.039*g;
      float band=1.-smoothstep(.0,.145,abs(v));
      float move=band*band;
      vec2 wind=vec2(dir*(.033+.008*sin(19.*uv.y)),.013*cos(26.*uv.x+8.*time));
      vec4 a=texture(oldInk,uv+wind*move);
      vec4 b=texture(newInk,uv-wind*move);
      float edge=smoothstep(-.044,.044,v);
      frag=mix(a,b,edge)*(1.-.80*band);
  }`,
  );
  const grains = program(
    flow +
      `
  out vec4 pigment;
  void main(){
      float j=float(gl_VertexID);
      vec2 seed=vec2(mod(j,187.),floor(j/187.));
      vec2 jitter=vec2(hash(seed),hash(seed.yx+31.17));
      vec2 p=(seed+jitter)/vec2(187.,270.);
      float r=hash(seed+17.65),z=hash(seed.yx+44.2);
      float s=phase(p)+(r-.5)*.12;
      float u=clamp(.5+s*2.8,0.,1.);
      float burst=sin(3.14159265*u);
      if (burst<.002){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;pigment=vec4(0.);return;}
      vec4 a=textureLod(oldInk,p,0.),b=textureLod(newInk,p,0.);
      float spin=6.28318*jitter.x+u*(z-.5)*6.;
      float lean=.5-u;
      float drift=sin(11.*p.y+8.*p.x+2.*time);
      float depth=.18+.82*pow(z,3.);
      vec2 delta=vec2(dir*(lean*.215+cos(spin)*.148-.036),.076*sin(spin)+.061*drift);
      vec2 q=p+delta*burst*depth;
      float fade=smoothstep(0.,.043,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
      pigment=mix(a,b,smoothstep(.28,.72,u))*(burst*.83*fade);
      pigment.rgb*=1.+.13*z;
      gl_Position=vec4(q*2.-1.,0.,1.);
      gl_PointSize=clamp((.56+depth*1.69)*size.x/188.,1.,17.);
  }`,
    `#version 300 es
  precision highp float;
  in vec4 pigment;
  out vec4 frag;
  void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float d=dot(p,p);
      frag=pigment*exp(-2.35*d)*(1.-smoothstep(.62,1.,d));
  }`,
  );
  let from,
    to,
    tw,
    th,
    primed = false,
    toW = 0,
    toH = 0;
  function capture() {
    if (!W || !H) return false;
    target(null);
    if (!from || tw !== W || th !== H) {
      if (from) {
        gl.deleteTexture(from);
        gl.deleteTexture(to);
      }
      tw = W;
      th = H;
      from = tex(gl.LINEAR);
      gl.texStorage2D(T, 1, gl.RGBA8, W, H);
      to = tex(gl.LINEAR);
      toW = toH = 0;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(T, from);
    gl.copyTexSubImage2D(T, 0, 0, 0, 0, 0, W, H);
    return true;
  }
  function photograph(img) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(T, to);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(T, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    toW = img.naturalWidth;
    toH = img.naturalHeight;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  function film(camera) {
    draw(camera);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(T, to);
    if (toW === W && toH === H) gl.copyTexSubImage2D(T, 0, 0, 0, 0, 0, W, H);
    else {
      gl.copyTexImage2D(T, 0, gl.RGBA, 0, 0, W, H, 0);
      toW = W;
      toH = H;
    }
  }
  function blend(t, d) {
    target(null);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(T, from);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(T, to);
    for (const p of [wash, grains]) {
      gl.useProgram(p.p);
      gl.uniform1i(p.oldInk, 0);
      gl.uniform1i(p.newInk, 1);
      gl.uniform1f(p.time, t);
      gl.uniform1f(p.dir, d);
      gl.uniform2f(p.size, W, H);
      if (p === wash) gl.drawArrays(gl.TRIANGLES, 0, 3);
      else if (d !== 0 && t > 0 && t < 1) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.POINTS, 0, 187 * 270);
      }
    }
    gl.disable(gl.BLEND);
  }
  function prime() {
    if (primed || !capture()) return;
    primed = true;
    const spare = to;
    to = from;
    blend(1e-4, 1);
    to = spare;
  }
  function stage2(model, done) {
    const texture = tex(gl.NEAREST);
    const rows = model.length / 8192;
    gl.texStorage2D(T, 1, gl.RGBA32UI, 2048, rows);
    let start = 0,
      id = 0,
      cancelled = false;
    function upload() {
      if (cancelled) return;
      const lines = Math.min(160, rows - start);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(T, texture);
      gl.texSubImage2D(T, 0, 0, start, 2048, lines, gl.RGBA_INTEGER, gl.UNSIGNED_INT, model, start * 8192);
      start += lines;
      if (start < rows) id = requestAnimationFrame(upload);
      else {
        model = null;
        done(texture);
      }
    }
    id = requestAnimationFrame(upload);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
      gl.deleteTexture(texture);
    };
  }
  function use(t, order2) {
    points = t;
    update(order2);
  }
  return {
    draw,
    update,
    prime,
    capture,
    film,
    photograph,
    blend,
    stage: stage2,
    use,
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
