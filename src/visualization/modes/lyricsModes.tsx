import React, { useEffect, useMemo, useRef } from 'react';
import { audioAnalyzer } from '@/services/audio/analyzer';
import type { LyricLine, LyricWord } from '@/services/music/types';
import { usePlayerStore } from '@/stores/playerStore';
import { useStudioStore } from '@/stores/studioStore';
import type { VisualizationMode } from '@/stores/uiStore';
import { clamp } from '../constellation/effects';
import { GLOW_RAIN_FRAGMENT_SHADER, GLOW_RAIN_VERTEX_SHADER } from './GlowRainShader';

export interface LyricsModeProps {
  accentColor?: string;
}

function getLineWords(line: LyricLine | undefined): LyricWord[] {
  if (!line) return [];
  if (line.words && line.words.length > 0) return line.words;
  return line.text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((text, idx) => ({
      time: line.time + idx * 0.35,
      endTime: line.time + (idx + 1) * 0.35,
      text,
      isEstimated: true,
    }));
}

function useActiveLyricsData() {
  const lyrics = usePlayerStore((s) => s.lyrics);
  const currentLyricLine = usePlayerStore((s) => s.currentLyricLine);
  const currentLyricWord = usePlayerStore((s) => s.currentLyricWord);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const fontFamily = useStudioStore((s) => s.fontFamily);

  const lines = lyrics?.lines ?? [];
  const activeLine =
    currentLyricLine >= 0 && currentLyricLine < lines.length
      ? lines[currentLyricLine]
      : undefined;
  const words = useMemo(() => getLineWords(activeLine), [activeLine]);

  return {
    lines,
    currentLyricLine,
    currentLyricWord,
    currentTime,
    currentTrack,
    isPlaying,
    activeLine,
    words,
    fontFamily,
  };
}

