// Hero 3D scene: a slowly turning point-cloud network that follows the pointer.
// Rules from design-system/logesh-v-portfolio/MASTER.md (Motion & 3D).
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  NormalBlending,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
  WireframeGeometry,
} from 'three';

const NODE_COUNT = { small: 420, large: 900 };
const RADIUS = 1.6;
const LINK_DISTANCE = 0.34;
const MAX_LINKS_PER_NODE = 3;

// Points spread evenly over a sphere, pushed in and out a little so it reads as a cloud, not a ball.
function fibonacciSphere(count: number) {
  const positions = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    const jitter = RADIUS * (0.86 + Math.random() * 0.24);
    positions.set([Math.cos(theta) * r * jitter, y * jitter, Math.sin(theta) * r * jitter], i * 3);
  }
  return positions;
}

// Join each node to its nearest neighbours. Runs once at start-up.
function linkNodes(positions: Float32Array) {
  const count = positions.length / 3;
  const segments: number[] = [];
  const maxSq = LINK_DISTANCE * LINK_DISTANCE;
  for (let i = 0; i < count; i++) {
    let links = 0;
    for (let j = i + 1; j < count && links < MAX_LINKS_PER_NODE; j++) {
      const dx = positions[i * 3] - positions[j * 3];
      const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
      const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
      if (dx * dx + dy * dy + dz * dz < maxSq) {
        segments.push(...positions.subarray(i * 3, i * 3 + 3), ...positions.subarray(j * 3, j * 3 + 3));
        links++;
      }
    }
  }
  return new Float32Array(segments);
}

// Soft round sprite so points aren't drawn as squares.
function dotTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

export function mountHeroScene(container: HTMLElement) {
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 767px)').matches;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    // No WebGL: leave the hero as plain text.
    container.remove();
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.set(0, 0, 6.6);

  const group = new Group();
  scene.add(group);

  const positions = fibonacciSphere(small ? NODE_COUNT.small : NODE_COUNT.large);

  const pointGeometry = new BufferGeometry();
  pointGeometry.setAttribute('position', new BufferAttribute(positions, 3));
  const sprite = dotTexture();
  const pointMaterial = new PointsMaterial({
    size: small ? 0.05 : 0.042,
    map: sprite,
    transparent: true,
    depthWrite: false,
    sizeAttenuation: true,
  });
  group.add(new Points(pointGeometry, pointMaterial));

  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute('position', new BufferAttribute(linkNodes(positions), 3));
  const lineMaterial = new LineBasicMaterial({ transparent: true, depthWrite: false });
  group.add(new LineSegments(lineGeometry, lineMaterial));

  // Faint inner shell for depth.
  const shellSource = new IcosahedronGeometry(RADIUS * 0.55, 1);
  const shellGeometry = new WireframeGeometry(shellSource);
  shellSource.dispose();
  const shellMaterial = new LineBasicMaterial({ transparent: true, depthWrite: false });
  const shell = new LineSegments(shellGeometry, shellMaterial);
  group.add(shell);

  // Colours come from the CSS tokens so the scene matches the theme.
  const applyTheme = () => {
    const styles = getComputedStyle(root);
    const accent = new Color(styles.getPropertyValue('--accent').trim());
    const fg = new Color(styles.getPropertyValue('--foreground').trim());
    const dark = root.classList.contains('dark');
    pointMaterial.color = accent;
    pointMaterial.opacity = dark ? 0.95 : 0.85;
    pointMaterial.blending = dark ? AdditiveBlending : NormalBlending;
    lineMaterial.color = accent;
    lineMaterial.opacity = dark ? 0.22 : 0.18;
    shellMaterial.color = fg;
    shellMaterial.opacity = dark ? 0.08 : 0.07;
    for (const m of [pointMaterial, lineMaterial, shellMaterial]) m.needsUpdate = true;
  };
  applyTheme();
  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reducedMotion) render();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  // Pointer parallax, eased so it never snaps.
  const pointer = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  const onPointerMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  const render = () => renderer.render(scene, camera);

  let frame = 0;
  let running = false;
  let last = performance.now();
  let intro = 0;

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    // Intro: grow in over ~1.4s with an expo-out curve.
    intro = Math.min(intro + dt / 1.4, 1);
    const eased = 1 - Math.pow(2, -10 * intro);
    group.scale.setScalar(0.72 + 0.28 * eased);

    tilt.x += (pointer.y * 0.35 - tilt.x) * Math.min(dt * 3, 1);
    tilt.y += (pointer.x * 0.5 - tilt.y) * Math.min(dt * 3, 1);
    group.rotation.y += dt * 0.09;
    group.rotation.x = tilt.x;
    group.position.x = tilt.y * 0.25;
    shell.rotation.y -= dt * 0.18;
    shell.rotation.z += dt * 0.05;

    render();
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running || reducedMotion) return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(frame);
  };

  // Only animate while the hero is on screen and the tab is visible.
  let inView = true;
  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    inView && !document.hidden ? start() : stop();
  });
  viewObserver.observe(container);
  const onVisibility = () => (document.hidden || !inView ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  if (reducedMotion) {
    // One still frame, slightly turned so it reads as 3D.
    group.rotation.set(0.25, 0.6, 0);
    render();
  } else {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    start();
  }
  container.classList.add('is-ready');

  return () => {
    stop();
    viewObserver.disconnect();
    resizeObserver.disconnect();
    themeObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pointermove', onPointerMove);
    for (const g of [pointGeometry, lineGeometry, shellGeometry]) g.dispose();
    for (const m of [pointMaterial, lineMaterial, shellMaterial]) m.dispose();
    sprite.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
