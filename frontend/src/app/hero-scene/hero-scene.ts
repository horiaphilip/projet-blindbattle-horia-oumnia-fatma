import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';
import type * as Three from 'three';

const ORB_VERTEX = `
  uniform float uTime;
  uniform float uBeat;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vWave;
  void main() {
    vec3 p = position;
    float wave = sin(p.x * 3.0 + uTime * 1.7) * sin(p.y * 4.0 + uTime * 1.3) * sin(p.z * 3.5 + uTime);
    vWave = wave;
    p += normal * (wave * 0.09 + uBeat * 0.07);
    vec4 world = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-world.xyz);
    gl_Position = projectionMatrix * world;
  }
`;

const ORB_FRAGMENT = `
  uniform float uTime;
  uniform float uBeat;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vWave;
  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.2);
    vec3 pink = vec3(1.0, 0.18, 0.7);
    vec3 cyan = vec3(0.13, 0.9, 1.0);
    vec3 violet = vec3(0.55, 0.25, 1.0);
    vec3 color = mix(violet, pink, smoothstep(-0.4, 0.6, vWave + sin(uTime * 0.6) * 0.3));
    color = mix(color, cyan, rim);
    float alpha = 0.08 + rim * 0.85 + uBeat * 0.15;
    gl_FragColor = vec4(color * (0.8 + rim * 1.6 + uBeat * 0.6), alpha);
  }
`;

