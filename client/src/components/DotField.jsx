import React, { useRef, useEffect, memo } from 'react';
import './DotField.css';

const TWO_PI = Math.PI * 2;

const DotField = memo(({
  dotRadius = 1.5,
  dotSpacing = 14,
  cursorRadius = 500,
  cursorForce = 0.1,
  bulgeOnly = true,
  bulgeStrength = 67,
  glowRadius = 160,
  sparkle = false,
  waveAmplitude = 0,
  gradientFrom = "rgba(99, 102, 241, 0.35)",
  gradientTo = "rgba(168, 85, 247, 0.25)",
  glowColor = "#1e1b2e",
  style,
  className
}) => {
  const canvasRef = useRef(null);
  const svgRef = useRef(null);
  const circleRef = useRef(null);
  const dotsRef = useRef([]);
  const mouseRef = useRef({ x: -9999, y: -9999, prevX: -9999, prevY: -9999, speed: 0 });
  const animFrameRef = useRef(null);
  const boundsRef = useRef({ w: 0, h: 0, offsetX: 0, offsetY: 0 });
  const glowOpacityRef = useRef(0);
  const targetOpacityRef = useRef(0);
  
  const configRef = useRef({});
  configRef.current = {
    dotRadius,
    dotSpacing,
    cursorRadius,
    cursorForce,
    bulgeOnly,
    bulgeStrength,
    sparkle,
    waveAmplitude,
    gradientFrom,
    gradientTo,
    glowColor
  };

  const reinitRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const circle = circleRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let resizeTimeout;

    function handleResize() {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(resizeCanvas, 100);
    }

    function resizeCanvas() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      
      boundsRef.current = {
        w,
        h,
        offsetX: rect.left + window.scrollX,
        offsetY: rect.top + window.scrollY
      };
      
      initDots(w, h);
    }

    function initDots(width, height) {
      const config = configRef.current;
      const spacing = config.dotRadius + config.dotSpacing;
      const cols = Math.floor(width / spacing);
      const rows = Math.floor(height / spacing);
      const startX = (width % spacing) / 2;
      const startY = (height % spacing) / 2;
      
      const dots = new Array(rows * cols);
      let index = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * spacing + spacing / 2;
          const y = startY + r * spacing + spacing / 2;
          dots[index++] = {
            ax: x,
            ay: y,
            sx: x,
            sy: y,
            vx: 0,
            vy: 0,
            x: x,
            y: y
          };
        }
      }
      dotsRef.current = dots;
    }

    function handleMouseMove(e) {
      if (e.target.closest(".ln-navbar")) return;
      const bounds = boundsRef.current;
      mouseRef.current.x = e.pageX - bounds.offsetX;
      mouseRef.current.y = e.pageY - bounds.offsetY;
    }

    function updateMouseSpeed() {
      const mouse = mouseRef.current;
      const dx = mouse.prevX - mouse.x;
      const dy = mouse.prevY - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      mouse.speed += (dist - mouse.speed) * 0.5;
      if (mouse.speed < 0.001) mouse.speed = 0;
      
      mouse.prevX = mouse.x;
      mouse.prevY = mouse.y;
    }

    const mouseInterval = setInterval(updateMouseSpeed, 20);
    let frameCount = 0;

    function renderLoop() {
      frameCount++;
      const dots = dotsRef.current;
      const mouse = mouseRef.current;
      const { w, h } = boundsRef.current;
      const config = configRef.current;
      const totalDots = dots.length;
      const time = frameCount * 0.02;
      const speedNormalized = Math.min(mouse.speed / 5, 1);
      
      targetOpacityRef.current += (speedNormalized - targetOpacityRef.current) * 0.06;
      if (targetOpacityRef.current < 0.001) targetOpacityRef.current = 0;
      
      const speedMult = targetOpacityRef.current;
      glowOpacityRef.current += (speedMult - glowOpacityRef.current) * 0.08;
      
      if (circle) {
        circle.setAttribute("cx", mouse.x);
        circle.setAttribute("cy", mouse.y);
        circle.style.opacity = glowOpacityRef.current;
      }
      
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, config.gradientFrom);
      grad.addColorStop(1, config.gradientTo);
      ctx.fillStyle = grad;
      
      const cursorRadiusSq = config.cursorRadius * config.cursorRadius;
      const halfRadius = config.dotRadius / 2;
      const isBulge = config.bulgeOnly;
      
      ctx.beginPath();
      for (let i = 0; i < totalDots; i++) {
        const dot = dots[i];
        const dx = mouse.x - dot.ax;
        const dy = mouse.y - dot.ay;
        const distSq = dx * dx + dy * dy;
        
        if (distSq < cursorRadiusSq && speedMult > 0.01) {
          const dist = Math.sqrt(distSq);
          if (isBulge) {
            const factor = 1 - dist / config.cursorRadius;
            const force = factor * factor * config.bulgeStrength * speedMult;
            const angle = Math.atan2(dy, dx);
            dot.sx += (dot.ax - Math.cos(angle) * force - dot.sx) * 0.15;
            dot.sy += (dot.ay - Math.sin(angle) * force - dot.sy) * 0.15;
          } else {
            const angle = Math.atan2(dy, dx);
            const force = (500 / dist) * (mouse.speed * config.cursorForce);
            dot.vx += Math.cos(angle) * -force;
            dot.vy += Math.sin(angle) * -force;
          }
        } else {
          if (isBulge) {
            dot.sx += (dot.ax - dot.sx) * 0.1;
            dot.sy += (dot.ay - dot.sy) * 0.1;
          }
        }
        
        if (!isBulge) {
          dot.vx *= 0.9;
          dot.vy *= 0.9;
          dot.x = dot.ax + dot.vx;
          dot.y = dot.ay + dot.vy;
          dot.sx += (dot.x - dot.sx) * 0.1;
          dot.sy += (dot.y - dot.sy) * 0.1;
        }
        
        let targetX = dot.sx;
        let targetY = dot.sy;
        if (config.waveAmplitude > 0) {
          targetY += Math.sin(dot.ax * 0.03 + time) * config.waveAmplitude;
          targetX += Math.cos(dot.ay * 0.03 + time * 0.7) * config.waveAmplitude * 0.5;
        }
        
        if (config.sparkle && ((i * 2654435761 ^ frameCount >> 3) >>> 0) % 100 < 3) {
          ctx.moveTo(targetX + halfRadius * 1.8, targetY);
          ctx.arc(targetX, targetY, halfRadius * 1.8, 0, TWO_PI);
        } else {
          ctx.moveTo(targetX + halfRadius, targetY);
          ctx.arc(targetX, targetY, halfRadius, 0, TWO_PI);
        }
      }
      ctx.fill();
      animFrameRef.current = requestAnimationFrame(renderLoop);
    }
    
    resizeCanvas();
    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    animFrameRef.current = requestAnimationFrame(renderLoop);
    
    reinitRef.current = () => {
      const { w, h } = boundsRef.current;
      if (w > 0 && h > 0) initDots(w, h);
    };
    
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      clearInterval(mouseInterval);
      clearTimeout(resizeTimeout);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  useEffect(() => {
    if (reinitRef.current) {
      reinitRef.current();
    }
  }, [dotRadius, dotSpacing]);

  return (
    <div className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", ...style }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <svg ref={svgRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        <defs>
          <radialGradient id="dot-field-glow">
            <stop offset="0%" stopColor={glowColor} />
            <stop offset="100%" stopColor={`${glowColor}00`} />
          </radialGradient>
        </defs>
        <circle ref={circleRef} cx="-9999" cy="-9999" r={glowRadius} fill="url(#dot-field-glow)" style={{ opacity: 0, willChange: "opacity" }} />
      </svg>
    </div>
  );
});

DotField.displayName = 'DotField';
export default DotField;
