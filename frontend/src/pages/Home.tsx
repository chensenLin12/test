import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import VideoCard, { Video } from '../components/VideoCard';

const CATEGORIES = ['全部', '动画', '番剧', '国创', '音乐', '舞蹈', '游戏', '知识', '科技', '运动', '汽车', '生活', '美食', '娱乐', '影视'];
const SORTS = [
  { key: 'hot', label: '最热' },
  { key: 'new', label: '最新' },
  { key: 'likes', label: '点赞最多' },
];

export default function Home() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '全部';
  const sort = params.get('sort') || 'hot';
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .get('/videos', { params: { category, sort, pageSize: 60 } })
      .then(({ data }) => {
        if (alive) setVideos(data.list);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [category, sort]);

  function setCategory(c: string) {
    const p = new URLSearchParams(params);
    if (c === '全部') p.delete('category');
    else p.set('category', c);
    setParams(p);
  }

  function setSort(s: string) {
    const p = new URLSearchParams(params);
    p.set('sort', s);
    setParams(p);
  }

  return (
    <div>
      <div className="hero-banner">
        <h1>欢迎来到 BiliClone</h1>
        <p>你感兴趣的视频都在这里 · 用 ❤️ 打造的 B 站克隆项目</p>
      </div>

      <div className="category-tabs">
        {CATEGORIES.map((c) => (
          <span
            key={c}
            className={'category-tab' + (category === c ? ' active' : '')}
            onClick={() => setCategory(c)}
          >
            {c}
          </span>
        ))}
      </div>

      <div className="category-tabs" style={{ marginBottom: 24 }}>
        {SORTS.map((s) => (
          <span
            key={s.key}
            className={'category-tab' + (sort === s.key ? ' active' : '')}
            onClick={() => setSort(s.key)}
          >
            {s.label}
          </span>
        ))}
      </div>

      {loading ? (
        <div className="empty">加载中...</div>
      ) : videos.length === 0 ? (
        <div className="empty">暂无视频，快去投稿吧～</div>
      ) : (
        <div className="video-grid">
          {videos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
