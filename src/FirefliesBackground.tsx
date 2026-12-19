import { useEffect, useRef } from "react";

interface Firefly {
  x: number;
  y: number;
  size: number;
  baseSize: number;
  speedX: number;
  speedY: number;
  angle: number;
  spinSpeed: number;
  opacity: number;
  maxOpacity: number;
  fadeDirection: number;
  fadeSpeed: number;
}

export const FirefliesBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let fireflies: Firefly[] = [];
    const count = 45; // Number of fireflies

    const resizeCanvas = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const createFirefly = (initial = false): Firefly => {
      const w = canvas.width || window.innerWidth;
      const h = canvas.height || window.innerHeight;
      const size = Math.random() * 2.5 + 1; // size between 1 and 3.5
      return {
        x: Math.random() * w,
        y: initial ? Math.random() * h : h + 10, // start from bottom if not initial
        size: size,
        baseSize: size,
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: -(Math.random() * 0.5 + 0.2), // moving upwards
        angle: Math.random() * Math.PI * 2,
        spinSpeed: Math.random() * 0.02 - 0.01,
        opacity: initial ? Math.random() : 0,
        maxOpacity: Math.random() * 0.6 + 0.3, // peak opacity
        fadeDirection: Math.random() > 0.5 ? 1 : -1,
        fadeSpeed: Math.random() * 0.005 + 0.002,
      };
    };

    const init = () => {
      resizeCanvas();
      fireflies = Array.from({ length: count }, () => createFirefly(true));
    };

    const animate = () => {
      if (!ctx || !canvas) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw and update each firefly
      fireflies.forEach((f, index) => {
        // Update position
        f.angle += f.spinSpeed;
        f.x += f.speedX + Math.sin(f.angle) * 0.15;
        f.y += f.speedY;

        // Update opacity (twinkle effect)
        f.opacity += f.fadeDirection * f.fadeSpeed;
        if (f.opacity >= f.maxOpacity) {
          f.opacity = f.maxOpacity;
          f.fadeDirection = -1;
        } else if (f.opacity <= 0) {
          f.opacity = 0;
          f.fadeDirection = 1;
        }

        // Pulse size slightly
        f.size = f.baseSize + Math.sin(f.angle * 2) * 0.4;

        // Recreate if it goes off screen (top or sides) or gets too small/large
        if (f.y < -20 || f.x < -20 || f.x > canvas.width + 20) {
          fireflies[index] = createFirefly(false);
          return;
        }

        // Draw glowing particle
        ctx.beginPath();
        const gradient = ctx.createRadialGradient(
          f.x,
          f.y,
          0,
          f.x,
          f.y,
          f.size * 2.5
        );
        // Golden glow matching #F5A623 brand color
        gradient.addColorStop(0, `rgba(245, 166, 35, ${f.opacity})`);
        gradient.addColorStop(0.3, `rgba(245, 166, 35, ${f.opacity * 0.4})`);
        gradient.addColorStop(1, "rgba(245, 166, 35, 0)");

        ctx.fillStyle = gradient;
        ctx.arc(f.x, f.y, f.size * 2.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner core (bright light)
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 235, 180, ${f.opacity * 0.9})`;
        ctx.arc(f.x, f.y, f.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) animationFrameId = requestAnimationFrame(animate);
    };

    init();
    animate();

    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" />;
};
