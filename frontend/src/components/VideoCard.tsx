import { Link } from 'react-router-dom';

export interface Video {
  id: number;
  bvid: string;
  title: string;
  cover: string;
  duration?: number;
  views: number;
  likes: number;
  danmaku_count: number;
  author: { id: number; nickname: string; avatar: string };
  category?: string;
}

export function formatCount(n: number) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  return String(n);
}

export function formatDuration(sec: number) {
  if (!sec) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function VideoCard({ video }: { video: Video }) {
  return (
    <Link to={`/video/${video.bvid}`} className="video-card">
      <div className="video-card-cover">
        <img src={video.cover} alt={video.title} loading="lazy" />
        {video.duration ? (
          <div className="video-card-duration">{formatDuration(video.duration)}</div>
        ) : null}
        <div className="video-card-stats">
          <span>▶ {formatCount(video.views)}</span>
          <span>💬 {formatCount(video.danmaku_count)}</span>
        </div>
      </div>
      <div className="video-card-info">
        <div className="video-card-title">{video.title}</div>
        <div className="video-card-author">
          <span>👤</span>
          <span>{video.author?.nickname}</span>
        </div>
      </div>
    </Link>
  );
}
