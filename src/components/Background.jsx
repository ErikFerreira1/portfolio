import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import './Background.css';

const PlanetBackground = ({ onReady, onError }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    let cleanup = () => {};

    async function setup() {
      // Load the pinned, local Three.js build after the page's content.
      const THREE = await import(/* @vite-ignore */ `${import.meta.env.BASE_URL}vendor/three/three.module.min.js`);
      if (disposed) return;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
      } catch {
        onError();
        return;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const compact = window.matchMedia('(max-width: 767px), (pointer: coarse) and (max-width: 1024px)').matches;
      renderer.shadowMap.enabled = !compact;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // Saturn's silhouette is static; cache its shadows between resizes.
      renderer.shadowMap.autoUpdate = false;
      const scene = new THREE.Scene();
      const planets = new THREE.Group();
      scene.add(planets);
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
      camera.position.z = 20;
      scene.add(new THREE.AmbientLight(0x9faec8, 0.65));
      const sunlight = new THREE.DirectionalLight(0xffeed8, 2.3);
      sunlight.position.set(-8, 5, 8);
      sunlight.castShadow = true;
      sunlight.shadow.mapSize.set(512, 512);
      Object.assign(sunlight.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.1, far: 30 });
      sunlight.shadow.bias = -0.0003;
      sunlight.shadow.normalBias = 0.015;
      planets.add(sunlight.target);
      planets.add(sunlight);

      const textures = [];
      const bodies = [];
      const manager = new THREE.LoadingManager();
      const loader = new THREE.TextureLoader(manager);
      const sphere = new THREE.SphereGeometry(1, compact ? 32 : 48, compact ? 20 : 32);
      let frame = 0;
      let lastTime = 0;
      let running = false;
      let lost = false;
      let targetFPS = compact ? 20 : 24;
      let slowFrames = 0;

      function render() {
        if (!disposed && !lost) renderer.render(scene, camera);
      }

      function planet(name, tilt, speed, phase) {
        const group = new THREE.Group();
        group.rotation.z = tilt;
        const material = new THREE.MeshStandardMaterial({ color: 0x938776, roughness: 1 });
        const mesh = new THREE.Mesh(sphere, material);
        mesh.rotation.y = phase;
        group.add(mesh);
        planets.add(group);
        bodies.push({ group, mesh, speed });
        const texture = loader.load(`${import.meta.env.BASE_URL}textures/planets/${name}.webp`, loaded => {
          if (disposed) { loaded.dispose(); return; }
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          material.map = loaded;
          material.color.set(0xffffff);
          material.needsUpdate = true;
          renderer.shadowMap.needsUpdate = true;
          render();
        });
        textures.push(texture);
        return group;
      }

      const mars = planet('mars', 0.43, 0.24, 2.7);
      const jupiter = planet('jupiter', -0.12, 0.07, 3.8);
      const saturn = planet('saturn', 0.32, 0.10, 0.9);

      saturn.rotation.x = 0.42;
      saturn.children[0].scale.y = 0.9;
      saturn.children[0].castShadow = true;
      saturn.children[0].receiveShadow = true;

      // The rings share the planet's equator, with real radial color/alpha bands.
      const ringTexture = loader.load(`${import.meta.env.BASE_URL}textures/planets/saturn-ring.webp`, loaded => {
        if (disposed) { loaded.dispose(); return; }
        renderer.shadowMap.needsUpdate = true;
        render();
      });
      ringTexture.colorSpace = THREE.SRGBColorSpace;
      textures.push(ringTexture);
      const ringGeometry = new THREE.RingGeometry(1.18, 2.28, compact ? 80 : 160);
      const position = ringGeometry.attributes.position;
      const uv = ringGeometry.attributes.uv;
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, (Math.hypot(position.getX(i), position.getY(i)) - 1.18) / 1.10, 0.5);
      }
      const rings = new THREE.Mesh(ringGeometry, new THREE.MeshStandardMaterial({
        map: ringTexture, side: THREE.DoubleSide, transparent: true, alphaTest: 0.08,
        depthWrite: false, roughness: 1, metalness: 0,
      }));
      rings.rotation.x = -Math.PI / 2;
      rings.castShadow = true;
      rings.receiveShadow = true;
      saturn.add(rings);

      const starPositions = new Float32Array(260 * 3);
      let seed = 2026;
      function random() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      for (let i = 0; i < starPositions.length; i += 3) {
        starPositions[i] = random() * 32 - 16;
        starPositions[i + 1] = random() * 20 - 10;
        starPositions[i + 2] = -5;
      }
      const starsGeometry = new THREE.BufferGeometry();
      starsGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      const stars = new THREE.Points(starsGeometry, new THREE.PointsMaterial({
        color: 0xbec9de, size: 1.25, transparent: true, opacity: 0.65, sizeAttenuation: false,
      }));
      scene.add(stars);
      const distantStars = new THREE.Points(starsGeometry, new THREE.PointsMaterial({
        color: 0x8a9dbd, size: 0.75, transparent: true, opacity: 0.4, sizeAttenuation: false,
      }));
      distantStars.position.z = -6;
      distantStars.rotation.z = 1.4;
      scene.add(distantStars);

      function updatePlanetPosition() {
        const intro = document.getElementById('inicio');
        if (!intro) return;
        const rect = intro.getBoundingClientRect();
        // Keep planets anchored to the introduction; the starfield stays fixed.
        planets.position.y = -rect.top / window.innerHeight * 10;
        planets.visible = rect.bottom > 0 && rect.top < window.innerHeight;
        if (planets.visible) renderer.shadowMap.needsUpdate = true;
        render();
      }

      function resize() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const mobile = width < 768;
        const halfWidth = width / height * 5;
        camera.left = -halfWidth;
        camera.right = halfWidth;
        camera.top = 5;
        camera.bottom = -5;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(width < 768 ? 0.85 : 1);
        renderer.setSize(width, height, false);
        const place = (body, x, y, radius) => {
          body.position.set((x * 2 - 1) * halfWidth, (1 - y * 2) * 5, 0);
          body.scale.setScalar(radius);
        };
        place(mars, mobile ? 0.14 : 0.17, mobile ? 0.23 : 0.27, mobile ? 0.36 : 0.48);
        place(jupiter, mobile ? 0.96 : 0.91, mobile ? 0.78 : 0.73, mobile ? 0.86 : 1.18);
        place(saturn, mobile ? 0.78 : 0.82, mobile ? 0.19 : 0.21, mobile ? 0.40 : 0.65);
        stars.scale.x = Math.max(1, halfWidth / 16);
        distantStars.scale.x = stars.scale.x;
        sunlight.target.position.copy(saturn.position);
        sunlight.position.copy(saturn.position).add(new THREE.Vector3(-5, 7, 9));
        renderer.shadowMap.needsUpdate = true;
        updatePlanetPosition();
      }

      function tick(time) {
        if (!running || disposed) return;
        frame = requestAnimationFrame(tick);
        // Keep full-rate RAF callbacks cheap and cap the decorative render loop.
        if (time - lastTime < 1000 / targetFPS) return;
        if (time - lastTime > 100) slowFrames++;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 12) {
          // Retain every planet on slower devices while reducing GPU work.
          targetFPS = 15;
          renderer.setPixelRatio(0.65);
          renderer.shadowMap.enabled = false;
          slowFrames = 0;
        }
        const delta = Math.min((time - lastTime) / 1000, 0.1);
        lastTime = time;
        if (planets.visible) {
          for (const body of bodies) body.mesh.rotation.y += body.speed * delta;
        }
        stars.rotation.z += delta * 0.006;
        distantStars.rotation.z -= delta * 0.002;
        const positions = starsGeometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const y = positions.getY(i) + delta * 0.055;
          positions.setY(i, y > 10 ? y - 20 : y);
        }
        positions.needsUpdate = true;
        render();
      }

      function updatePlayback() {
        cancelAnimationFrame(frame);
        running = !document.hidden && !motion.matches && !lost;
        lastTime = performance.now();
        if (running) frame = requestAnimationFrame(tick);
        else render();
      }
      function contextLost(event) {
        event.preventDefault();
        lost = true;
        updatePlayback();
        onError();
      }
      function contextRestored() {
        lost = false;
        resize();
        updatePlayback();
      }
      window.addEventListener('resize', resize);
      window.addEventListener('scroll', updatePlanetPosition, { passive: true });
      document.addEventListener('visibilitychange', updatePlayback);
      motion.addEventListener('change', updatePlayback);
      canvas.addEventListener('webglcontextlost', contextLost);
      canvas.addEventListener('webglcontextrestored', contextRestored);
      cleanup = () => {
        running = false;
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', resize);
        window.removeEventListener('scroll', updatePlanetPosition);
        document.removeEventListener('visibilitychange', updatePlayback);
        motion.removeEventListener('change', updatePlayback);
        canvas.removeEventListener('webglcontextlost', contextLost);
        canvas.removeEventListener('webglcontextrestored', contextRestored);
        scene.traverse(object => {
          if (object.material) object.material.dispose();
        });
        sphere.dispose();
        ringGeometry.dispose();
        starsGeometry.dispose();
        textures.forEach(texture => texture.dispose());
        sunlight.shadow.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      };
      manager.onError = () => { if (!disposed) onError(); };
      manager.onLoad = async () => {
        if (disposed || lost) return;
        try {
          // Ready means all four textures and the first rendered scene are usable.
          await renderer.compileAsync(scene, camera);
          if (disposed || lost) return;
          render();
          onReady();
          updatePlayback();
        } catch {
          if (!disposed) onError();
        }
      };
      resize();
    }
    setup().catch(error => {
      if (disposed) return;
      onError();
      console.warn('O fundo 3D não pôde ser carregado.', error);
    });
    return () => { disposed = true; cleanup(); };
  }, [onReady, onError]);

  return <canvas ref={canvasRef} className="background-canvas" />;
};