@Component({
  selector: 'app-hero-scene',
  template: '<canvas #canvas></canvas>',
  styleUrl: './hero-scene.scss',
})
export class HeroScene implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;

  private readonly zone = inject(NgZone);
  private frame = 0;
  private destroyed = false;
  private cleanup: (() => void) | null = null;

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => this.start());
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frame);
    this.cleanup?.();
  }

  private async start(): Promise<void> {
    const THREE = await import('three');
    if (this.destroyed) {
      return;
    }
    const canvas = this.canvas.nativeElement;
    let renderer: Three.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a0614, 20, 60);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.set(0, 1.4, 9);

    const orbUniforms = { uTime: { value: 0 }, uBeat: { value: 0 } };
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.7, 48),
      new THREE.ShaderMaterial({
        uniforms: orbUniforms,
        vertexShader: ORB_VERTEX,
        fragmentShader: ORB_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 1.9, 0);
    orbGroup.add(orb);

    const glow = this.glowTexture(THREE);
    const core = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: 0xffe6fa,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    core.scale.set(2.8, 2.8, 1);
    orbGroup.add(core);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: 0xc040ff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(10, 10, 1);
    orbGroup.add(halo);

    const bars: Three.Mesh[] = [];
    const ring = new THREE.Group();
    const barCount = 72;
    const palette = [0xff2fb3, 0xa64dff, 0x22e6ff, 0xffe347];
    for (let i = 0; i < barCount; i++) {
      const angle = (i / barCount) * Math.PI * 2;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 1, 0.035),
        new THREE.MeshBasicMaterial({
          color: palette[Math.floor((i / barCount) * palette.length)],
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
        }),
      );
      bar.position.set(Math.cos(angle) * 2.6, Math.sin(angle) * 2.6, 0);
      bar.rotation.z = angle - Math.PI / 2;
      ring.add(bar);
      bars.push(bar);
    }
    orbGroup.add(ring);
    scene.add(orbGroup);

    const grid = new THREE.GridHelper(80, 60, 0xff2fb3, 0x6a2bd9);
    const gridMaterial = grid.material as Three.Material;
    gridMaterial.transparent = true;
    gridMaterial.opacity = 0.3;
    grid.position.y = -1.2;
    scene.add(grid);

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshBasicMaterial({ color: 0x12062a, transparent: true, opacity: 0.6 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.22;
    scene.add(water);

    const reflection = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: 0xa64dff,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    reflection.scale.set(7, 1.6, 1);
    reflection.position.set(0, -1.1, 0.5);
    scene.add(reflection);

    const horizon = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: 0xff2fb3,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    horizon.scale.set(90, 14, 1);
    horizon.position.set(0, 0, -30);
    scene.add(horizon);

    scene.add(this.mountains(THREE, -22, 3.6, 0x24104a, 0xff2fb3, 1));
    scene.add(this.mountains(THREE, -16, 2.2, 0x10062a, 0x22e6ff, 2));

    const particleCount = 900;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const tint = new THREE.Color();
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = Math.random() * 14 - 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 24 - 4;
      tint.setHex(palette[i % palette.length]);
      colors.set([tint.r, tint.g, tint.b], i * 3);
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        size: 0.16,
        map: glow,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    scene.add(particles);

    const pointer = { x: 0, y: 0 };
    const onPointer = (event: PointerEvent) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onPointer);

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) {
        return;
      }
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const narrow = camera.aspect < 1;
      camera.position.z = narrow ? 13 : camera.aspect < 1.45 ? 11 : 9;
      orbGroup.position.set(narrow ? 0 : 3, narrow ? 4.8 : 1.9, 0);
      orbGroup.scale.setScalar(narrow ? 0.7 : 0.95);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();

    const render = () => {
      const time = clock.getElapsedTime();
      const beatPhase = (time * 2) % 1;
      const beat = Math.pow(1 - beatPhase, 4);

      orbUniforms.uTime.value = time;
      orbUniforms.uBeat.value = beat;
      orb.rotation.y = time * 0.25;
      orb.rotation.x = time * 0.1;
      core.scale.setScalar(1 + beat * 0.15);
      halo.material.opacity = 0.55 + beat * 0.45;
      ring.rotation.z = -time * 0.15;

      bars.forEach((bar, i) => {
        const level =
          0.25 +
          Math.abs(Math.sin(time * 3 + i * 0.45)) * 0.6 +
          Math.abs(Math.sin(time * 1.3 + i * 1.7)) * 0.5 +
          beat * 0.8;
        bar.scale.y = level * 0.55;
        bar.position.setLength(2.3 + level * 0.28);
      });

      grid.position.z = (time * 2) % (80 / 60);

      const array = particleGeometry.attributes['position'].array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        array[i * 3 + 1] += 0.004 + (i % 5) * 0.001;
        if (array[i * 3 + 1] > 13) {
          array[i * 3 + 1] = -1;
        }
      }
      particleGeometry.attributes['position'].needsUpdate = true;

      camera.position.x += (pointer.x * 1.6 - camera.position.x) * 0.04;
      camera.position.y += (1.4 - pointer.y * 0.8 - camera.position.y) * 0.04;
      camera.lookAt(0, 1.2, 0);

      renderer.render(scene, camera);
      if (!still && !this.destroyed) {
        this.frame = requestAnimationFrame(render);
      }
    };
    render();

    this.cleanup = () => {
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((object) => {
        const mesh = object as Three.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as Three.Material | undefined;
        material?.dispose();
      });
      renderer.dispose();
    };
  }

  private glowTexture(THREE: typeof Three): Three.Texture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d')!;
    const gradient = context.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
    gradient.addColorStop(0.25, 'rgba(255,255,255,0.35)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }

  private mountains(
    THREE: typeof Three,
    z: number,
    height: number,
    fill: number,
    edge: number,
    seed: number,
  ): Three.Group {
    const shape = new THREE.Shape();
    const width = 70;
    const steps = 40;
    shape.moveTo(-width / 2, 0);
    const outline: Three.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = -width / 2 + (i / steps) * width;
      const y =
        height *
        (0.35 +
          0.4 * Math.abs(Math.sin(i * 0.7 * seed + seed)) +
          0.25 * Math.abs(Math.sin(i * 1.9 + seed * 3)));
      shape.lineTo(x, y);
      outline.push(new THREE.Vector3(x, y, 0.01));
    }
    shape.lineTo(width / 2, 0);
    const group = new THREE.Group();
    group.add(
      new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: fill })),
    );
    group.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(outline),
        new THREE.LineBasicMaterial({ color: edge, transparent: true, opacity: 0.8 }),
      ),
    );
    group.position.set(0, -1.2, z);
    return group;
  }
}
