import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

export interface Danmaku {
  id?: number;
  content: string;
  time: number;
  color?: string;
  mode?: number; // 0=滚动 4=底部 5=顶部
  fontSize?: number;
}

interface Props {
  src: string;
  poster?: string;
  danmakus: Danmaku[];
  onTimeUpdate?: (t: number) => void;
}

export interface PlayerHandle {
  getCurrentTime: () => number;
  pushDanmaku: (d: Danmaku) => void;
  play: () => void;
  pause: () => void;
}

interface ActiveDm {
  key: number;
  dm: Danmaku;
  x: number;
  y: number;
  width: number;
  speed: number;
  spawnAt: number;
  expireAt: number;
}

const ROLLING_DURATION = 8; // 秒
const FIXED_DURATION = 4; // 顶部/底部弹幕停留秒数

const DanmakuPlayer = forwardRef<PlayerHandle, Props>(function DanmakuPlayer(
  { src, poster, danmakus, onTimeUpdate },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<Map<number, ActiveDm>>(new Map());
  const lastShownIndexRef = useRef(0);
  const sortedRef = useRef<Danmaku[]>([]);
  const tracksRollingRef = useRef<number[]>([]); // 每行最后一个滚动弹幕的右侧位置时间戳
  const tracksTopRef = useRef<number[]>([]);
  const tracksBottomRef = useRef<number[]>([]);
  const keyCounterRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showDm, setShowDm] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [renderTick, setRenderTick] = useState(0);

  useImperativeHandle(ref, () => ({
    getCurrentTime: () => videoRef.current?.currentTime || 0,
    play: () => videoRef.current?.play(),
    pause: () => videoRef.current?.pause(),
    pushDanmaku: (d: Danmaku) => {
      const v = videoRef.current;
      const time = v ? v.currentTime : 0;
      const dm = { ...d, time };
      sortedRef.current.push(dm);
      sortedRef.current.sort((a, b) => a.time - b.time);
      spawn(dm, true);
    },
  }));

  useEffect(() => {
    sortedRef.current = [...danmakus].sort((a, b) => a.time - b.time);
    lastShownIndexRef.current = 0;
    activeRef.current.clear();
    tracksRollingRef.current = [];
    tracksTopRef.current = [];
    tracksBottomRef.current = [];
    setRenderTick((t) => t + 1);
  }, [danmakus]);

  function getTrackHeight() {
    const h = canvasRef.current?.clientHeight || 360;
    return Math.max(24, Math.min(32, Math.floor(h / 14)));
  }

  function spawn(dm: Danmaku, force = false) {
    if (!showDm && !force) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    const trackH = getTrackHeight();
    const maxTracks = Math.max(4, Math.floor(H * 0.7 / trackH));
    const fontSize = dm.fontSize || 24;
    const estWidth = (dm.content.length * fontSize) * 0.6 + 8;
    const speed = (W + estWidth) / ROLLING_DURATION; // px/sec
    const now = performance.now() / 1000;

    const key = ++keyCounterRef.current;

    let y = 0;
    if (!dm.mode || dm.mode === 0) {
      // rolling: pick a track where the last item's right edge already entered canvas
      let track = -1;
      for (let i = 0; i < maxTracks; i++) {
        const free = tracksRollingRef.current[i] || 0;
        if (now >= free) {
          track = i;
          break;
        }
      }
      if (track === -1) {
        // pick the smallest one
        let smallest = 0;
        for (let i = 1; i < maxTracks; i++) {
          if ((tracksRollingRef.current[i] || 0) < (tracksRollingRef.current[smallest] || 0)) smallest = i;
        }
        track = smallest;
      }
      // when this danmaku will fully clear the right edge: time when its right side (start at W, width estWidth) leaves left edge is irrelevant for spacing; we want the gap such that two consecutive danmakus in same track don't collide. They collide if the next one's leading edge reaches the prev one's tail. Use a simpler: free time = now + estWidth/speed + small gap
      tracksRollingRef.current[track] = now + estWidth / speed + 0.3;
      y = track * trackH + 4;
      activeRef.current.set(key, {
        key,
        dm,
        x: W,
        y,
        width: estWidth,
        speed,
        spawnAt: now,
        expireAt: now + ROLLING_DURATION,
      });
    } else if (dm.mode === 5) {
      // top
      let track = -1;
      for (let i = 0; i < maxTracks; i++) {
        const free = tracksTopRef.current[i] || 0;
        if (now >= free) { track = i; break; }
      }
      if (track === -1) track = 0;
      tracksTopRef.current[track] = now + FIXED_DURATION;
      y = track * trackH + 4;
      activeRef.current.set(key, {
        key, dm, x: (W - estWidth) / 2, y, width: estWidth, speed: 0,
        spawnAt: now, expireAt: now + FIXED_DURATION,
      });
    } else if (dm.mode === 4) {
      // bottom
      let track = -1;
      for (let i = 0; i < maxTracks; i++) {
        const free = tracksBottomRef.current[i] || 0;
        if (now >= free) { track = i; break; }
      }
      if (track === -1) track = 0;
      tracksBottomRef.current[track] = now + FIXED_DURATION;
      y = H - (track + 1) * trackH - 60; // 距底部留出控件位置
      activeRef.current.set(key, {
        key, dm, x: (W - estWidth) / 2, y, width: estWidth, speed: 0,
        spawnAt: now, expireAt: now + FIXED_DURATION,
      });
    }
    setRenderTick((t) => t + 1);
  }

  useEffect(() => {
    function loop() {
      const v = videoRef.current;
      if (!v) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      const t = v.currentTime;
      const now = performance.now() / 1000;

      // 处理 seek（往回跳）或暂停时不刷新
      if (Math.abs(t - lastTimeRef.current) > 1.5) {
        // seek
        activeRef.current.clear();
        tracksRollingRef.current = [];
        tracksTopRef.current = [];
        tracksBottomRef.current = [];
        // 重新定位 lastShownIndex
        lastShownIndexRef.current = sortedRef.current.findIndex((d) => d.time >= t);
        if (lastShownIndexRef.current < 0) lastShownIndexRef.current = sortedRef.current.length;
      }
      lastTimeRef.current = t;

      // 仅在播放中产生新弹幕
      if (!v.paused && !v.ended && showDm) {
        const list = sortedRef.current;
        while (
          lastShownIndexRef.current < list.length &&
          list[lastShownIndexRef.current].time <= t
        ) {
          const dm = list[lastShownIndexRef.current];
          if (t - dm.time < 2) spawn(dm); // 仅近时间内的，避免一次性溢出
          lastShownIndexRef.current++;
        }
      }

      // 更新位置 & 清理过期
      let changed = false;
      for (const [k, a] of activeRef.current) {
        if (now >= a.expireAt) {
          activeRef.current.delete(k);
          changed = true;
          continue;
        }
        if (a.speed > 0 && !v.paused) {
          a.x -= a.speed * (1 / 60);
          changed = true;
        }
      }
      if (changed) setRenderTick((t) => t + 1);

      rafRef.current = requestAnimationFrame(loop);
    }
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDm]);

  useEffect(() => {
    function onFsChange() {
      setFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  }

  function onSeek(e: React.MouseEvent<HTMLDivElement>) {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    v.currentTime = ratio * duration;
  }

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen();
  }

  function fmt(t: number) {
    if (!isFinite(t)) return '0:00';
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  return (
    <div className="player-container" ref={containerRef} onDoubleClick={toggleFullscreen}>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        crossOrigin="anonymous"
        onClick={togglePlay}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => setDuration((e.currentTarget as HTMLVideoElement).duration)}
        onTimeUpdate={(e) => {
          const t = (e.currentTarget as HTMLVideoElement).currentTime;
          setCurrentTime(t);
          onTimeUpdate?.(t);
        }}
        onVolumeChange={(e) => {
          const v = e.currentTarget as HTMLVideoElement;
          setVolume(v.volume);
          setMuted(v.muted);
        }}
      />
      <div className="danmaku-canvas" ref={canvasRef}>
        {[...activeRef.current.values()].map((a) => (
          <div
            key={a.key}
            className="danmaku-item"
            style={{
              left: a.x + 'px',
              top: a.y + 'px',
              color: a.dm.color || '#fff',
              fontSize: (a.dm.fontSize || 24) + 'px',
            }}
          >
            {a.dm.content}
          </div>
        ))}
      </div>

      <div className="player-controls">
        <div className="progress-bar" onClick={onSeek}>
          <div
            className="progress-bar-fill"
            style={{ width: duration ? (currentTime / duration) * 100 + '%' : '0%' }}
          />
        </div>
        <div className="controls-row">
          <button onClick={togglePlay} title={playing ? '暂停' : '播放'}>
            {playing ? '⏸' : '▶'}
          </button>
          <span>{fmt(currentTime)} / {fmt(duration)}</span>
          <button onClick={() => setShowDm((v) => !v)} title="弹幕开关">
            {showDm ? '弹幕开' : '弹幕关'}
          </button>
          <button
            onClick={() => {
              const v = videoRef.current;
              if (v) v.muted = !v.muted;
            }}
          >
            {muted || volume === 0 ? '🔇' : '🔊'}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = videoRef.current;
              if (v) {
                v.volume = Number(e.target.value);
                v.muted = Number(e.target.value) === 0;
              }
            }}
            style={{ width: 80 }}
          />
          <span className="controls-spacer" />
          <select
            onChange={(e) => {
              const v = videoRef.current;
              if (v) v.playbackRate = Number(e.target.value);
            }}
            defaultValue="1"
            style={{ background: 'transparent', color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 4, padding: '2px 4px' }}
          >
            <option value="0.5">0.5x</option>
            <option value="0.75">0.75x</option>
            <option value="1">1.0x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2.0x</option>
          </select>
          <button onClick={toggleFullscreen}>{fullscreen ? '⤢' : '⛶'}</button>
        </div>
      </div>
    </div>
  );
});

export default DanmakuPlayer;