PlanetBackground.propTypes = {
  onReady: PropTypes.func.isRequired,
  onError: PropTypes.func.isRequired,
};

export default function Background({ onLoadingChange }) {
  const [status, setStatus] = useState('loading');
  const deadline = useRef(performance.now() + 5000);
  const ready = useCallback(() => {
    setStatus(current => current === 'loading'
      ? (performance.now() < deadline.current ? 'ready' : 'fallback')
      : current);
  }, []);
  const fallback = useCallback(() => setStatus('fallback'), []);

  useEffect(() => {
    if (status !== 'loading') return;
    const timeout = window.setTimeout(fallback, Math.max(0, deadline.current - performance.now()));
    return () => window.clearTimeout(timeout);
  }, [status, fallback]);

  useEffect(() => {
    if (status !== 'loading') return;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = previousOverflow; };
  }, [status]);

  useEffect(() => {
    onLoadingChange(status === 'loading');
  }, [status, onLoadingChange]);

  return (
    <>
      <div className="spaceBackground" aria-hidden="true" data-state={status}>
        {status !== 'fallback' && <PlanetBackground onReady={ready} onError={fallback} />}
      </div>
      {status === 'loading' && (
        <div className="portfolioLoading" role="status" aria-live="polite">
          <span className="portfolioLoadingOrbit" aria-hidden="true" />
          <span>Carregando portfólio</span>
        </div>
      )}
    </>
  );
}

Background.propTypes = { onLoadingChange: PropTypes.func.isRequired };
