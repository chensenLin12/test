import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import VideoCard, { Video } from '../components/VideoCard';

export default function Search() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const [list, setList] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q) return;
    setLoading(true);
    api
      .get('/videos', { params: { q, pageSize: 60 } })
      .then(({ data }) => setList(data.list))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div>
      <h2 style={{ margin: '0 0 20px 0' }}>
        搜索 "<span style={{ color: 'var(--bili-pink)' }}>{q}</span>" 共 {list.length} 个结果
      </h2>
      {loading ? (
        <div className="empty">搜索中...</div>
      ) : list.length === 0 ? (
        <div className="empty">没有找到相关视频</div>
      ) : (
        <div className="video-grid">
          {list.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
