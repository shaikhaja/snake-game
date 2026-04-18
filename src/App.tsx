/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Binary, Disc3, ShieldAlert } from 'lucide-react';

// --- SYSTEM CONSTANTS ---
const GRID_SIZE = 21;
const TICK_RATE = 120; // MS PER CYCLE

const TRACKS = [
  { id: 1, title: 'AI_DIRGE_V1.wav', url: 'https://actions.google.com/sounds/v1/science_fiction/cybernetic_engine.ogg' },
  { id: 2, title: 'SYNTH_NOISE_99.mp3', url: 'https://actions.google.com/sounds/v1/science_fiction/alien_breath.ogg' },
  { id: 3, title: 'VOID_CHORD.flac', url: 'https://actions.google.com/sounds/v1/science_fiction/humming_background.ogg' }
];

// --- LOGIC ---
const generateFood = () => ({
  x: Math.floor(Math.random() * GRID_SIZE),
  y: Math.floor(Math.random() * GRID_SIZE)
});

export default function App() {
  // Game State
  const [snake, setSnake] = useState([{ x: 10, y: 10 }]);
  const [food, setFood] = useState(generateFood());
  const [direction, setDirection] = useState({ x: 0, y: -1 });
  const [score, setScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGamePaused, setIsGamePaused] = useState(false);
  
  // Audio State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // References for game loop to avoid stale state
  const directionRef = useRef(direction);
  const snakeRef = useRef(snake);
  const foodRef = useRef(food);
  const isGameOverRef = useRef(isGameOver);
  const isGamePausedRef = useRef(isGamePaused);

  useEffect(() => {
    directionRef.current = direction;
    snakeRef.current = snake;
    foodRef.current = food;
    isGameOverRef.current = isGameOver;
    isGamePausedRef.current = isGamePaused;
  }, [direction, snake, food, isGameOver, isGamePaused]);

  // Audio Handlers
  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const skipTrack = (dir: number) => {
    let next = currentTrackIndex + dir;
    if (next >= TRACKS.length) next = 0;
    if (next < 0) next = TRACKS.length - 1;
    setCurrentTrackIndex(next);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
      if (isPlaying) {
        audioRef.current.play();
      }
    }
  }, [currentTrackIndex]);

  // Input Handling for Game
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' || e.key === 'Escape') {
        setIsGamePaused(p => !p);
        return;
      }

      if (isGameOverRef.current || isGamePausedRef.current) return;

      const { x: dx, y: dy } = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (dy !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          if (dy !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          if (dx !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          if (dx !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Main Game Loop
  useEffect(() => {
    const loop = setInterval(() => {
      if (isGameOverRef.current || isGamePausedRef.current) return;

      const currentSnake = [...snakeRef.current];
      const head = { ...currentSnake[0] };
      const currentDir = directionRef.current;

      head.x += currentDir.x;
      head.y += currentDir.y;

      // Death bounds mapping
      if (
        head.x < 0 || head.x >= GRID_SIZE ||
        head.y < 0 || head.y >= GRID_SIZE ||
        currentSnake.some(segment => segment.x === head.x && segment.y === head.y)
      ) {
        setIsGameOver(true);
        return;
      }

      currentSnake.unshift(head); // New head

      // Check consume
      if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
        setScore(s => s + 1);
        setFood(generateFood()); // Re-gen
        // Do not pop tail, effectively growing
      } else {
        currentSnake.pop(); // Remove tail
      }

      setSnake(currentSnake);
    }, TICK_RATE);

    return () => clearInterval(loop);
  }, []);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setDirection({ x: 0, y: -1 });
    setFood(generateFood());
    setScore(0);
    setIsGameOver(false);
    setIsGamePaused(false);
  };

  const playSpecificTrack = (index: number) => {
    setCurrentTrackIndex(index);
    setIsPlaying(true);
  };

  return (
    <div id="game-container" className={`w-screen h-screen bg-[#050505] text-white font-sans overflow-hidden flex items-center justify-center p-4 md:p-8 ${isGameOver ? 'screen-tear' : ''}`}>
      {/* Background Effects */}
      <div id="scanlines" className="scanlines"></div>
      <div id="noise-overlay" className="noise"></div>
      <div id="crt-flicker" className="crt-flicker"></div>
      
      {/* Audio Engine */}
      <audio id="audio-engine" ref={audioRef} onEnded={() => skipTrack(1)} preload="auto" loop={false} />

      <div id="mainframe-grid" className="w-full max-w-[1024px] h-[768px] grid grid-cols-[280px_1fr_240px] grid-rows-[auto_1fr_auto] gap-5 relative z-10">
        
        {/* HEADER */}
        <header id="header-bar" className="col-span-full flex justify-between items-baseline border-b-2 border-neon-cyan pb-2.5">
          <div id="app-title" className="text-[48px] font-black uppercase tracking-[-2px] text-neon-cyan drop-shadow-[0_0_10px_rgba(0,255,255,0.5)] glitch-text" data-text="OS.SNAKE_PROTOCOL">
            OS.SNAKE_PROTOCOL
          </div>
          <div id="score-container" className="flex gap-10 font-mono">
            <div id="hi-score-box" className="text-right">
              <div className="text-[10px] text-neon-lime uppercase">Hi Score</div>
              <div id="hi-score-val" className="text-[24px] font-bold">008420</div>
            </div>
            <div id="score-box" className="text-right">
              <div className="text-[10px] text-neon-lime uppercase">Score</div>
              <div id="score-val" className="text-[24px] font-bold text-neon-lime drop-shadow-[0_0_5px_rgba(57,255,20,0.8)]">{score.toString().padStart(6, '0')}</div>
            </div>
          </div>
        </header>

        {/* LEFT SIDEBAR (Music) */}
        <aside id="audio-sidebar" className="flex flex-col gap-5">
          <div id="playlist-container">
            <div className="text-[11px] font-bold uppercase tracking-[2px] text-neon-pink mb-2.5">Up Next // Audio_Seq</div>
            <div className="flex flex-col gap-3">
              {TRACKS.map((track, idx) => (
                <div 
                  key={track.id} 
                  id={`track-item-${idx}`}
                  onClick={() => playSpecificTrack(idx)}
                  className={`p-[15px] bg-surface border-l-[3px] cursor-pointer transition-colors ${idx === currentTrackIndex ? 'border-neon-pink bg-neon-pink/10 shadow-[inset_0_0_10px_rgba(255,0,255,0.2)]' : 'border-transparent hover:border-white/20'}`}
                >
                  <div className="text-[14px] font-bold mb-1 truncate text-white">{track.title}</div>
                  <div className="text-[12px] opacity-60 text-neon-cyan">AI Gen // Sub-routine</div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* MAIN STAGE (Game) */}
        <main id="game-stage" className="flex flex-col items-center justify-center relative">
          <div id="snake-board" className="w-[440px] h-[440px] border-[4px] border-surface bg-black relative shadow-[0_0_30px_rgba(0,255,255,0.2)] overflow-hidden">
            
            {/* Background Grid Cells */}
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => (
              <div key={`bg-${i}`} id={`grid-cell-${i}`} className="absolute border-[0.5px] border-neon-cyan/10" style={{
                width: `${100/GRID_SIZE}%`, height: `${100/GRID_SIZE}%`,
                left: `${(i % GRID_SIZE) * 100 / GRID_SIZE}%`, top: `${Math.floor(i / GRID_SIZE) * 100 / GRID_SIZE}%`
              }} />
            ))}

            {/* Food */}
            <div 
              id="food-node"
              className="absolute bg-neon-pink rounded-full shadow-[0_0_12px_var(--color-neon-pink)] transition-all animate-pulse"
              style={{
                width: `${100/GRID_SIZE}%`, height: `${100/GRID_SIZE}%`,
                left: `${(food.x / GRID_SIZE) * 100}%`, top: `${(food.y / GRID_SIZE) * 100}%`,
              }}
            />

            {/* Snake */}
            {snake.map((segment, i) => (
              <div 
                key={i}
                id={`snake-segment-${i}`}
                className="absolute bg-neon-lime border border-black shadow-[0_0_8px_var(--color-neon-lime)]"
                style={{
                  width: `${100/GRID_SIZE}%`, height: `${100/GRID_SIZE}%`,
                  left: `${(segment.x / GRID_SIZE) * 100}%`, top: `${(segment.y / GRID_SIZE) * 100}%`,
                  zIndex: i === 0 ? 10 : 5
                }}
              />
            ))}

            {/* Game Over Overlay */}
            {isGameOver && (
              <div id="game-over-overlay" className="absolute inset-0 bg-[#050505]/95 flex items-center justify-center flex-col z-20 backdrop-blur-sm border border-neon-pink shadow-[inset_0_0_40px_var(--color-neon-pink)]">
                <ShieldAlert id="alert-icon" className="w-16 h-16 text-neon-pink mb-4 animate-pulse" />
                <h2 id="terminated-text" className="text-[40px] font-black uppercase mb-2 text-neon-pink tracking-tighter glitch-text" data-text="TERMINATED">TERMINATED</h2>
                <p id="final-score-text" className="text-white mb-6 font-mono opacity-80 text-xl">FINAL_SCORE: <span className="text-neon-lime drop-shadow-[0_0_5px_var(--color-neon-lime)]">{score.toString().padStart(6, '0')}</span></p>
                <button 
                  id="reboot-btn"
                  onClick={resetGame}
                  className="px-6 py-3 border-2 border-neon-cyan bg-black text-neon-cyan font-bold uppercase transition hover:bg-neon-cyan hover:text-black font-mono cursor-pointer shadow-[0_0_10px_var(--color-neon-cyan)] hover:shadow-[0_0_20px_var(--color-neon-cyan)]"
                >
                  Reboot_System
                </button>
              </div>
            )}

            {/* Paused Overlay */}
            {!isGameOver && isGamePaused && (
              <div id="pause-overlay" className="absolute inset-0 bg-[#050505]/80 flex items-center justify-center flex-col z-20 backdrop-blur-sm shadow-[inset_0_0_20px_var(--color-neon-cyan)]">
                <h2 id="suspended-text" className="text-[40px] font-black uppercase mb-6 text-neon-cyan tracking-tighter glitch-text" data-text="SUSPENDED">SUSPENDED</h2>
                <button 
                  id="resume-btn"
                  onClick={() => setIsGamePaused(false)}
                  className="px-6 py-3 border-2 border-neon-pink bg-black text-neon-pink font-bold uppercase transition hover:bg-neon-pink hover:text-black font-mono cursor-pointer shadow-[0_0_10px_var(--color-neon-pink)]"
                >
                  Resume_Protocol
                </button>
              </div>
            )}
          </div>
        </main>

        {/* RIGHT SIDEBAR (Visualizer) */}
        <aside id="visualizer-sidebar" className="flex flex-col justify-end gap-1 h-[440px] self-center">
          <div id="vis-label" className="text-[12px] font-bold uppercase tracking-[2px] text-neon-cyan mb-10 transform rotate-90 origin-left place-self-start ml-2 w-max">Output_Vis</div>
          {[80, 45, 95, 30, 60, 85, 20].map((w, i) => (
            <div key={i} id={`vis-bar-${i}`} className="w-full h-3 bg-surface rounded-[2px] overflow-hidden border border-white/5">
              <div id={`vis-fill-${i}`} className={`h-full rounded-[2px] bg-neon-pink transition-all duration-300 ${isPlaying ? 'opacity-100 animate-pulse' : 'opacity-30'}`} style={{ width: `${w}%` }}></div>
            </div>
          ))}
        </aside>

        {/* FOOTER (Controls Panel) */}
        <footer id="playback-footer" className="col-span-full bg-surface p-5 rounded-[4px] flex items-center justify-between border border-neon-pink shadow-[0_0_15px_rgba(255,0,255,0.15)]">
          
          <div id="now-playing-info" className="flex items-center gap-[15px] w-[300px]">
            <div id="album-art" className="w-[50px] h-[50px] bg-gradient-to-tr from-neon-pink to-neon-cyan flex-shrink-0 flex items-center justify-center overflow-hidden relative">
               <div id="album-ring" className={`absolute inset-0 border-[4px] border-black/50 rounded-full scale-[1.5] ${isPlaying ? 'animate-spin-slow' : ''}`} />
            </div>
            <div id="track-meta" className="min-w-0">
              <div id="footer-track-title" className="text-[16px] font-bold truncate text-neon-cyan">{TRACKS[currentTrackIndex].title}</div>
              <div id="footer-track-artist" className="text-[12px] text-neon-pink uppercase truncate">Daemon // Active</div>
            </div>
          </div>

          <div id="progress-container" className="flex-1 mx-10">
            <div id="progress-times" className="flex justify-between text-[12px] mb-[5px] font-mono text-white/80">
              <span id="time-current">{isPlaying ? "01:42" : "00:00"}</span>
              <span id="time-total">03:20</span>
            </div>
            <div id="progress-track" className="h-[6px] bg-white/10 w-full relative overflow-hidden">
              <div id="progress-fill" className="h-full bg-neon-cyan shadow-[0_0_10px_var(--color-neon-cyan)] transition-all duration-1000" style={{ width: isPlaying ? '45%' : '0%' }}></div>
            </div>
          </div>

          <div id="playback-controls" className="flex items-center gap-[30px]">
            <svg id="btn-prev" className="w-6 h-6 fill-white cursor-pointer hover:fill-neon-pink transition-colors" viewBox="0 0 24 24" onClick={() => skipTrack(-1)}><path d="M6 6h2v12H6zm3.5 6L18 18V6z"/></svg>
            <div id="btn-play-pause" className="w-12 h-12 bg-white rounded-full flex items-center justify-center cursor-pointer text-black hover:scale-105 transition-transform hover:shadow-[0_0_15px_white]" onClick={toggleAudio}>
              {isPlaying ? (
                <svg id="icon-pause" width="24" height="24" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
              ) : (
                <svg id="icon-play" width="24" height="24" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" style={{ marginLeft: '3px' }}/></svg>
              )}
            </div>
            <svg id="btn-next" className="w-6 h-6 fill-white cursor-pointer hover:fill-neon-cyan transition-colors" viewBox="0 0 24 24" onClick={() => skipTrack(1)}><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
          </div>
        </footer>

      </div>
    </div>
  );
}
