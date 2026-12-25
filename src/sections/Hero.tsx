import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { Pause, Play } from 'lucide-react'
import meadowScene from '../assets/hero/meadow-scene.jpg'
import meadowMask from '../assets/hero/meadow-mask.png'
import meadowSceneMobile from '../assets/hero/meadow-scene-mobile.jpg'
import meadowMaskMobile from '../assets/hero/meadow-mask-mobile.png'

gsap.registerPlugin(useGSAP)

const PORTRAIT_QUERY = '(max-aspect-ratio: 4/5)'

type SignBox = readonly [number, number, number, number]

interface HeroSceneConfig {
  image: string
  mask: string
  width: number
  height: number
  scale: number
  pixelStep: number
  cloudAmp: number
  grassStart: number
  grassRange: number
  grassAmp: number
  banner: SignBox
  bannerAmp: number
  bannerWobble: number
  signs: readonly [SignBox, SignBox, SignBox, SignBox, SignBox]
  signAmp: number
}

const DESKTOP_K = 0.6211
const DESKTOP_SCENE: HeroSceneConfig = {
  image: meadowScene,
  mask: meadowMask,
  width: 1600,
  height: 900,
  scale: DESKTOP_K,
  pixelStep: 2.0,
  cloudAmp: 2.5,
  grassStart: 800.0,
  grassRange: 60.0,
  grassAmp: 3.0,
  banner: [
    1590.0 * DESKTOP_K,
    750.0 * DESKTOP_K,
    1735.0 * DESKTOP_K,
    1075.0 * DESKTOP_K,
  ],
  bannerAmp: 9.0 * DESKTOP_K,
  bannerWobble: 5.0 * DESKTOP_K,
  signs: [
    [1121 * DESKTOP_K, 775 * DESKTOP_K, 1185 * DESKTOP_K, 880 * DESKTOP_K],
    [1183 * DESKTOP_K, 757 * DESKTOP_K, 1224 * DESKTOP_K, 838 * DESKTOP_K],
    [1238 * DESKTOP_K, 778 * DESKTOP_K, 1281 * DESKTOP_K, 847 * DESKTOP_K],
    [1299 * DESKTOP_K, 760 * DESKTOP_K, 1345 * DESKTOP_K, 848 * DESKTOP_K],
    [1360 * DESKTOP_K, 768 * DESKTOP_K, 1399 * DESKTOP_K, 843 * DESKTOP_K],
  ],
  signAmp: 3.0 * DESKTOP_K,
}

const MOBILE_SCENE: HeroSceneConfig = {
  image: meadowSceneMobile,
  mask: meadowMaskMobile,
  width: 574,
  height: 1024,
  scale: 1.0,
  pixelStep: 1.0,
  cloudAmp: 1.6,
  grassStart: 916.0,
  grassRange: 55.0,
  grassAmp: 2.0,
  banner: [448.0, 656.0, 522.0, 825.0],
  bannerAmp: 3.2,
  bannerWobble: 1.8,
  signs: [
    [204, 658, 236, 720],
    [238, 656, 260, 700],
    [267, 662, 290, 706],
    [299, 658, 322, 703],
    [330, 658, 351, 705],
  ],
  signAmp: 1.3,
}

const VERTEX_SHADER =
  'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'

