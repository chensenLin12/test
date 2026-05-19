import { useEffect, useState } from 'react';
import { api } from '../api/client';
import VideoCard, { Video } from '../components/VideoCard';
import { useUserStore } from '../store/user';

interface Props {
  type: 'favorites' | 'history';
}

export default function MyList({ type }: Props) {
  const user = useUserStore((s) => s.user);
  const [list, setList] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .get(type === 'favorites' ? '/videos/my/favorites' : '/videos/my/history')
      .then(({ data }) => setList(data.list))
      .finally(() => setLoading(false));
  }, [type, user]);

  if (!user) return <div className="empty">请先登录</div>;

  return (
    <div>
      <h2 style={{ margin: '0 0 20px 0' }}>
        {type === 'favorites' ? '我的收藏' : '历史记录'}
      </h2>
      {loading ? (
        <div className="empty">加载中...</div>
      ) : list.length === 0 ? (
        <div className="empty">空空如也～</div>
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
