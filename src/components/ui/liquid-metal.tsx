import React, { useEffect, useRef, useState } from 'react';

export interface LiquidMetalProps {
  className?: string;
  variant?: 'chrome' | 'obsidian' | 'silver' | 'midnight';
  speed?: number;
  interactive?: boolean;
  trackWindowPointer?: boolean;
  children?: React.ReactNode;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  varying vec2 v_uv;

  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec2 u_pointer;
  uniform float u_variant; // 0.0 = chrome, 1.0 = obsidian, 2.0 = silver

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  float liquidField(vec2 p, float t, vec2 ptr) {
    vec2 diff = p - ptr;
    float dist = length(diff);
    float ripple = exp(-dist * 2.6) * sin(dist * 10.0 - t * 2.5) * 0.14;
    p += normalize(diff + vec2(0.0001, 0.0001)) * ripple;

    vec2 q = vec2(
      fbm(p + vec2(0.0, t * 0.14)),
      fbm(p + vec2(5.2, 1.3 - t * 0.11))
    );
    vec2 r = vec2(
      fbm(p + 3.2 * q + vec2(1.7, 9.2) + 0.15 * t),
      fbm(p + 3.2 * q + vec2(8.3, 2.8) - 0.12 * t)
    );
    return fbm(p + 2.8 * r);
  }

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 uv = (v_uv - 0.5) * aspect * 2.2;
    vec2 ptr = (u_pointer - 0.5) * aspect * 2.2;

    float t = u_time;
    float eps = 0.015;

    float f0 = liquidField(uv, t, ptr);
    float fx = liquidField(uv + vec2(eps, 0.0), t, ptr);
    float fy = liquidField(uv + vec2(0.0, eps), t, ptr);

    vec3 normal = normalize(vec3((f0 - fx) * 6.5, (f0 - fy) * 6.5, 1.0));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 refl = reflect(-viewDir, normal);

    float horizon = refl.y * 0.5 + 0.5;
    float band1 = smoothstep(0.18, 0.24, horizon) - smoothstep(0.46, 0.52, horizon);
    float band2 = smoothstep(0.54, 0.62, horizon) - smoothstep(0.84, 0.92, horizon);
    float spec = pow(max(dot(normal, normalize(vec3(0.45, 0.65, 0.9))), 0.0), 18.0);
    float spec2 = pow(max(dot(normal, normalize(vec3(-0.6, -0.3, 0.8))), 0.0), 12.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.5);

    float lum = 0.16 + 0.40 * f0 + 0.34 * band1 + 0.44 * band2 + 0.55 * spec + 0.25 * spec2 + 0.18 * fresnel;
    float stripe = sin((refl.x * 3.0 + refl.y * 5.0 + f0 * 4.0) * 3.14159) * 0.08;
    lum = clamp(lum + stripe, 0.05, 0.98);

    vec3 darkTone = vec3(0.06, 0.065, 0.075);
    vec3 midTone = vec3(0.55, 0.57, 0.61);
    vec3 brightTone = vec3(0.97, 0.98, 1.0);

    if (u_variant > 2.5) {
      // midnight: deep midnight navy pools with indigo & ice-cyan metallic sheen
      darkTone = vec3(0.018, 0.038, 0.105);
      midTone = mix(vec3(0.09, 0.24, 0.56), vec3(0.28, 0.27, 0.72), clamp(band1 + 0.25, 0.0, 1.0));
      brightTone = vec3(0.42, 0.82, 0.99);
      lum = clamp(lum * 0.95 + spec * 0.18, 0.04, 0.98);
    } else if (u_variant > 0.5 && u_variant < 1.5) {
      lum *= 0.65;
    } else if (u_variant >= 1.5) {
      lum = mix(0.35, 0.98, lum);
    }

    vec3 col = lum < 0.5
      ? mix(darkTone, midTone, lum * 2.0)
      : mix(midTone, brightTone, (lum - 0.5) * 2.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function LiquidMetal({
  className = '',
  variant = 'chrome',
  speed = 1.0,
  interactive = true,
  trackWindowPointer = false,
  children,
}: LiquidMetalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number; targetX: number; targetY: number }>({
    x: 0.5,
    y: 0.5,
    targetX: 0.5,
    targetY: 0.5,
  });
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl =
      canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      }) ||
      canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      });

    if (!gl) {
      setWebglSupported(false);
      return;
    }

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn('LiquidMetal shader error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglSupported(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglSupported(false);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('LiquidMetal link error:', gl.getProgramInfoLog(program));
      setWebglSupported(false);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'u_time');
    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uPtr = gl.getUniformLocation(program, 'u_pointer');
    const uVariant = gl.getUniformLocation(program, 'u_variant');

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = Math.max(1, Math.floor((rect.width || window.innerWidth) * dpr));
      const h = Math.max(1, Math.floor((rect.height || window.innerHeight) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener('resize', resize);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastDraw = 0;
    const startTime = performance.now();
    const variantNum =
      variant === 'midnight'
        ? 3.0
        : variant === 'obsidian'
        ? 1.0
        : variant === 'silver'
        ? 2.0
        : 0.0;

    const renderFrame = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      if (!prefersReducedMotion && lastDraw && now - lastDraw < 30) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDraw = now;

      const ptr = pointerRef.current;
      ptr.x += (ptr.targetX - ptr.x) * 0.1;
      ptr.y += (ptr.targetY - ptr.y) * 0.1;

      const elapsed = prefersReducedMotion ? 1.2 : ((now - startTime) / 1000) * speed;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uPtr, ptr.x, 1.0 - ptr.y);
      gl.uniform1f(uVariant, variantNum);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    const handlePointer = (clientX: number, clientY: number) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      const w = rect.width || window.innerWidth;
      const h = rect.height || window.innerHeight;
      if (w === 0 || h === 0) return;
      pointerRef.current.targetX = Math.max(0, Math.min(1, (clientX - rect.left) / w));
      pointerRef.current.targetY = Math.max(0, Math.min(1, (clientY - rect.top) / h));
    };

    const onWindowMove = (e: PointerEvent) => handlePointer(e.clientX, e.clientY);
    if (trackWindowPointer && interactive) {
      window.addEventListener('pointermove', onWindowMove, { passive: true });
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      if (trackWindowPointer && interactive) {
        window.removeEventListener('pointermove', onWindowMove);
      }
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [variant, speed, interactive, trackWindowPointer]);

  const handleLocalPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || trackWindowPointer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointerRef.current.targetX = (e.clientX - rect.left) / rect.width;
    pointerRef.current.targetY = (e.clientY - rect.top) / rect.height;
  };

  const hasPositionClass = /\b(fixed|absolute|sticky|relative)\b/.test(className);

  return (
    <div
      ref={containerRef}
      onPointerMove={handleLocalPointerMove}
      className={`${hasPositionClass ? '' : 'relative'} overflow-hidden ${className}`.trim()}
    >
      {webglSupported ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{
            background:
              variant === 'midnight'
                ? 'radial-gradient(circle at 25% 25%, #38bdf8 0%, #1e3a8a 38%, #07122b 72%, #312e81 100%)'
                : 'radial-gradient(circle at 25% 25%, #f4f4f5 0%, #71717a 35%, #18181b 70%, #d4d4f8 100%)',
          }}
        />
      )}
      {children && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  );
}

export default LiquidMetal;