const FRAGMENT_SHADER = `precision highp float;
varying vec2 v;
uniform sampler2D I, M;
uniform float t, uScale, uPixelStep, uCloudAmp, uGrassStart, uGrassRange, uGrassAmp, uBannerAmp, uBannerWobble, uSignAmp;
uniform vec2 uSize;
uniform vec4 uBanner;
uniform vec4 uSigns[5];

void main() {
  vec2 q = floor(v * uSize / uPixelStep) * uPixelStep + uPixelStep * 0.5;
  vec3 m = texture2D(M, q / uSize).rgb;
  vec2 c = q;
  vec2 o = q / uScale;
  float sh = 1.0;

  if (m.g > 0.5) {
    c += uCloudAmp * vec2(
      sin(t * 0.7 + q.y * 0.045 + q.x * 0.012),
      cos(t * 0.55 + q.x * 0.04 - q.y * 0.015)
    );
  }

  if (m.b > 0.5) {
    c.x += uGrassAmp * sin(q.x * 0.05 + q.y * 0.09 - t * 2.0) *
      clamp((q.y - uGrassStart) / uGrassRange, 0.0, 1.0);
  }

  if (q.x > uBanner.x && q.x < uBanner.z && q.y > uBanner.y && q.y < uBanner.w) {
    float h = (q.y - uBanner.y) / (uBanner.w - uBanner.y);
    float a = o.y * 0.035 - t * 2.6 + o.x * 0.02;
    c -= vec2(
      sin(a) * uBannerAmp * h + sin(t * 1.1) * uBannerWobble * h,
      sin(o.x * 0.06 - t * 3.0) * (uBannerAmp * 0.3333) * h
    );
    sh = 1.0 + cos(a) * 0.09 * h;
  }

  for (int i = 0; i < 5; i++) {
    vec4 b = uSigns[i];
    if (q.x > b.x && q.x < b.z && q.y > b.y && q.y < b.w) {
      float d = (q.y - b.y) / (b.w - b.y);
      c.x += sin(t * 2.0 + float(i) * 1.7) * uSignAmp * d * d;
    }
  }

  vec3 col = texture2D(I, c / uSize).rgb * sh;
  gl_FragColor = vec4(col, 1.0);
}`

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const matchesPortrait = () =>
  typeof window !== 'undefined' && window.matchMedia(PORTRAIT_QUERY).matches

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
  const [isPortrait, setIsPortrait] = useState(() => matchesPortrait())
  const [webglReady, setWebglReady] = useState(false)
  const runningRef = useRef(running)

  useEffect(() => {
    runningRef.current = running
  }, [running])

  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT_QUERY)
    const onChange = (event: MediaQueryListEvent) => {
      setWebglReady(false)
      setIsPortrait(event.matches)
    }

    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const scene = isPortrait ? MOBILE_SCENE : DESKTOP_SCENE
    canvas.width = scene.width
    canvas.height = scene.height

    const gl = canvas.getContext('webgl')
    if (!gl) return

    gl.viewport(0, 0, scene.width, scene.height)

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

    gl.uniform2f(gl.getUniformLocation(program, 'uSize'), scene.width, scene.height)
    gl.uniform1f(gl.getUniformLocation(program, 'uScale'), scene.scale)
    gl.uniform1f(gl.getUniformLocation(program, 'uPixelStep'), scene.pixelStep)
    gl.uniform1f(gl.getUniformLocation(program, 'uCloudAmp'), scene.cloudAmp)
    gl.uniform1f(gl.getUniformLocation(program, 'uGrassStart'), scene.grassStart)
    gl.uniform1f(gl.getUniformLocation(program, 'uGrassRange'), scene.grassRange)
    gl.uniform1f(gl.getUniformLocation(program, 'uGrassAmp'), scene.grassAmp)
    gl.uniform4f(gl.getUniformLocation(program, 'uBanner'), ...scene.banner)
    gl.uniform1f(gl.getUniformLocation(program, 'uBannerAmp'), scene.bannerAmp)
    gl.uniform1f(gl.getUniformLocation(program, 'uBannerWobble'), scene.bannerWobble)
    gl.uniform1f(gl.getUniformLocation(program, 'uSignAmp'), scene.signAmp)
    scene.signs.forEach((box, idx) => {
      gl.uniform4f(gl.getUniformLocation(program, `uSigns[${idx}]`), ...box)
    })

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const textures: WebGLTexture[] = []
    const uniformNames = ['I', 'M'] as const

    Promise.all([loadImage(scene.image), loadImage(scene.mask)])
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
        // Fallback static <picture> stays visible when WebGL texture loading fails
      })

    return () => {
      disposed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      for (const tex of textures) gl.deleteTexture(tex)
      if (buffer) gl.deleteBuffer(buffer)
      for (const shader of shaders) gl.deleteShader(shader)
      gl.deleteProgram(program)
    }
  }, [isPortrait])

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

  const mediaFitClass = isPortrait
    ? 'object-cover object-bottom [@media(max-aspect-ratio:574/1024)]:object-contain'
    : 'object-cover object-center [@media(max-aspect-ratio:4/3)]:object-contain [@media(max-aspect-ratio:4/3)]:object-bottom'

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Hero"
      className="relative flex min-h-svh w-full flex-col items-center overflow-hidden bg-[#1485bd] [@media(max-aspect-ratio:4/5)]:bg-[#0087b6]"
    >
      {/* Static scenery fallback underneath until the WebGL shader draws its first frame */}
      <picture className="pointer-events-none absolute inset-0 block h-full w-full select-none">
        <source media={PORTRAIT_QUERY} srcSet={meadowSceneMobile} />
        <img
          src={meadowScene}
          alt=""
          aria-hidden="true"
          className={`block h-full w-full transition-opacity duration-300 ${mediaFitClass} ${
            webglReady ? 'opacity-0' : 'opacity-100'
          }`}
        />
      </picture>

      {/* WebGL pixel-cycling summer meadow scenery */}
      <canvas
        ref={canvasRef}
        width={isPortrait ? MOBILE_SCENE.width : DESKTOP_SCENE.width}
        height={isPortrait ? MOBILE_SCENE.height : DESKTOP_SCENE.height}
        role="img"
        aria-label="Animated stall in a summer meadow"
        className={`pointer-events-none absolute inset-0 block h-full w-full transition-opacity duration-300 ${mediaFitClass} ${
          webglReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Subtle atmospheric sky scrim to anchor typography over sky & bright cumulus clouds */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[44%] bg-[linear-gradient(180deg,rgba(10,48,74,0.34)_0%,rgba(16,74,112,0.14)_52%,transparent_100%)] [@media(min-aspect-ratio:4/5)]:h-[56%] [@media(min-aspect-ratio:4/5)]:bg-[linear-gradient(180deg,rgba(10,48,74,0.46)_0%,rgba(16,74,112,0.24)_52%,transparent_100%)]"
      />

      {/* Hero title & sub-hero copy positioned cleanly in the upper sky */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1160px] flex-col items-center px-5 pt-[max(4.5rem,11svh)] text-center sm:px-8 sm:pt-[clamp(3.25rem,8.5vh,5.75rem)]">
        <h1
          ref={titleRef}
          className="font-display text-hero font-bold uppercase tracking-[0.02em] text-white select-none [text-shadow:0_4px_24px_rgba(9,38,58,0.48),0_1px_3px_rgba(9,38,58,0.35)]"
        >
          HEMACHANDRAN
        </h1>

        <p
          ref={subtitleRef}
          className="mt-4 max-w-[340px] font-sans text-[clamp(0.8125rem,1.1111vw,16px)] leading-[1.35] font-normal tracking-[0.02em] text-[#fdfaf0] sm:mt-5 sm:max-w-[600px] sm:text-subtitle [text-shadow:0_2px_16px_rgba(9,38,58,0.58),0_1px_3px_rgba(9,38,58,0.42)]"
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
        className="absolute right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#24404c]/15 bg-[#f7f0d4]/95 px-3.5 py-1.5 font-sans text-[13px] font-medium text-[#24404c] shadow-sm backdrop-blur-xs transition-colors hover:bg-[#f7f0d4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f0d4] sm:right-6 sm:bottom-6"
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
