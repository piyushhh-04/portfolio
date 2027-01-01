import gsap from 'gsap'
const vertex = `attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}`
const fragment = `
precision highp float;
uniform sampler2D art;
uniform vec2 size;
uniform float radius, time, amount, dark;
float box(vec2 p){
 vec2 q=abs(p)-size*.5+radius;
 return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
}
void main(){
 vec2 p=gl_FragCoord.xy-size*.5;
 float d=max(0.,-box(p));
 vec2 n=normalize(vec2(box(p+vec2(1.,0.))-box(p-vec2(1.,0.)),box(p+vec2(0.,1.))-box(p-vec2(0.,1.)))+.0001);
 float span=min(size.x,size.y);
 float bend=exp(-d/(span*.033))*amount;
 vec2 q=p-n*bend*span*.055;
 float r=.034*sin(time*.48);
 vec2 uv=mat2(cos(r),sin(r),-sin(r),cos(r))*q/(span*.835)+.5;
 uv.y=1.-uv.y+.012*sin(time*.73);
 vec4 knot=texture2D(art,uv);
 float glow=exp(-dot(q,q)/(span*span*.22));
 float band=.5+.5*cos((q.x+q.y*.65)/span*8.+time*.52);
 vec3 bg=mix(vec3(.72,.76,.8)+.18*glow+.1*q.y/span,vec3(.075,.08,.116)+glow*vec3(.19,.205,.24),dark);
 bg+=.06*band;
 vec3 rgb=mix(bg,knot.rgb,knot.a);
 float shine=.5+.5*cos(atan(n.y,n.x)*4.+time*.68);
 rgb+=bend*(.36*shine-.15)+.28*exp(-abs(d-3.)*.72)*amount;
 rgb+=.11*pow(band,10.)*amount;
 gl_FragColor=vec4(rgb,1.);
}`
export function createLens(canvas: HTMLCanvasElement, source: HTMLImageElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
  if (!gl) return
  const program = gl.createProgram()!
  function attach(type: number, code: string) {
    const shader = gl!.createShader(type)!
    gl!.shaderSource(shader, code)
    gl!.compileShader(shader)
    gl!.attachShader(program, shader)
    gl!.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, vertex)
  attach(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(program, 'pos')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  for (const mode of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, mode, gl.CLAMP_TO_EDGE)
  const [size, radius, time, amount, dark] = ['size', 'radius', 'time', 'amount', 'dark'].map((i) =>
    gl.getUniformLocation(program, i),
  )
  let loaded = false,
    last = -1,
    visible = true,
    paused = false,
    dirty = true
  function load() {
    if (!source.naturalWidth || !gl) return
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    loaded = true
  }
  if (source.complete) load()
  source.addEventListener('load', load)
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect,
      scale = Math.min(devicePixelRatio, 1.5, 1024 / Math.max(width, height))
    // Resizing clears WebGL's drawing buffer, even while the light is paused.
    dirty = true
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(size, canvas.width, canvas.height)
    gl.uniform1f(radius, 32 * scale)
  })
  resize.observe(canvas)
  const theme = new MutationObserver(() => {
    dirty = true
  })
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  const tick = (t: number) => {
    if (
      !loaded ||
      !visible ||
      (paused && !dirty) ||
      document.hidden ||
      (!dirty && t - last < 1 / 35) ||
      gl.isContextLost()
    )
      return
    dirty = false
    last = t
    gl.uniform1f(time, t)
    gl.uniform1f(amount, 1)
    gl.uniform1f(dark, Number(document.documentElement.dataset.theme === 'dark'))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.style.opacity = '1'
  }
  const lost = () => {
    visible = false
    canvas.style.opacity = '0'
  }
  canvas.addEventListener('webglcontextlost', lost)
  gsap.ticker.add(tick)
  return {
    setPaused: (value: boolean) => {
      paused = value
    },
    dispose: () => {
      lost()
      gsap.ticker.remove(tick)
      resize.disconnect()
      theme.disconnect()
      source.removeEventListener('load', load)
      canvas.removeEventListener('webglcontextlost', lost)
      gl.deleteTexture(tex)
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
    },
  }
}
