import * as THREE from 'three/webgpu'
import { color, float, Fn, instancedArray, mix, normalWorld, positionGeometry, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { Inputs } from '../../Inputs/Inputs.js'
import { InteractivePoints } from '../../InteractivePoints.js'
import { Area } from './Area.js'
import gsap from 'gsap'
import { MeshDefaultMaterial } from '../../Materials/MeshDefaultMaterial.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export class LandingArea extends Area
{
    constructor(model)
    {
        super(model)

        this.localTime = uniform(0)

        this.setLetters()
        this.setKiosk()
        this.setControls()
        this.setBonfire()
        this.setAchievement()
    }

    setLetters()
    {
        // jp-world: the baked letters spell Bruno's name. Keep their line, pose and material,
        // drop them, and stack voxel letters spelling "JORDAN PEREZ" along the same line.
        const references = this.references.items.get('letters')
        const originals = references
            .map(reference => reference.userData.object.visual.object3D)
            .sort((a, b) => a.position.x - b.position.x)
        let source = null
        originals[0].traverse(child => { if(child.isMesh && !source) source = child })
        const material = source.material
        // Every voxel samples the palette at the original letter's uv, so it gets the same flat color
        const paletteUv = [ source.geometry.attributes.uv.getX(0), source.geometry.attributes.uv.getY(0) ]
        const first = originals[0].position.clone()
        const last = originals[originals.length - 1].position.clone()
        const quaternion = originals[0].quaternion.clone()
        this.removeObjects(/^refLetters/)

        const glyphs = {
            J: ['..###', '...#.', '...#.', '#..#.', '.##..'],
            O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
            R: ['####.', '#...#', '####.', '#..#.', '#...#'],
            D: ['####.', '#...#', '#...#', '#...#', '####.'],
            A: ['.###.', '#...#', '#####', '#...#', '#...#'],
            N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
            P: ['####.', '#...#', '####.', '#....', '#....'],
            E: ['#####', '#....', '####.', '#....', '#####'],
            Z: ['#####', '...#.', '..#..', '.#...', '#####'],
        }
        const cell = { x: 0.17, y: 0.25, z: 0.4 }
        const text = 'JORDAN PEREZ'
        const direction = last.clone().sub(first)
        const start = first.clone().addScaledVector(direction, - 0.05)
        const step = direction.clone().multiplyScalar(1.1 / (text.length - 1))

        for(let i = 0; i < text.length; i++)
        {
            const rows = glyphs[text[i]]
            if(!rows)
                continue

            const boxes = []
            rows.forEach((row, y) => [...row].forEach((pixel, x) =>
            {
                if(pixel !== '#')
                    return
                const box = new THREE.BoxGeometry(cell.x, cell.y, cell.z)
                box.translate((x - 2) * cell.x, (4 - y) * cell.y + cell.y * 0.5, 0)
                for(let v = 0; v < box.attributes.uv.count; v++)
                    box.attributes.uv.setXY(v, ...paletteUv)
                boxes.push(box)
            }))
            const mesh = new THREE.Mesh(mergeGeometries(boxes), material)
            const position = start.clone().addScaledVector(step, i)
            mesh.position.copy(position)
            mesh.quaternion.copy(quaternion)

            this.game.objects.add(
                { model: mesh, updateMaterials: false },
                {
                    type: 'dynamic',
                    position,
                    rotation: quaternion,
                    mass: 0.2,
                    sleeping: true,
                    contactThreshold: 5,
                    onCollision: (force, position) =>
                    {
                        this.game.audio.groups.get('hitBrick').playRandomNext(force, position)
                    },
                    colliders: [ { shape: 'cuboid', parameters: [ cell.x * 2.5, cell.y * 2.5, cell.z * 0.5 ], position: { x: 0, y: cell.y * 2.5, z: 0 }, category: 'object' } ],
                }
            )
        }
    }

    setKiosk()
    {
        // Interactive point
        const interactivePoint = this.game.interactivePoints.create(
            this.references.items.get('kioskInteractivePoint')[0].position,
            'Map',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.inputs.interactiveButtons.clearItems()
                this.game.modals.open('map')
                // interactivePoint.hide()
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )

        // this.game.map.items.get('map').events.on('close', () =>
        // {
        //     interactivePoint.show()
        // })
    }

    setControls()
    {
        // Interactive point
        const interactivePoint = this.game.interactivePoints.create(
            this.references.items.get('controlsInteractivePoint')[0].position,
            'Controls',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.inputs.interactiveButtons.clearItems()
                this.game.menu.open('controls')
                interactivePoint.hide()
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )

        // Menu instance
        const menuInstance = this.game.menu.items.get('controls')

        menuInstance.events.on('close', () =>
        {
            interactivePoint.show()
        })

        menuInstance.events.on('open', () =>
        {
            if(this.game.inputs.mode === Inputs.MODE_GAMEPAD)
                menuInstance.tabs.goTo('gamepad')
            else if(this.game.inputs.mode === Inputs.MODE_MOUSEKEYBOARD)
                menuInstance.tabs.goTo('mouse-keyboard')
            else if(this.game.inputs.mode === Inputs.MODE_TOUCH)
                menuInstance.tabs.goTo('touch')
        })
    }

    setBonfire()
    {
        const position = this.references.items.get('bonfireHashes')[0].position

        // Particles
        let particles = null
        {
            const emissiveMaterial = this.game.materials.getFromName('emissiveOrangeRadialGradient')
    
            const count = 30
            const elevation = uniform(5)
            const positions = new Float32Array(count * 3)
            const scales = new Float32Array(count)
    
    
            for(let i = 0; i < count; i++)
            {
                const i3 = i * 3
    
                const angle = Math.PI * 2 * Math.random()
                const radius = Math.pow(Math.random(), 1.5) * 1
                positions[i3 + 0] = Math.cos(angle) * radius
                positions[i3 + 1] = Math.random()
                positions[i3 + 2] = Math.sin(angle) * radius
    
                scales[i] = 0.02 + Math.random() * 0.06
            }
            
            const positionAttribute = instancedArray(positions, 'vec3').toAttribute()
            const scaleAttribute = instancedArray(scales, 'float').toAttribute()
    
            const material = new THREE.SpriteNodeMaterial()
            material.outputNode = emissiveMaterial.outputNode
    
            const progress = float(0).toVar()
    
            material.positionNode = Fn(() =>
            {
                const newPosition = positionAttribute.toVar()
                progress.assign(newPosition.y.add(this.localTime.mul(newPosition.y)).fract())
    
                newPosition.y.assign(progress.mul(elevation))
                newPosition.xz.addAssign(this.game.wind.direction.mul(progress))
    
                const progressHide = step(0.8, progress).mul(100)
                newPosition.y.addAssign(progressHide)
                
                return newPosition
            })()
            material.scaleNode = Fn(() =>
            {
                const progressScale = progress.remapClamp(0.5, 1, 1, 0)
                return scaleAttribute.mul(progressScale)
            })()
    
            const geometry = new THREE.CircleGeometry(0.5, 8)
    
            particles = new THREE.Mesh(geometry, material)
            particles.visible = false
            particles.position.copy(position)
            particles.count = count
            this.game.scene.add(particles)
        }

        // Hashes
        {
            const alphaNode = Fn(() =>
            {
                const baseUv = uv(1)
                const distanceToCenter = baseUv.sub(0.5).length()
    
                const voronoi = texture(
                    this.game.noises.voronoi,
                    baseUv
                ).g
    
                voronoi.subAssign(distanceToCenter.remap(0, 0.5, 0.3, 0))
    
                return voronoi
            })()
    
            const material = new MeshDefaultMaterial({
                colorNode: color(0x6F6A87),
                alphaNode: alphaNode,
                hasWater: false,
                hasLightBounce: false
            })
    
            const mesh = this.references.items.get('bonfireHashes')[0]
            mesh.material = material
        }

        // Burn
        const burn = this.references.items.get('bonfireBurn')[0]
        burn.visible = false

        // Interactive point
        this.game.interactivePoints.create(
            this.references.items.get('bonfireInteractivePoint')[0].position,
            'Res(e)t',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.reset()

                gsap.delayedCall(2, () =>
                {
                    // Bonfire
                    particles.visible = true
                    burn.visible = true
                    this.game.ticker.wait(2, () =>
                    {
                        particles.geometry.boundingSphere.center.y = 2
                        particles.geometry.boundingSphere.radius = 2
                    })

                    // Sound
                    this.game.audio.groups.get('campfire').items[0].positions.push(position)
                })
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )
    }

    setAchievement()
    {
        this.events.on('boundingIn', () =>
        {
            this.game.achievements.setProgress('areas', 'landing')
        })
        this.events.on('boundingOut', () =>
        {
            this.game.achievements.setProgress('landingLeave', 1)
        })
    }

    update()
    {
        this.localTime.value += this.game.ticker.deltaScaled * 0.1
    }
}