import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function ChessboardBackground() {
    const containerRef = useRef(null)

    useEffect(() => {
        const container = containerRef.current
        if (!container) return

        // 1. Scene, Camera, Renderer
        const scene = new THREE.Scene()

        const camera = new THREE.PerspectiveCamera(
            60,
            container.clientWidth / container.clientHeight,
            0.1,
            1000
        )
        camera.position.set(0, 0, 13)

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
        renderer.setSize(container.clientWidth, container.clientHeight)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        container.appendChild(renderer.domElement)

        // 2. Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
        scene.add(ambientLight)

        const blueLight = new THREE.PointLight(0x38bdf8, 5, 35)
        blueLight.position.set(0, 0, 10)
        scene.add(blueLight)

        const purpleLight = new THREE.PointLight(0x818cf8, 4, 30)
        purpleLight.position.set(-8, 6, 8)
        scene.add(purpleLight)

        // 3. Create 3D Chessboard Wall Grid
        const gridGroup = new THREE.Group()
        scene.add(gridGroup)

        const rows = 12
        const cols = 16
        const tileSize = 1.25
        const gap = 0.12
        const tiles = []

        const darkMaterial = new THREE.MeshStandardMaterial({
            color: 0x03071a,
            roughness: 0.2,
            metalness: 0.9,
        })

        const lightMaterial = new THREE.MeshStandardMaterial({
            color: 0x0c1a3a,
            roughness: 0.1,
            metalness: 0.75,
            emissive: 0x0369a1,
            emissiveIntensity: 0.18
        })

        const tileGeometry = new THREE.BoxGeometry(tileSize, tileSize, 0.25)

        const offsetX = ((cols - 1) * (tileSize + gap)) / 2
        const offsetY = ((rows - 1) * (tileSize + gap)) / 2

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const isEven = (r + c) % 2 === 0
                const mat = isEven ? lightMaterial.clone() : darkMaterial.clone()
                const mesh = new THREE.Mesh(tileGeometry, mat)

                const posX = c * (tileSize + gap) - offsetX
                const posY = r * (tileSize + gap) - offsetY

                mesh.position.set(posX, posY, 0)
                mesh.userData = {
                    initialX: posX,
                    initialY: posY,
                    initialZ: 0,
                    row: r,
                    col: c,
                    isEven
                }

                gridGroup.add(mesh)
                tiles.push(mesh)
            }
        }

        // Tilt grid slightly for dynamic 3D perspective wall view
        gridGroup.rotation.x = 0.25
        gridGroup.rotation.y = -0.15

        // Mouse Interactivity
        let mouseX = 0
        let mouseY = 0
        let targetX = 0
        let targetY = 0

        const handleMouseMove = (event) => {
            mouseX = (event.clientX / window.innerWidth - 0.5) * 2
            mouseY = (event.clientY / window.innerHeight - 0.5) * 2
        }

        window.addEventListener('mousemove', handleMouseMove)

        // Handle Resize
        const handleResize = () => {
            if (!container) return
            camera.aspect = container.clientWidth / container.clientHeight
            camera.updateProjectionMatrix()
            renderer.setSize(container.clientWidth, container.clientHeight)
        }

        window.addEventListener('resize', handleResize)

        // Animation Loop
        let animationFrameId
        const clock = new THREE.Clock()

        const animate = () => {
            animationFrameId = requestAnimationFrame(animate)

            const elapsedTime = clock.getElapsedTime()

            // Smooth mouse tilt
            targetX += (mouseX - targetX) * 0.04
            targetY += (mouseY - targetY) * 0.04
            gridGroup.rotation.y = -0.15 + targetX * 0.18
            gridGroup.rotation.x = 0.25 - targetY * 0.12

            // Dynamic Point lights position
            blueLight.position.x = Math.sin(elapsedTime * 0.7) * 9
            blueLight.position.y = Math.cos(elapsedTime * 0.5) * 7

            // 3D Wave motion across chessboard tiles
            tiles.forEach((tile) => {
                const { row, col, isEven } = tile.userData
                const dist = Math.sqrt(row * row + col * col)
                const wave = Math.sin(elapsedTime * 2.2 + dist * 0.45) * 0.4
                tile.position.z = wave

                // Micro rotation effect on wave height
                tile.rotation.z = wave * 0.08

                // Pulsating glow on light tiles
                if (isEven && tile.material.emissiveIntensity !== undefined) {
                    tile.material.emissiveIntensity = 0.2 + Math.sin(elapsedTime * 3 + row + col) * 0.12
                }
            })

            renderer.render(scene, camera)
        }

        animate()

        // Cleanup
        return () => {
            cancelAnimationFrame(animationFrameId)
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('resize', handleResize)
            if (container.contains(renderer.domElement)) {
                container.removeChild(renderer.domElement)
            }
            renderer.dispose()
        }
    }, [])

    return (
        <div
            ref={containerRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-0 overflow-hidden opacity-75"
        />
    )
}
