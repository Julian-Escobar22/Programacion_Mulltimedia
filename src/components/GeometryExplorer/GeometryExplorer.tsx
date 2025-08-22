import { useEffect, useRef, useState, useMemo } from 'react'
import * as THREE from 'three'

export default function GeometryExplorer() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const currentMeshRef = useRef<THREE.Mesh | null>(null)
  const animRef = useRef<number | null>(null)

  // Estados persistentes
  const [wireframe, setWireframe] = useState<boolean>(() => {
    return localStorage.getItem("wireframe") === "true"
  })
  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    return localStorage.getItem("autoRotate") !== "false"
  })

  // Estado para la geometría seleccionada (índice)
  const [selectedGeometry, setSelectedGeometry] = useState<number>(0)

  // Refs espejo
  const wireframeRef = useRef(wireframe)
  const autoRotateRef = useRef(autoRotate)

  // 1. Definimos la lista de geometrías con useMemo
  const geometries = useMemo(() => [
  { label: 'BoxGeometry', create: () => new THREE.BoxGeometry(1.5, 1.5, 1.5) },
  { label: 'SphereGeometry', create: () => new THREE.SphereGeometry(1, 32, 32) },
  { label: 'TorusGeometry', create: () => new THREE.TorusGeometry(1, 0.4, 16, 100) },
  { label: 'ConeGeometry', create: () => new THREE.ConeGeometry(1, 2, 32) },
  { label: 'CylinderGeometry', create: () => new THREE.CylinderGeometry(1, 1, 2, 32) },
  { label: 'TorusKnotGeometry', create: () => new THREE.TorusKnotGeometry(0.8, 0.3, 100, 16) },
  { label: 'OctahedronGeometry', create: () => new THREE.OctahedronGeometry(1) },
  { label: 'DodecahedronGeometry', create: () => new THREE.DodecahedronGeometry(1) }
], []);

  // Sync React -> Ref + localStorage
  useEffect(() => {
    wireframeRef.current = wireframe
    localStorage.setItem("wireframe", String(wireframe))
    console.log("🎨 Wireframe actualizado:", wireframe)
  }, [wireframe])

  useEffect(() => {
    autoRotateRef.current = autoRotate
    localStorage.setItem("autoRotate", String(autoRotate))
    console.log("🔄 AutoRotate actualizado:", autoRotate)
  }, [autoRotate])

  useEffect(() => {
    if (!mountRef.current) return
    console.log("🎬 Inicializando escena...")

    // Escena
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a0a)
    sceneRef.current = scene

    // Cámara
    const { width, height } = mountRef.current.getBoundingClientRect()
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000)
    camera.position.set(3, 2, 4)
    cameraRef.current = camera

    // Renderer (evitar duplicados)
    if (rendererRef.current) {
      rendererRef.current.dispose()
      if (mountRef.current.contains(rendererRef.current.domElement)) {
        mountRef.current.removeChild(rendererRef.current.domElement)
      }
    }
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    rendererRef.current = renderer
    mountRef.current.appendChild(renderer.domElement)

    // Luces (agregar DESPUÉS de limpiar escena)
    const ambient = new THREE.AmbientLight(0xffffff, 0.35)
    const dir = new THREE.DirectionalLight(0xffffff, 0.9)
    dir.position.set(5, 5, 5)
    scene.add(ambient, dir)

    // Geometría seleccionada
    const geometry = geometries[selectedGeometry].create()
    const material = new THREE.MeshPhongMaterial({ color: '#44aa88', wireframe: wireframeRef.current })
    const mesh = new THREE.Mesh(geometry, material)
    currentMeshRef.current = mesh
    scene.add(mesh)

    // Helpers
    const axes = new THREE.AxesHelper(2)
    const grid = new THREE.GridHelper(10, 10, 0x444444, 0x222222)
    scene.add(axes, grid)

    // Animación
    const animate = () => {
      animRef.current = requestAnimationFrame(animate)
      if (autoRotateRef.current && currentMeshRef.current) {
        currentMeshRef.current.rotation.x += 0.01
        currentMeshRef.current.rotation.y += 0.015
      }
      renderer.render(scene, camera)
    }
    animate()

    // Resize
    const handleResize = () => {
      if (!mountRef.current) return
      const rect = mountRef.current.getBoundingClientRect()
      const w = rect.width || 800
      const h = rect.height || 600
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => {
      console.log("🧹 Limpiando escena...")
      window.removeEventListener('resize', handleResize)
      if (animRef.current) cancelAnimationFrame(animRef.current)
      renderer.dispose()
      geometry.dispose()
      material.dispose()
      scene.clear()
    }
  // Volver a crear la escena si cambia la geometría seleccionada
  }, [geometries, selectedGeometry])

  // Wireframe dinámico
  useEffect(() => {
    const mesh = currentMeshRef.current
    if (!mesh) return
    const mat = mesh.material as THREE.MeshPhongMaterial
    mat.wireframe = wireframe
    mat.needsUpdate = true
    console.log("✅ Wireframe aplicado:", wireframe)
  }, [wireframe])

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative', display: 'flex' }}>
      {/* Panel lateral de geometrías */}
      <div style={{
        width: 180, background: '#181818cc', color: '#fff', padding: 12, display: 'flex', flexDirection: 'column', gap: 8
      }}>
        <div style={{ fontWeight: 'bold', marginBottom: 8 }}>Geometrías</div>
        {geometries.map((geo, idx) => (
          <button
            key={geo.label}
            style={{
              background: idx === selectedGeometry ? '#44aa88' : '#222',
              color: '#fff',
              border: 'none',
              padding: '8px 6px',
              borderRadius: 4,
              cursor: 'pointer',
              fontWeight: idx === selectedGeometry ? 'bold' : 'normal'
            }}
            onClick={() => setSelectedGeometry(idx)}
          >
            {geo.label}
          </button>
        ))}
      </div>

      {/* Canvas Three.js */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Controles UI */}
      <div style={{ position: 'absolute', right: 12, top: 12, display: 'grid', gap: 8 }}>
        <button onClick={() => setAutoRotate(!autoRotate)}>
          {autoRotate ? '⏸️ Pausar Rotación' : '▶️ Reanudar Rotación'}
        </button>
        <button onClick={() => setWireframe(!wireframe)}>
          {wireframe ? '🔲 Sólido' : '🔳 Wireframe'}
        </button>
      </div>
    </div>
  )
}