import { Html, Stars, useTexture } from '@react-three/drei'
import { useLoader, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export const radius = 2.5
export const asset = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`

export function globePoint(lon: number, lat: number, distance = radius) {
  const phi = THREE.MathUtils.degToRad(lat)
  const lambda = THREE.MathUtils.degToRad(lon)
  return new THREE.Vector3(
    distance * Math.cos(phi) * Math.cos(lambda),
    distance * Math.sin(phi),
    -distance * Math.cos(phi) * Math.sin(lambda),
  )
}

export const incidents2025 = { malaysia: 1639, sarawak: 558 } as const

type Ring = [number, number][]
export interface GlobeHighlights {
  opacity: number
  labelOpacity: number
  countryOpacity: number
  progress: number
}

interface Boundaries {
  features: {
    properties: { shapeName: string }
    geometry: { type: 'Polygon'; coordinates: Ring[] } | { type: 'MultiPolygon'; coordinates: Ring[][] }
  }[]
}

function useBoundaryMap(file: string): Boundaries {
  const json = useLoader(THREE.FileLoader, asset(file))
  return useMemo(() => JSON.parse(String(json)) as Boundaries, [json])
}

// Local equirectangular inset spanning 98–121° E and 0–8° N.
function boundaryOverlay(regions: { geometry: Boundaries['features'][number]['geometry']; color: string }[]) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 768
  const ctx = canvas.getContext('2d')!
  for (const { geometry, color } of regions) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    ctx.lineJoin = 'round'
    for (const polygon of polygons) {
      ctx.beginPath()
      for (const ring of polygon) {
        ring.forEach(([lon, lat], i) => {
          const x = (lon - 98) / 23 * canvas.width
          const y = (8 - lat) / 8 * canvas.height
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.closePath()
      }
      ctx.globalAlpha = 0.53
      ctx.fill('evenodd')
      ctx.globalAlpha = 1
      ctx.stroke()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.premultiplyAlpha = false
  return texture
}

export const formatCount = new Intl.NumberFormat('en-MY')

// Shared georeferencing keeps the orbital scan and Slide 1 boundary identical.
export function useSarawakTexture(){
  const states = useBoundaryMap('states.json')
  return useMemo(() => boundaryOverlay([{
    geometry: states.features.find(feature => feature.properties.shapeName === 'Sarawak')!.geometry,
    color: '#6cf9db',
  }]), [states])
}

export function Globe({ highlights }: { highlights: GlobeHighlights }) {
  const earthMaterial = useRef<THREE.ShaderMaterial>(null!)
  const count = useRef<HTMLElement>(null)
  const marker = useRef<HTMLDivElement>(null)
  const [earth, region] = useTexture([asset('earth-blue-marble.webp'), asset('southeast-asia.webp')])
  const inset = useSarawakTexture()
  const malaysia = useBoundaryMap('malaysia.json')
  const nationalInset = useMemo(() => boundaryOverlay(malaysia.features.map(({ geometry }) => ({
    geometry, color: '#6cf9db',
  }))), [malaysia])
  const earthUniforms = useMemo(() => ({
    map: { value: earth },
    regionalMap: { value: region },
    stateMap: { value: inset },
    stateOpacity: { value: 0 },
    nationalMap: { value: nationalInset },
    countryOpacity: { value: 0 },
    sun: { value: globePoint(92, 29, 1) },
  }), [earth, region, inset, nationalInset])
  useFrame(() => {
    earthMaterial.current.uniforms.stateOpacity.value = highlights.opacity
    earthMaterial.current.uniforms.countryOpacity.value = highlights.countryOpacity
    if (count.current && highlights.opacity > 0) {
      const number = formatCount.format(Math.round(highlights.progress * incidents2025.sarawak))
      if (count.current.textContent !== number) count.current.textContent = number
    }
    if (marker.current) marker.current.style.opacity = String(highlights.opacity * highlights.labelOpacity)
  })
  return <>
    <Stars radius={84} depth={18} count={1550} factor={2.5} saturation={0.24} fade speed={0} />
    <mesh>
      <sphereGeometry args={[radius, 192, 128]} />
      <shaderMaterial ref={earthMaterial} uniforms={earthUniforms}
        vertexShader={`
          varying vec3 worldNormal;
          varying vec3 surface;
          varying vec2 tex;
          void main() {
            worldNormal = normalize(normal);
            surface = position;
            tex = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `}
        fragmentShader={`
          uniform sampler2D map;
          uniform sampler2D regionalMap;
          uniform sampler2D stateMap;
          uniform float stateOpacity;
          uniform sampler2D nationalMap;
          uniform float countryOpacity;
          uniform vec3 sun;
          varying vec3 worldNormal;
          varying vec3 surface;
          varying vec2 tex;
          void main() {
            vec3 n = normalize(worldNormal);
            vec2 lonLat = tex * vec2(360., 180.) - vec2(180., 90.);
            vec2 regionalUv = (lonLat - vec2(76., -22.)) / vec2(68., 56.);
            vec2 edge = min(regionalUv, 1. - regionalUv);
            float coverage = smoothstep(0., .12, min(edge.x, edge.y));
            float detail = coverage * (1. - smoothstep(7.4, 8.55, length(cameraPosition)));
            vec3 base = pow(mix(texture2D(map, tex).rgb, texture2D(regionalMap, regionalUv).rgb, detail), vec3(2.2));
            float light = .22 + .89 * smoothstep(-.45,.84,dot(n,sun));
            float rim = pow(1. - max(0.,dot(n,normalize(cameraPosition-surface))), 4.);
            vec2 stateUv = (lonLat - vec2(98., 0.)) / vec2(23., 8.);
            vec4 overlay = texture2D(stateMap, stateUv);
            vec4 country = texture2D(nationalMap, stateUv);
            vec2 stateEdge = min(stateUv, 1. - stateUv);
            float insetMask = step(0., min(stateEdge.x, stateEdge.y));
            vec3 terrain = base * light + vec3(.008,.17,.28) * rim;
            terrain = mix(terrain, pow(country.rgb, vec3(2.2)), country.a * countryOpacity * insetMask);
            gl_FragColor = vec4(mix(terrain, pow(overlay.rgb, vec3(2.2)), overlay.a * stateOpacity * insetMask), 1.);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
    <mesh>
      <sphereGeometry args={[2.56, 96, 64]} />
      <shaderMaterial side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec3 n;
          varying vec3 surface;
          void main() {
            n = normal;
            surface = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `}
        fragmentShader={`
          varying vec3 n;
          varying vec3 surface;
          void main() {
            float rim = pow(1. - abs(dot(normalize(n), normalize(cameraPosition-surface))), 5.);
            gl_FragColor = vec4(.07,.42,.78,rim * .57);
          }
        `}
      />
    </mesh>
    <Html position={globePoint(113.32, 2.48, 2.501)} style={{ pointerEvents: 'none' }}>
      <div ref={marker} className="state-marker" style={{ opacity: 0 }}>
        <span className="state-label">Sarawak <strong ref={count}>{incidents2025.sarawak}</strong></span>
      </div>
    </Html>
  </>
}