/* -------------------------------------------------------------------------- */
/* 1. CINEMATIC MODE                                                          */
/* -------------------------------------------------------------------------- */
export const CinematicLyricsMode: React.FC<LyricsModeProps> = ({
  accentColor = '#a5b4fc',
}) => {
  const { lines, currentLyricLine, currentLyricWord, words, fontFamily, currentTrack } =
    useActiveLyricsData();

  if (lines.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center px-8 text-center">
        <p className="text-2xl font-light tracking-wide text-white/45" style={{ fontFamily }}>
          {currentTrack ? `${currentTrack.title} — ${currentTrack.artist}` : 'No lyrics loaded'}
        </p>
      </div>
    );
  }

  const prevLine = currentLyricLine > 0 ? lines[currentLyricLine - 1] : null;
  const nextLine1 = currentLyricLine + 1 < lines.length ? lines[currentLyricLine + 1] : null;
  const nextLine2 = currentLyricLine + 2 < lines.length ? lines[currentLyricLine + 2] : null;

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-7 px-10 text-center select-none"
      style={{ fontFamily }}
    >
      <p className="max-w-3xl text-xl font-normal text-white/25 transition-all duration-500">
        {prevLine?.text ?? '\u00A0'}
      </p>

      <div className="flex max-w-4xl flex-wrap items-center justify-center gap-x-3.5 gap-y-2">
        {words.map((word, idx) => {
          const isActive = idx === currentLyricWord;
          const isPast = currentLyricWord >= 0 && idx < currentLyricWord;
          return (
            <span
              key={`${currentLyricLine}-${idx}-${word.text}`}
              className="inline-block text-4xl font-semibold tracking-tight transition-all duration-300 md:text-5xl"
              style={{
                color: isActive ? '#ffffff' : isPast ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.34)',
                transform: isActive ? 'scale(1.08)' : 'scale(1)',
                textShadow: isActive ? `0 0 28px ${accentColor}` : 'none',
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-3">
        <p className="max-w-3xl text-xl font-normal text-white/40 transition-all duration-500">
          {nextLine1?.text ?? '\u00A0'}
        </p>
        <p className="max-w-2xl text-base font-normal text-white/20 transition-all duration-500">
          {nextLine2?.text ?? '\u00A0'}
        </p>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. FLOATING MODE                                                           */
/* -------------------------------------------------------------------------- */
export const FloatingLyricsMode: React.FC<LyricsModeProps> = ({
  accentColor = '#a5b4fc',
}) => {
  const { lines, currentLyricLine, currentLyricWord, words, fontFamily } =
    useActiveLyricsData();

  const offsets = useMemo(
    () =>
      words.map((_, i) => ({
        y: Math.sin(i * 1.9) * 14,
        rot: Math.cos(i * 1.3) * 1.6,
      })),
    [words]
  );

  const upcoming = currentLyricLine + 1 < lines.length ? lines[currentLyricLine + 1] : null;

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center px-8 text-center select-none"
      style={{ fontFamily }}
    >
      <div className="flex max-w-4xl flex-wrap items-center justify-center gap-x-4 gap-y-5">
        {words.map((word, idx) => {
          const isActive = idx === currentLyricWord;
          const isPast = currentLyricWord >= 0 && idx < currentLyricWord;
          const off = offsets[idx] ?? { y: 0, rot: 0 };

          return (
            <span
              key={`${currentLyricLine}-${idx}`}
              className="inline-block text-3xl font-medium transition-all duration-500 md:text-4xl"
              style={{
                transform: `translateY(${isActive ? off.y - 10 : off.y}px) rotate(${isActive ? 0 : off.rot}deg) scale(${isActive ? 1.16 : 0.96})`,
                color: isActive ? '#ffffff' : isPast ? 'rgba(226,232,240,0.58)' : 'rgba(226,232,240,0.32)',
                filter: isActive ? 'blur(0px)' : 'blur(0.4px)',
                textShadow: isActive ? `0 0 26px ${accentColor}` : 'none',
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>

      {upcoming && (
        <p className="mt-12 max-w-2xl text-lg text-white/25 blur-[0.5px] transition-all duration-700">
          {upcoming.text}
        </p>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. KARAOKE MODE                                                            */
/* -------------------------------------------------------------------------- */
export const KaraokeLyricsMode: React.FC<LyricsModeProps> = ({
  accentColor = '#a5b4fc',
}) => {
  const { lines, currentLyricLine, currentLyricWord, currentTime, words, fontFamily } =
    useActiveLyricsData();
  const nextLine = currentLyricLine + 1 < lines.length ? lines[currentLyricLine + 1] : null;

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-8 px-10 text-center select-none"
      style={{ fontFamily }}
    >
      <div className="flex max-w-4xl flex-wrap items-center justify-center gap-x-3.5 gap-y-3">
        {words.map((word, idx) => {
          const duration = Math.max(0.08, word.endTime - word.time);
          const progress =
            idx < currentLyricWord
              ? 1
              : idx === currentLyricWord
              ? clamp((currentTime - word.time) / duration, 0, 1)
              : 0;
          const pct = Math.round(progress * 100);

          return (
            <span
              key={`${currentLyricLine}-${idx}`}
              className="relative inline-block text-4xl font-bold tracking-tight md:text-5xl"
              style={{
                backgroundImage: `linear-gradient(90deg, #ffffff ${pct}%, rgba(255,255,255,0.26) ${pct}%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                filter: idx === currentLyricWord ? `drop-shadow(0 0 18px ${accentColor})` : 'none',
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>

      {nextLine && (
        <p className="max-w-3xl text-xl font-medium text-white/30">{nextLine.text}</p>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. MINIMAL MODE                                                            */
/* -------------------------------------------------------------------------- */
export const MinimalLyricsMode: React.FC<LyricsModeProps> = () => {
  const { currentLyricLine, currentLyricWord, words, fontFamily, currentTrack } =
    useActiveLyricsData();

  if (words.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center px-8">
        <span className="text-sm uppercase tracking-[0.3em] text-white/30" style={{ fontFamily }}>
          {currentTrack?.title ?? ''}
        </span>
      </div>
    );
  }

  return (
    <div
      className="flex h-full w-full items-center justify-center px-12 text-center select-none"
      style={{ fontFamily }}
    >
      <p className="max-w-3xl text-2xl font-light leading-relaxed tracking-wide text-white/85 md:text-3xl">
        {words.map((word, idx) => {
          const isActive = idx === currentLyricWord;
          return (
            <span
              key={`${currentLyricLine}-${idx}`}
              className="mx-1.5 inline-block transition-opacity duration-300"
              style={{
                opacity: currentLyricWord < 0 ? 0.75 : isActive ? 1 : 0.38,
                fontWeight: isActive ? 500 : 300,
              }}
            >
              {word.text}
            </span>
          );
        })}
      </p>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. BRAT MODE (Acid lime Charli XCX-inspired kinetic word display)          */
/* -------------------------------------------------------------------------- */
export const BratLyricsMode: React.FC<LyricsModeProps> = () => {
  const { currentLyricWord, words, fontFamily } = useActiveLyricsData();
  const activeIdx = currentLyricWord >= 0 ? currentLyricWord : 0;
  const visibleWords = words.slice(0, Math.max(1, activeIdx + 1));

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none rounded-2xl"
      style={{ backgroundColor: '#8ACE00', fontFamily }}
    >
      <div className="max-w-3xl px-10 text-center">
        <p
          className="text-4xl md:text-6xl font-bold tracking-tight lowercase leading-tight text-black"
          style={{ filter: 'blur(0.4px)' }}
        >
          {visibleWords.map((w) => w.text).join(' ')}
        </p>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5b. GLOW RAIN DROP MODE (WebGL2 Lens Distortion + Refractive Raindrops)    */
/* -------------------------------------------------------------------------- */
function hexToRgbVec3(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [1.0, 0.36, 0.66];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 1.0,
    Number.isFinite(g) ? g : 0.36,
    Number.isFinite(b) ? b : 0.66,
  ];
}

export const GlowRainLyricsMode: React.FC<LyricsModeProps> = ({
  accentColor = '#ff5ca8',
}) => {
  const { currentLyricLine, currentLyricWord, words } = useActiveLyricsData();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureDirtyRef = useRef(true);
  const accentRef = useRef(accentColor);
  accentRef.current = accentColor;

  const activeIdx = currentLyricWord >= 0 ? currentLyricWord : 0;
  const revealedWords = useMemo(
    () => words.slice(0, Math.max(1, activeIdx + 1)),
    [words, activeIdx]
  );

  // Rasterize stacked Coolvetica lyrics to offscreen 16:9 canvas (prevents horizontal stretching)
  useEffect(() => {
    let textCanvas = textCanvasRef.current;
    if (!textCanvas) {
      textCanvas = document.createElement('canvas');
      textCanvas.width = 1600;
      textCanvas.height = 900;
      textCanvasRef.current = textCanvas;
    }
    const ctx = textCanvas.getContext('2d');
    if (!ctx) return;

    const w = textCanvas.width;
    const h = textCanvas.height;
    ctx.clearRect(0, 0, w, h);

    if (revealedWords.length > 0) {
      // Group words into natural short lines (max ~15 chars) instead of 1 word per line
      const groupedLines: { text: string; isActive: boolean }[] = [];
      let currentLine = '';
      let lineHasActive = false;

      revealedWords.forEach((word, idx) => {
        const isWordActive = idx === activeIdx;
        if (!currentLine) {
          currentLine = word.text;
          lineHasActive = isWordActive;
        } else if (currentLine.length + 1 + word.text.length <= 15) {
          currentLine += ' ' + word.text;
          if (isWordActive) lineHasActive = true;
        } else {
          groupedLines.push({ text: currentLine, isActive: lineHasActive });
          currentLine = word.text;
          lineHasActive = isWordActive;
        }
      });
      if (currentLine) {
        groupedLines.push({ text: currentLine, isActive: lineHasActive });
      }

      const count = groupedLines.length;
      const fontSize = count > 4 ? 76 : count > 2 ? 92 : 112;
      const lineHeight = fontSize * 1.08;
      const totalH = count * lineHeight;
      const startY = (h - totalH) * 0.5 + lineHeight * 0.5;

      const [ar, ag, ab] = hexToRgbVec3(accentColor);
      const brightR = Math.round((ar * 0.65 + 0.35) * 255);
      const brightG = Math.round((ag * 0.65 + 0.35) * 255);
      const brightB = Math.round((ab * 0.65 + 0.35) * 255);
      const activeFill = `rgb(${brightR}, ${brightG}, ${brightB})`;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${fontSize}px "Coolvetica", "Inter", "Noto Sans Tamil", "Nirmala UI", sans-serif`;

      groupedLines.forEach((line, idx) => {
        const y = startY + idx * lineHeight;
        ctx.save();
        ctx.shadowColor = accentColor;
        ctx.shadowBlur = line.isActive ? 14 : 8;
        ctx.fillStyle = line.isActive ? activeFill : accentColor;
        ctx.globalAlpha = line.isActive ? 1.0 : 0.72;
        ctx.fillText(line.text, w * 0.5, y, w * 0.8);
        ctx.restore();
      });
    }

    textureDirtyRef.current = true;
  }, [revealedWords, activeIdx, accentColor, currentLyricLine]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, GLOW_RAIN_VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, GLOW_RAIN_FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uEnergy = gl.getUniformLocation(program, 'u_energy');
    const uAccent = gl.getUniformLocation(program, 'u_accent');
    const uFlicker = gl.getUniformLocation(program, 'u_flicker');
    const uShake = gl.getUniformLocation(program, 'u_shake');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothedEnergy = 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (textureDirtyRef.current && textCanvasRef.current) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          textCanvasRef.current
        );
        textureDirtyRef.current = false;
      }

      const bass = audioAnalyzer.getBassEnergy();
      const mid = audioAnalyzer.getMidEnergy();
      const rawEnergy = clamp((bass * 0.6 + mid * 0.4) * 1.2, 0, 1);
      smoothedEnergy += (rawEnergy - smoothedEnergy) * 0.12;

      const flicker = 0.95 + 0.05 * Math.sin(elapsed * 2.1);
      const shakeAmp = 0.0008 + smoothedEnergy * 0.0012;
      const sx = Math.sin(elapsed * 5.1) * shakeAmp;
      const sy = Math.cos(elapsed * 4.3) * shakeAmp * 0.7;
      const [ar, ag, ab] = hexToRgbVec3(accentRef.current || '#ff5ca8');

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uEnergy, smoothedEnergy);
      gl.uniform3f(uAccent, ar, ag, ab);
      gl.uniform1f(uFlicker, flicker);
      gl.uniform2f(uShake, sx, sy);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5c. MESSAGES MODE (Immersive iMessage-style conversation viewport)         */
/* -------------------------------------------------------------------------- */
export const MessagesLyricsMode: React.FC<LyricsModeProps> = ({
  accentColor = '#3b82f6',
}) => {
  const { lines, currentLyricLine, currentLyricWord, words, fontFamily } = useActiveLyricsData();
  const hasActiveLine = currentLyricLine >= 0 && currentLyricLine < lines.length;
  const start = Math.max(0, (hasActiveLine ? currentLyricLine : 0) - 5);
  const end = hasActiveLine ? Math.min(lines.length, currentLyricLine + 1) : 0;
  const visibleLines = lines.slice(start, end);

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden select-none pt-20 pb-32 px-6"
      style={{ fontFamily }}
    >
      <div
        className="flex w-full max-w-2xl flex-col justify-end gap-3 overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 8%, black 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 8%, black 100%)',
        }}
      >
        {visibleLines.map((line, offset) => {
          const idx = start + offset;
          const isRight = idx % 2 === 1;
          const isActive = idx === currentLyricLine;
          const age = currentLyricLine - idx;
          const opacity = isActive ? 1 : Math.max(0.55, 0.92 - age * 0.08);
          const displayText =
            isActive && words.length > 0 && currentLyricWord >= 0
              ? words
                  .slice(0, Math.min(words.length, currentLyricWord + 1))
                  .map((w) => w.text)
                  .join(' ')
              : line.text;

          return (
            <div
              key={`${idx}-${line.text.slice(0, 12)}`}
              className={`flex w-full ${isRight ? 'justify-end' : 'justify-start'} transition-all duration-300 ease-out`}
              style={{
                opacity,
                transform: `translateY(${isActive ? 0 : -2}px) scale(${isActive ? 1 : 0.985})`,
              }}
            >
              <div
                className={`relative max-w-[78%] px-5 py-3 text-lg md:text-xl font-medium leading-relaxed shadow-lg backdrop-blur-md transition-all duration-200 ${
                  isRight
                    ? 'rounded-2xl rounded-br-sm text-white'
                    : 'rounded-2xl rounded-bl-sm text-white/95 border border-white/10'
                }`}
                style={{
                  backgroundColor: isRight
                    ? `${accentColor}cc`
                    : 'rgba(255, 255, 255, 0.12)',
                  boxShadow: isActive
                    ? `0 8px 30px -6px ${isRight ? accentColor : 'rgba(0,0,0,0.45)'}`
                    : '0 4px 14px rgba(0,0,0,0.25)',
                }}
              >
                <span className="break-words">{displayText}</span>
              </div>
            </div>
          );
        })}

        {/* Subtle typing indicator during instrumental/vocal gaps or between lines */}
        {(!hasActiveLine || currentLyricLine < lines.length - 1) && (
          <div
            className={`flex w-full ${
              (currentLyricLine + 1) % 2 === 1 ? 'justify-end' : 'justify-start'
            } transition-opacity duration-300`}
          >
            <div className="flex items-center gap-1.5 rounded-2xl bg-white/10 border border-white/10 px-4 py-3 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-white/60 animate-pulse" />
              <span
                className="h-2 w-2 rounded-full bg-white/60 animate-pulse"
                style={{ animationDelay: '150ms' }}
              />
              <span
                className="h-2 w-2 rounded-full bg-white/60 animate-pulse"
                style={{ animationDelay: '300ms' }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. PARTICLE MODE (Canvas 2D + Typography)                                  */
/* -------------------------------------------------------------------------- */
interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export const ParticleLyricsMode: React.FC<LyricsModeProps> = ({
  accentColor = '#a5b4fc',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const { currentLyricLine, currentLyricWord, words, fontFamily, isPlaying } =
    useActiveLyricsData();
  const batterySaver = useStudioStore((s) => s.batterySaver);
  const audioResp = useStudioStore((s) => s.audioResponsiveness);

  // Spawn burst on word change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = (canvas.clientWidth || 800) * 0.5;
    const cy = (canvas.clientHeight || 600) * 0.5;
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 110;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 140,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.9,
        size: 1.5 + Math.random() * 2.5,
      });
    }
  }, [currentLyricLine, currentLyricWord]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let lastTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || window.innerWidth;
      const h = parent?.clientHeight || window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement ?? canvas);

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (document.visibilityState === 'hidden') return;

      const dt = (now - lastTime) / 1000;
      if (batterySaver && dt < 1 / 24) return;
      lastTime = now;

      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 600;
      ctx.clearRect(0, 0, w, h);

      const audio = isPlaying ? audioAnalyzer.getData() : null;
      const boost = 1 + (audio ? audio.bass * audioResp * 1.5 : 0);

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt * boost;
        p.y += p.vy * dt * boost;
        p.vy += 18 * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.75})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      particlesRef.current = [];
    };
  }, [audioResp, batterySaver, isPlaying]);

  return (
    <div className="relative flex h-full w-full items-center justify-center select-none" style={{ fontFamily }}>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="relative z-10 flex max-w-4xl flex-wrap justify-center gap-x-4 gap-y-2 px-8 text-center">
        {words.map((word, idx) => {
          const isActive = idx === currentLyricWord;
          return (
            <span
              key={`${currentLyricLine}-${idx}`}
              className="text-4xl font-semibold transition-all duration-300 md:text-5xl"
              style={{
                color: isActive ? '#ffffff' : 'rgba(255,255,255,0.35)',
                transform: isActive ? 'scale(1.12)' : 'scale(1)',
                textShadow: isActive ? `0 0 26px ${accentColor}` : 'none',
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. WAVE MODE (Harmonic Wave + Words)                                       */
/* -------------------------------------------------------------------------- */
export const WaveLyricsMode: React.FC<LyricsModeProps> = ({
  accentColor = '#a5b4fc',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { currentLyricLine, currentLyricWord, words, fontFamily, isPlaying } =
    useActiveLyricsData();
  const batterySaver = useStudioStore((s) => s.batterySaver);
  const audioResp = useStudioStore((s) => s.audioResponsiveness);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || window.innerWidth;
      const h = parent?.clientHeight || window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement ?? canvas);

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (document.visibilityState === 'hidden') return;

      const dt = (now - lastTime) / 1000;
      if (batterySaver && dt < 1 / 24) return;
      lastTime = now;
      elapsed += dt;

      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 600;
      ctx.clearRect(0, 0, w, h);

      const audio = isPlaying ? audioAnalyzer.getData() : null;
      const amp = 22 + (audio ? audio.bass * audioResp * 75 : 0);

      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y =
          h * 0.5 +
          Math.sin(x * 0.008 + elapsed * 2.2) * amp +
          Math.cos(x * 0.015 - elapsed * 1.4) * (amp * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [audioResp, batterySaver, isPlaying]);

  return (
    <div className="relative flex h-full w-full items-center justify-center select-none" style={{ fontFamily }}>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="relative z-10 flex max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-4 px-8">
        {words.map((word, idx) => {
          const isActive = idx === currentLyricWord;
          const waveY = Math.sin(idx * 0.9) * 14;
          return (
            <span
              key={`${currentLyricLine}-${idx}`}
              className="inline-block text-3xl font-medium transition-all duration-300 md:text-4xl"
              style={{
                transform: `translateY(${isActive ? waveY - 18 : waveY}px) scale(${isActive ? 1.22 : 0.95})`,
                color: isActive ? '#ffffff' : 'rgba(255,255,255,0.4)',
                textShadow: isActive ? `0 0 24px ${accentColor}` : 'none',
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export function renderLyricsMode(
  mode: VisualizationMode,
  accentColor?: string
): React.ReactNode {
  switch (mode) {
    case 'cinematic':
      return <CinematicLyricsMode accentColor={accentColor} />;
    case 'floating':
      return <FloatingLyricsMode accentColor={accentColor} />;
    case 'karaoke':
      return <KaraokeLyricsMode accentColor={accentColor} />;
    case 'minimal':
      return <MinimalLyricsMode accentColor={accentColor} />;
    case 'brat':
      return <BratLyricsMode accentColor={accentColor} />;
    case 'glow-rain':
      return <GlowRainLyricsMode accentColor={accentColor} />;
    case 'messages':
      return <MessagesLyricsMode accentColor={accentColor} />;
    case 'particle':
      return <ParticleLyricsMode accentColor={accentColor} />;
    case 'wave':
      return <WaveLyricsMode accentColor={accentColor} />;
    default:
      return null;
  }
}
