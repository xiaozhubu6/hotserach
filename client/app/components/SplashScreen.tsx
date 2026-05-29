'use client';

import React, { useEffect, useRef, useState } from 'react';

interface Props {
  onEnter: () => void;
}

const SplashScreen: React.FC<Props> = ({ onEnter }) => {
  const [text, setText] = useState('');
  const [showCursor, setShowCursor] = useState(true);
  const [showSub, setShowSub] = useState(false);
  const [particlesReady, setParticlesReady] = useState(false);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const textRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const fullText = 'TREND RADAR';

  // 打字机效果
  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i <= fullText.length) {
        setText(fullText.slice(0, i));
        i++;
      } else {
        clearInterval(timer);
        setTimeout(() => setShowSub(true), 300);
      }
    }, 120);
    return () => clearInterval(timer);
  }, []);

  // 光标闪烁
  useEffect(() => {
    const t = setInterval(() => setShowCursor(v => !v), 500);
    return () => clearInterval(t);
  }, []);

  // 鼠标追踪
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      targetRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove);

    let raf: number;
    const animate = () => {
      mouseRef.current = {
        x: mouseRef.current.x + (targetRef.current.x - mouseRef.current.x) * 0.08,
        y: mouseRef.current.y + (targetRef.current.y - mouseRef.current.y) * 0.08,
      };
      if (textRef.current) {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const dx = (mouseRef.current.x - cx) / cx * 20;
        const dy = (mouseRef.current.y - cy) / cy * 20;
        textRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
      }
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, []);

  // 粒子画布
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: { x: number; y: number; vx: number; vy: number; size: number; alpha: number }[] = [];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        size: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.5 + 0.2,
      });
    }

    let animId: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 240, 255, ${p.alpha})`;
        ctx.fill();
      });

      // 连线
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(0, 240, 255, ${0.04 * (1 - dist / 100)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };
    draw();
    setParticlesReady(true);

    const onResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at center, #0a0a18 0%, #020208 70%)' }}
    >
      {/* 背景图片层 */}
      <div
        className="absolute inset-0 z-[1] opacity-20"
        style={{
          backgroundImage: `url('/background/bg1.webp')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          animation: 'fadeIn 1.5s ease-out',
        }}
      />

      {/* 粒子画布 */}
      <canvas ref={canvasRef} className="absolute inset-0 z-[2]" />

      {/* 网格背景 */}
      <div className="absolute inset-0 z-[3] opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,240,255,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,240,255,0.06) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          backgroundPosition: 'center center',
          maskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, black 0%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, black 0%, transparent 100%)',
        }}
      />

      {/* 鼠标跟随文字 */}
      <div ref={textRef} className="relative z-10 text-center transition-transform duration-75 ease-out select-none">
        <h1 className="text-5xl md:text-7xl font-black tracking-[0.3em] text-gradient-cyber mb-4">
          {text}
          <span className={`inline-block w-[2px] h-[0.8em] bg-[#00f0ff] ml-1 align-middle ${showCursor ? 'opacity-100' : 'opacity-0'}`} />
        </h1>

        {showSub && (
          <div className="animate-[fadeIn_0.6s_ease-out]">
            <p className="text-sm md:text-base text-gray-500 font-mono tracking-[0.2em]">
              热点雷达 · 全网热搜一屏掌握
            </p>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEnter(); }}
              className="mt-8 px-8 py-3 rounded-lg text-sm font-bold font-mono tracking-[0.2em] text-[#00f0ff] border border-[#00f0ff]/30 bg-[#00f0ff]/5 hover:bg-[#00f0ff]/15 hover:border-[#00f0ff]/50 hover:shadow-[0_0_25px_rgba(0,240,255,0.3)] transition-all duration-300 cursor-pointer animate-pulse"
            >
              点 击 这 里 开 启
            </button>
          </div>
        )}
      </div>

      {/* 底部光条 */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00f0ff]/30 to-transparent z-10" />
    </div>
  );
};

export default SplashScreen;
