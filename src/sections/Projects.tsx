import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { projects, type Project } from '../data/projects'
import { ScrollFrameContext } from '../hooks/useSyncScrollFrame'
import ProjectDetail from '../components/ProjectDetail'

/** Central tuning knobs for the WebGL fabric scroll & pointer physics. */
const FABRIC_CONFIG = {
  flareAmount: 0.2,
  flareZone: 0.4,
  rainbowStrength: 0.5,
  maxBend: 20,
  velocitySmoothing: 0.1,
  rippleStrength: 8,
} as const

const DESKTOP_SEGMENTS = 40
const MOBILE_SEGMENTS = 20
const MOBILE_BREAKPOINT = 768
const MOBILE_FLARE_AMOUNT = 0.08
const RIPPLE_FADE_SECONDS = 0.6

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uViewport;
  uniform vec2 uCardCenter;
  uniform vec2 uCardSize;
  uniform float uFlareAmount;
  uniform float uFlareZone;
  uniform float uBend;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uRippleAlpha;
  uniform float uRippleStrength;

  varying vec2 vUv;
  varying float vFlare;
  varying float vPointerDist;
  varying float vRipple;

  void main() {
    vUv = uv;

    // Vertex position in CSS pixels relative to card centre
    vec2 localPx = position.xy * uCardSize;

    // Screen Y: 0 at bottom edge of viewport, 1 at top edge
    float vertexWorldY = uCardCenter.y + localPx.y;
    float screenY = clamp((vertexWorldY + uViewport.y * 0.5) / max(uViewport.y, 1.0), 0.0, 1.0);

    // Effect 1: bottom-flared bell curve that flattens into a rectangle above 40% height
    float flare = 1.0 - smoothstep(0.0, uFlareZone, screenY);
    vFlare = flare;
    localPx.x *= 1.0 + flare * uFlareAmount;

    // Effect 3: middle lags behind left and right corners along scroll direction
    float xArch = sin(uv.x * 3.14159265);
    float downSag = max(uBend, 0.0) * (1.0 - uv.y);
    float upArch = max(-uBend, 0.0) * uv.y;
    localPx.y -= downSag * xArch;
    localPx.y += upArch * xArch;

    // Effect 4: concentric ripple along Z near the mouse pointer
    vec2 aspectVec = vec2(uCardSize.x / max(uCardSize.y, 1.0), 1.0);
    float dist = distance(uv * aspectVec, uMouse * aspectVec);
    float rippleAmt = smoothstep(0.0, 1.0, uRippleAlpha);
    float wave = sin(dist * 22.0 - uTime * 9.0) * exp(-dist * 4.2);
    float zOffset = wave * uRippleStrength * rippleAmt;

    vPointerDist = dist;
    vRipple = rippleAmt;

    vec3 worldPos = vec3(uCardCenter + localPx, zOffset);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uPillMap;
  uniform vec2 uCardSize;
  uniform float uMediaAspect;
  uniform float uTime;
  uniform float uRainbowStrength;
  uniform float uHasTexture;

  varying vec2 vUv;
  varying float vFlare;
  varying float vPointerDist;
  varying float vRipple;

  // Preserves CSS object-fit: cover proportions regardless of mesh dimensions
  vec2 coverUv(vec2 uv, float boxAspect, float texAspect) {
    vec2 scale = vec2(1.0);
    if (texAspect > boxAspect) {
      scale.x = boxAspect / texAspect;
    } else {
      scale.y = texAspect / boxAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    if (uHasTexture < 0.5) discard;

    // Rounded card corners (16px radius) clipped cleanly in card pixel space
    vec2 centeredPx = (vUv - 0.5) * uCardSize;
    float radius = 16.0;
    vec2 q = abs(centeredPx) - (uCardSize * 0.5 - vec2(radius));
    float cornerDist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float edgeAlpha = 1.0 - smoothstep(-0.75, 0.75, cornerDist);
    if (edgeAlpha <= 0.001) discard;

    float boxAspect = uCardSize.x / max(uCardSize.y, 1.0);
    vec2 imgUv = coverUv(vUv, boxAspect, max(uMediaAspect, 0.01));
    vec3 col = texture2D(uMap, imgUv).rgb;

    // Effect 2: pastel wavy bands blended by vFlare, returning to original colours when settled
    float waveBand = sin(vUv.y * 9.0 + sin(vUv.x * 4.5 + uTime * 0.7) * 1.15 - uTime * 0.9);
    float wavePhase = vUv.y * 3.6 + sin(vUv.x * 3.4 - uTime * 0.55) * 0.22 - uTime * 0.18;
    float cycle = fract(wavePhase);

    vec3 pink = vec3(1.0, 0.74, 0.89);
    vec3 yellow = vec3(1.0, 0.96, 0.70);
    vec3 cyan = vec3(0.68, 0.95, 1.0);

    vec3 rainbow = cycle < 0.3333
      ? mix(pink, yellow, smoothstep(0.0, 0.3333, cycle))
      : cycle < 0.6666
        ? mix(yellow, cyan, smoothstep(0.3333, 0.6666, cycle))
        : mix(cyan, pink, smoothstep(0.6666, 1.0, cycle));
    rainbow *= 0.94 + 0.06 * waveBand;

    float shineMix = clamp(vFlare, 0.0, 1.0) * uRainbowStrength;
    col = mix(col, rainbow, shineMix);

    // Effect 4 light spot around the pointer
    float lightSpot = exp(-vPointerDist * vPointerDist * 14.0) * vRipple;
    col = clamp(col + vec3(0.18) * lightSpot, 0.0, 1.0);

    // Composite baked "View case +" pill inside the shader so it bends with the card
    vec2 pxFromBottomLeft = vUv * uCardSize;
    vec2 pillOrigin = vec2(18.0, 18.0);
    vec2 pillSize = vec2(124.0, 36.0);
    vec2 pillUv = (pxFromBottomLeft - pillOrigin) / pillSize;
    if (pillUv.x >= 0.0 && pillUv.x <= 1.0 && pillUv.y >= 0.0 && pillUv.y <= 1.0) {
      vec4 pill = texture2D(uPillMap, pillUv);
      col = mix(col, pill.rgb, pill.a);
    }

    gl_FragColor = vec4(col, edgeAlpha);
  }
`

function checkReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function checkWebGLSupport() {
  if (typeof window === 'undefined') return false
  try {
    const testCanvas = document.createElement('canvas')
    return Boolean(
      testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'),
    )
  } catch {
    return false
  }
}

/** Draws the crisp "View case +" pill onto an offscreen retina canvas texture. */
function createPillTexture(): THREE.CanvasTexture {
  const scale = 2
  const width = 124 * scale
  const height = 36 * scale
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (ctx) {
    const radius = height / 2
    ctx.clearRect(0, 0, width, height)

    ctx.beginPath()
    ctx.roundRect(1, 1, width - 2, height - 2, radius)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)'
    ctx.stroke()

    ctx.fillStyle = '#0a0a0a'
    ctx.font = '600 26px system-ui, -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('View case +', width / 2, height / 2 + 1)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

type CardRuntime = {
  id: string
  project: Project
  anchorEl: HTMLAnchorElement
  captionEl: HTMLParagraphElement | null
  imgEl: HTMLImageElement | null
  videoEl: HTMLVideoElement | null
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  texture: THREE.Texture | null
  textureReady: boolean
  shouldLoad: boolean
  mediaAspect: number
  rippleAlpha: number
  mouseUv: THREE.Vector2
}

type ShaderUniforms = {
  uViewport: { value: THREE.Vector2 }
  uCardCenter: { value: THREE.Vector2 }
  uCardSize: { value: THREE.Vector2 }
  uFlareAmount: { value: number }
  uFlareZone: { value: number }
  uBend: { value: number }
  uTime: { value: number }
  uMouse: { value: THREE.Vector2 }
  uRippleAlpha: { value: number }
  uRippleStrength: { value: number }
  uMap: { value: THREE.Texture }
  uPillMap: { value: THREE.Texture }
  uMediaAspect: { value: number }
  uRainbowStrength: { value: number }
  uHasTexture: { value: number }
}

const STAGGER_CLASSES = [
  'md:col-start-1',
  'md:col-start-2 md:mt-[18vh]',
  'md:col-start-1',
  'md:col-start-2 md:mt-[18vh]',
]

function Projects() {
  const registerScrollFrame = useContext(ScrollFrameContext)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const captionRefs = useRef<(HTMLParagraphElement | null)[]>([])
  const imgRefs = useRef<(HTMLImageElement | null)[]>([])
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])

  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [readyIds, setReadyIds] = useState<Set<string>>(() => new Set())
  const [reducedMotion, setReducedMotion] = useState(() => checkReducedMotion())
  const [webglSupported] = useState(() => checkWebGLSupport())

  const closeDetail = useCallback(() => setActiveProject(null), [])
  const webglActive = webglSupported && !reducedMotion

  useEffect(() => {
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(motionMq.matches)
    motionMq.addEventListener('change', onChange)
    return () => motionMq.removeEventListener('change', onChange)
  }, [])

  // Initialize Three.js scene, pointer/resize listeners, lazy media observer, and shared rAF loop
  useEffect(() => {
    if (!webglActive) return
    const canvas = canvasRef.current
    if (!canvas) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    const scene = new THREE.Scene()
    const cameraDistance = 800
    const initialW = window.innerWidth
    const initialH = window.innerHeight
    const initialFov =
      (2 * Math.atan(initialH / (2 * cameraDistance)) * 180) / Math.PI
    const camera = new THREE.PerspectiveCamera(
      initialFov,
      initialW / initialH,
      10,
      3000,
    )
    camera.position.z = cameraDistance

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(initialW, initialH, false)

    const fallbackTex = new THREE.DataTexture(
      new Uint8Array([255, 255, 255, 255]),
      1,
      1,
    )
    fallbackTex.needsUpdate = true
    const pillTex = createPillTexture()

    const isMobile = initialW < MOBILE_BREAKPOINT
    let currentSegments = isMobile ? MOBILE_SEGMENTS : DESKTOP_SEGMENTS
    let currentGeo = new THREE.PlaneGeometry(
      1,
      1,
      currentSegments,
      currentSegments,
    )

    const pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)')
    let finePointer = pointerMq.matches
    const onPointerMqChange = () => {
      finePointer = pointerMq.matches
    }
    pointerMq.addEventListener('change', onPointerMqChange)

    const cards: CardRuntime[] = []
    const cleanups: Array<() => void> = []

    const markReady = (id: string) => {
      setReadyIds((prev) => {
        if (prev.has(id)) return prev
        const next = new Set(prev)
        next.add(id)
        return next
      })
    }

    projects.forEach((project, idx) => {
      const anchorEl = cardRefs.current[idx]
      if (!anchorEl) return

      const uniforms: ShaderUniforms = {
        uViewport: { value: new THREE.Vector2(initialW, initialH) },
        uCardCenter: { value: new THREE.Vector2(0, 0) },
        uCardSize: { value: new THREE.Vector2(1, 1) },
        uFlareAmount: {
          value: isMobile ? MOBILE_FLARE_AMOUNT : FABRIC_CONFIG.flareAmount,
        },
        uFlareZone: { value: FABRIC_CONFIG.flareZone },
        uBend: { value: 0 },
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uRippleAlpha: { value: 0 },
        uRippleStrength: { value: FABRIC_CONFIG.rippleStrength },
        uMap: { value: fallbackTex },
        uPillMap: { value: pillTex },
        uMediaAspect: { value: project.aspect === 'portrait' ? 0.8 : 1.6 },
        uRainbowStrength: { value: FABRIC_CONFIG.rainbowStrength },
        uHasTexture: { value: 0 },
      }

      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms,
        transparent: true,
      })

      const mesh = new THREE.Mesh(currentGeo, material)
      mesh.visible = false
      scene.add(mesh)

      const entry: CardRuntime = {
        id: project.id,
        project,
        anchorEl,
        captionEl: captionRefs.current[idx],
        imgEl: imgRefs.current[idx],
        videoEl: videoRefs.current[idx],
        mesh,
        texture: null,
        textureReady: false,
        shouldLoad: false,
        mediaAspect: project.aspect === 'portrait' ? 0.8 : 1.6,
        rippleAlpha: 0,
        mouseUv: new THREE.Vector2(0.5, 0.5),
      }

      const onPointerMove = (event: globalThis.PointerEvent) => {
        if (!finePointer || event.pointerType !== 'mouse') return
        const rect = anchorEl.getBoundingClientRect()
        const u = (event.clientX - rect.left) / Math.max(rect.width, 1)
        const v = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1)
        entry.mouseUv.set(
          Math.max(0, Math.min(1, u)),
          Math.max(0, Math.min(1, v)),
        )
        entry.rippleAlpha = 1
      }

      anchorEl.addEventListener('pointermove', onPointerMove)
      cleanups.push(() =>
        anchorEl.removeEventListener('pointermove', onPointerMove),
      )

      cards.push(entry)
    })

    const bindCardTexture = (entry: CardRuntime) => {
      if (entry.textureReady || entry.shouldLoad) return
      entry.shouldLoad = true

      if (entry.videoEl) {
        const video = entry.videoEl
        const setupVideo = () => {
          if (entry.textureReady || video.videoWidth === 0) return
          const tex = new THREE.VideoTexture(video)
          tex.minFilter = THREE.LinearFilter
          tex.magFilter = THREE.LinearFilter
          entry.texture = tex
          entry.mediaAspect = video.videoWidth / Math.max(video.videoHeight, 1)
          entry.mesh.material.uniforms.uMap.value = tex
          entry.mesh.material.uniforms.uMediaAspect.value = entry.mediaAspect
          entry.mesh.material.uniforms.uHasTexture.value = 1
          entry.textureReady = true
          markReady(entry.id)
        }

        if (video.readyState >= 2) {
          setupVideo()
        } else {
          video.preload = 'auto'
          video.addEventListener('loadeddata', setupVideo, { once: true })
          cleanups.push(() => video.removeEventListener('loadeddata', setupVideo))
          video.load()
        }
        return
      }

      if (entry.imgEl) {
        const img = entry.imgEl
        const setupImage = () => {
          if (entry.textureReady || img.naturalWidth === 0) return
          const tex = new THREE.Texture(img)
          tex.minFilter = THREE.LinearFilter
          tex.magFilter = THREE.LinearFilter
          tex.needsUpdate = true
          entry.texture = tex
          entry.mediaAspect = img.naturalWidth / Math.max(img.naturalHeight, 1)
          entry.mesh.material.uniforms.uMap.value = tex
          entry.mesh.material.uniforms.uMediaAspect.value = entry.mediaAspect
          entry.mesh.material.uniforms.uHasTexture.value = 1
          entry.textureReady = true
          markReady(entry.id)
        }

        if (img.complete && img.naturalWidth > 0) {
          setupImage()
        } else {
          img.addEventListener('load', setupImage, { once: true })
          cleanups.push(() => img.removeEventListener('load', setupImage))
        }
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const item of entries) {
          if (!item.isIntersecting) continue
          const found = cards.find((c) => c.anchorEl === item.target)
          if (found) bindCardTexture(found)
        }
      },
      { rootMargin: '350px 0px' },
    )

    for (const card of cards) {
      observer.observe(card.anchorEl)
    }

    const onResize = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      const mobile = w < MOBILE_BREAKPOINT
      const nextSegs = mobile ? MOBILE_SEGMENTS : DESKTOP_SEGMENTS
      const nextFlare = mobile ? MOBILE_FLARE_AMOUNT : FABRIC_CONFIG.flareAmount

      camera.aspect = w / h
      camera.fov = (2 * Math.atan(h / (2 * cameraDistance)) * 180) / Math.PI
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(w, h, false)

      if (nextSegs !== currentSegments) {
        currentSegments = nextSegs
        const nextGeo = new THREE.PlaneGeometry(1, 1, nextSegs, nextSegs)
        for (const card of cards) {
          card.mesh.geometry = nextGeo
        }
        currentGeo.dispose()
        currentGeo = nextGeo
      }

      for (const card of cards) {
        card.mesh.material.uniforms.uViewport.value.set(w, h)
        card.mesh.material.uniforms.uFlareAmount.value = nextFlare
      }
    }

    window.addEventListener('resize', onResize)

    let smoothVelocity = 0
    let prevScrollY = window.scrollY
    let lastTimeMs = performance.now()

    const renderFrame = (nowMs: number) => {
      const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.1)
      lastTimeMs = nowMs

      const currentScrollY = window.scrollY
      const rawDelta = currentScrollY - prevScrollY
      prevScrollY = currentScrollY

      const targetVelocity = Math.max(
        -FABRIC_CONFIG.maxBend,
        Math.min(FABRIC_CONFIG.maxBend, rawDelta * 1.15),
      )

      smoothVelocity +=
        (targetVelocity - smoothVelocity) * FABRIC_CONFIG.velocitySmoothing

      if (Math.abs(targetVelocity) < 0.01 && Math.abs(smoothVelocity) < 0.01) {
        smoothVelocity = 0
      }

      const viewportW = window.innerWidth
      const viewportH = window.innerHeight
      const timeSeconds = nowMs * 0.001

      for (const card of cards) {
        const rect = card.anchorEl.getBoundingClientRect()
        const nearScreen = rect.bottom >= -200 && rect.top <= viewportH + 200

        // Fade caption in once bottom of card reaches ~32% viewport height
        if (card.captionEl) {
          const bottomScreenY = (viewportH - rect.bottom) / Math.max(viewportH, 1)
          const isNearlyFlat = bottomScreenY >= FABRIC_CONFIG.flareZone * 0.8
          card.captionEl.style.opacity = isNearlyFlat ? '1' : '0'
          card.captionEl.style.transform = isNearlyFlat
            ? 'translateY(0px)'
            : 'translateY(10px)'
        }

        if (card.videoEl) {
          if (nearScreen) {
            if (card.videoEl.paused) void card.videoEl.play().catch(() => {})
          } else if (!card.videoEl.paused) {
            card.videoEl.pause()
          }
        }

        if (card.rippleAlpha > 0) {
          card.rippleAlpha = Math.max(0, card.rippleAlpha - dt / RIPPLE_FADE_SECONDS)
        }

        if (!nearScreen || !card.textureReady) {
          card.mesh.visible = false
          continue
        }

        card.mesh.visible = true
        const centerX = rect.left + rect.width * 0.5 - viewportW * 0.5
        const centerY = -(rect.top + rect.height * 0.5 - viewportH * 0.5)

        const uniforms = card.mesh.material.uniforms
        uniforms.uCardCenter.value.set(centerX, centerY)
        uniforms.uCardSize.value.set(rect.width, rect.height)
        uniforms.uBend.value = smoothVelocity
        uniforms.uTime.value = timeSeconds
        uniforms.uMouse.value.copy(card.mouseUv)
        uniforms.uRippleAlpha.value = card.rippleAlpha
      }

      renderer.render(scene, camera)
    }

    let unsubscribeFrame: () => void
    if (registerScrollFrame) {
      unsubscribeFrame = registerScrollFrame(renderFrame)
    } else {
      let rafId = 0
      const loop = (now: number) => {
        renderFrame(now)
        rafId = window.requestAnimationFrame(loop)
      }
      rafId = window.requestAnimationFrame(loop)
      unsubscribeFrame = () => window.cancelAnimationFrame(rafId)
    }

    return () => {
      unsubscribeFrame()
      window.removeEventListener('resize', onResize)
      pointerMq.removeEventListener('change', onPointerMqChange)
      observer.disconnect()
      for (const fn of cleanups) fn()

      for (const card of cards) {
        card.videoEl?.pause()
        card.texture?.dispose()
        card.mesh.material.dispose()
      }
      currentGeo.dispose()
      pillTex.dispose()
      fallbackTex.dispose()
      renderer.dispose()
      setReadyIds(new Set())
    }
  }, [webglActive, registerScrollFrame])

  return (
    <section
      id="project"
      className="relative bg-page pt-projects-top pb-8xl dark:bg-page-dark"
    >
      {/* Single full-screen transparent WebGL layer for all card meshes */}
      {webglActive && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 h-full w-full"
        />
      )}

      {/* Generous side inset keeps room for 20% flare without horizontal scrollbars */}
      <div className="mx-auto w-full max-w-[1200px] px-[9vw] md:px-[9.5vw]">
        <header className="mx-auto max-w-[600px] text-center">
          <h2 className="font-display text-section uppercase text-ink dark:text-on-dark">
            Project Works.
          </h2>
          <p className="mx-auto mt-4 text-subtitle text-muted dark:text-on-dark/70">
            Selected builds across AI systems, interactive interfaces, and
            full-stack products engineered from concept to production.
          </p>
        </header>

        <div className="mt-projects-lead grid grid-cols-1 gap-y-[16vh] md:grid-cols-2 md:gap-x-[9vw] md:gap-y-[20vh]">
          {projects.map((project, index) => {
            const href = project.deployment ?? project.github
            const isLoaded = webglActive && readyIds.has(project.id)
            const aspectClass =
              project.aspect === 'portrait' ? 'aspect-[4/5]' : 'aspect-[16/10]'

            return (
              <article
                key={project.id}
                className={`flex flex-col ${STAGGER_CLASSES[index % STAGGER_CLASSES.length]}`}
              >
                <a
                  ref={(el) => {
                    cardRefs.current[index] = el
                  }}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open details for ${project.title} — ${project.client}`}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return
                    }
                    e.preventDefault()
                    setActiveProject(project)
                  }}
                  className={`group relative block w-full overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink dark:focus-visible:outline-on-dark ${aspectClass}`}
                >
                  {project.video ? (
                    <video
                      ref={(el) => {
                        videoRefs.current[index] = el
                      }}
                      src={project.video}
                      muted
                      loop
                      playsInline
                      preload="none"
                      aria-label={project.imageAlt || project.title}
                      className={`size-full object-cover transition-opacity duration-200 ${
                        isLoaded ? 'opacity-0' : 'opacity-100'
                      }`}
                    />
                  ) : (
                    <img
                      ref={(el) => {
                        imgRefs.current[index] = el
                      }}
                      src={project.image}
                      alt={project.imageAlt || project.title}
                      loading="lazy"
                      className={`size-full object-cover transition-opacity duration-200 ${
                        isLoaded ? 'opacity-0' : 'opacity-100'
                      }`}
                    />
                  )}

                  {/* Fallback HTML pill shown before WebGL texture ready or under reduced motion */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-[18px] left-[18px] inline-flex h-[36px] items-center rounded-full border border-black/10 bg-white/95 px-4 text-[13px] font-semibold text-black shadow-xs transition-opacity duration-200 ${
                      isLoaded ? 'opacity-0' : 'opacity-100'
                    }`}
                  >
                    View case +
                  </span>
                </a>

                <p
                  ref={(el) => {
                    captionRefs.current[index] = el
                  }}
                  className={`mt-3 text-caption font-medium text-ink transition-all duration-300 ease-out dark:text-on-dark ${
                    webglActive ? 'opacity-0 translate-y-2.5' : 'opacity-100'
                  }`}
                >
                  <span aria-hidden="true" className="mr-1.5 opacity-60">
                    •
                  </span>
                  <span>{project.client}</span>
                  <span className="mx-1.5 opacity-50">—</span>
                  <span>{project.title}</span>
                </p>
              </article>
            )
          })}
        </div>
      </div>

      {activeProject && (
        <ProjectDetail project={activeProject} onClose={closeDetail} />
      )}
    </section>
  )
}

export default Projects
