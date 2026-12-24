import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { Pause, Play } from 'lucide-react'
import meadowScene from '../assets/hero/meadow-scene.jpg'
import meadowMask from '../assets/hero/meadow-mask.png'

gsap.registerPlugin(useGSAP)

const VERTEX_SHADER =
  'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'

const FRAGMENT_SHADER = `precision highp float;varying vec2 v;uniform sampler2D I,M;uniform float t;
const vec2 S=vec2(1600.,900.);const float k=.6211;
void main(){vec2 q=floor(v*S/2.)*2.+1.;vec3 m=texture2D(M,q/S).rgb;vec2 c=q,o=q/k;float sh=1.;
 if(m.g>.5)c+=2.5*vec2(sin(t*.7+q.y*.045+q.x*.012),cos(t*.55+q.x*.04-q.y*.015));
 if(m.b>.5)c.x+=3.*sin(q.x*.05+q.y*.09-t*2.)*clamp((q.y-800.)/60.,0.,1.);
 if(o.x>1590.&&o.x<1735.&&o.y>750.&&o.y<1075.){float h=(o.y-750.)/325.,a=o.y*.035-t*2.6+o.x*.02;c-=k*vec2(sin(a)*9.*h+sin(t*1.1)*5.*h,sin(o.x*.06-t*3.)*3.*h);sh=1.+cos(a)*.09*h;}
 vec4 r[5];r[0]=vec4(1121,775,1185,880);r[1]=vec4(1183,757,1224,838);r[2]=vec4(1238,778,1281,847);r[3]=vec4(1299,760,1345,848);r[4]=vec4(1360,768,1399,843);
 for(int i=0;i<5;i++){vec4 b=r[i];if(o.x>b.x&&o.x<b.z&&o.y>b.y&&o.y<b.w){float d=(o.y-b.y)/(b.w-b.y);c.x+=sin(t*2.+float(i)*1.7)*3.*k*d*d;}}
 vec3 col=texture2D(I,c/S).rgb*sh;
 gl_FragColor=vec4(col,1);}`

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load hero image: ${src}`))
    img.src = src
  })
}

function Hero() {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const subtitleRef = useRef<HTMLParagraphElement>(null)

  const [running, setRunning] = useState(() => !prefersReducedMotion())
  const [webglReady, setWebglReady] = useState(false)
  const runningRef = useRef(running)

  useEffect(() => {
    runningRef.current = running
  }, [running])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext('webgl')
    if (!gl) return

    let disposed = false
    let rafId = 0

    const program = gl.createProgram()
    if (!program) return

    const shaders: WebGLShader[] = []
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX_SHADER],
      [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
    ] as const) {
      const shader = gl.createShader(type)
      if (!shader) continue
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      shaders.push(shader)
    }

    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      for (const shader of shaders) gl.deleteShader(shader)
      gl.deleteProgram(program)
      return
    }

    gl.useProgram(program)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const textures: WebGLTexture[] = []
    const uniformNames = ['I', 'M'] as const

    Promise.all([loadImage(meadowScene), loadImage(meadowMask)])
      .then((images) => {
        if (disposed) return

        images.forEach((img, i) => {
          const tex = gl.createTexture()
          if (!tex) return
          textures.push(tex)
          gl.activeTexture(gl.TEXTURE0 + i)
          gl.bindTexture(gl.TEXTURE_2D, tex)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
          gl.uniform1i(gl.getUniformLocation(program, uniformNames[i]), i)
        })

        const uTime = gl.getUniformLocation(program, 't')
        let elapsed = 0
        let last: number | undefined

        const draw = () => {
          gl.uniform1f(uTime, elapsed)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        }

        draw()
        setWebglReady(true)

        const tick = (now: number) => {
          if (disposed) return
          if (runningRef.current && last !== undefined) {
            elapsed += Math.min(now - last, 100) / 1000
            draw()
          }
          last = now
          rafId = window.requestAnimationFrame(tick)
        }

        rafId = window.requestAnimationFrame(tick)
      })
      .catch(() => {
        // Fallback static <img> stays visible when WebGL texture loading fails
      })

    return () => {
      disposed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      for (const tex of textures) gl.deleteTexture(tex)
      if (buffer) gl.deleteBuffer(buffer)
      for (const shader of shaders) gl.deleteShader(shader)
      gl.deleteProgram(program)
    }
  }, [])

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      const targets = [titleRef.current, subtitleRef.current].filter(Boolean)
      if (targets.length === 0) return

      gsap.from(targets, {
        y: 26,
        opacity: 0,
        duration: 0.9,
        stagger: 0.14,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
    },
    { scope: sectionRef },
  )

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Hero"
      className="relative flex min-h-[76svh] w-full flex-col items-center overflow-hidden bg-[#1786bd] sm:min-h-svh"
    >
      {/* Static scenery fallback underneath until the WebGL shader draws its first frame */}
      <img
        src={meadowScene}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center transition-opacity duration-300 [@media(max-aspect-ratio:4/3)]:object-contain [@media(max-aspect-ratio:4/3)]:object-bottom ${
          webglReady ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* WebGL pixel-cycling summer meadow scenery */}
      <canvas
        ref={canvasRef}
        width={1600}
        height={900}
        role="img"
        aria-label="Animated stall in a summer meadow"
        className="pointer-events-none absolute inset-0 block h-full w-full object-cover object-center [@media(max-aspect-ratio:4/3)]:object-contain [@media(max-aspect-ratio:4/3)]:object-bottom"
      />

      {/* Subtle atmospheric sky scrim to anchor typography over bright cumulus clouds without dimming the stall */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[56%] bg-[linear-gradient(180deg,rgba(10,48,74,0.46)_0%,rgba(16,74,112,0.24)_52%,transparent_100%)]"
      />

      {/* Hero title & sub-hero copy positioned cleanly in the upper sky */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1160px] flex-col items-center px-5 pt-16 text-center sm:px-8 sm:pt-[clamp(3.25rem,8.5vh,5.75rem)]">
        <h1
          ref={titleRef}
          className="font-display text-hero font-bold uppercase tracking-[0.02em] text-white select-none [text-shadow:0_4px_24px_rgba(9,38,58,0.48),0_1px_3px_rgba(9,38,58,0.35)]"
        >
          HEMACHANDRAN
        </h1>

        <p
          ref={subtitleRef}
          className="mt-4 max-w-[600px] font-sans text-subtitle font-normal tracking-[0.02em] text-[#fdfaf0] sm:mt-5 [text-shadow:0_2px_16px_rgba(9,38,58,0.58),0_1px_3px_rgba(9,38,58,0.42)]"
        >
          Working at the intersection of AI, design and technology
          <br className="hidden sm:inline" /> to create intelligent experiences that feel human,
          <br className="hidden sm:inline" /> solve real problems and shape the future of how we build.
        </p>
      </div>

      {/* Scenery animation Pause / Play toggle matching the illustration palette */}
      <button
        type="button"
        onClick={() => setRunning((prev) => !prev)}
        aria-pressed={!running}
        aria-label={running ? 'Pause scenery animation' : 'Play scenery animation'}
        className="absolute right-4 bottom-4 z-20 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#24404c]/15 bg-[#f7f0d4]/95 px-3.5 py-1.5 font-sans text-[13px] font-medium text-[#24404c] shadow-sm backdrop-blur-xs transition-colors hover:bg-[#f7f0d4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f0d4] sm:right-6 sm:bottom-6"
      >
        {running ? (
          <>
            <Pause className="size-3.5" aria-hidden="true" />
            <span>Pause</span>
          </>
        ) : (
          <>
            <Play className="size-3.5" aria-hidden="true" />
            <span>Play</span>
          </>
        )}
      </button>
    </section>
  )
}

export default Hero
