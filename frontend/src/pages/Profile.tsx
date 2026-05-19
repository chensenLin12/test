import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import VideoCard, { Video } from '../components/VideoCard';
import { useUserStore } from '../store/user';
import { useToast } from '../components/Toast';

interface ProfileUser {
  id: number;
  username: string;
  nickname: string;
  avatar: string;
  bio: string;
  level: number;
  coins: number;
  created_at: number;
}

interface Stats {
  videoCount: number;
  followingCount: number;
  followerCount: number;
}

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const me = useUserStore((s) => s.user);
  const toast = useToast();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get(`/users/${id}`).then(({ data }) => {
      setUser(data.user);
      setStats(data.stats);
    });
    api.get(`/videos/user/${id}/videos`).then(({ data }) => setVideos(data.list));
    if (me && Number(id) !== me.id) {
      api.get(`/users/${id}/follow-status`).then(({ data }) => setFollowing(data.following)).catch(() => {});
    }
  }, [id, me]);

  async function toggleFollow() {
    if (!me) return toast.show('请先登录');
    try {
      const { data } = await api.post(`/users/${id}/follow`);
      setFollowing(data.following);
      toast.show(data.following ? '已关注' : '已取消关注');
    } catch (e: any) {
      toast.show(e.userMessage || '操作失败');
    }
  }

  if (!user) return <div className="empty">加载中...</div>;

  return (
    <div>
      <div className="profile-header">
        <div className="avatar">
          <img src={user.avatar} alt="" />
        </div>
        <div className="profile-info" style={{ flex: 1 }}>
          <h2>
            {user.nickname} <span style={{ color: 'var(--bili-pink)', fontSize: 14 }}>Lv.{user.level}</span>
          </h2>
          <div className="bio">{user.bio}</div>
          <div className="profile-stats">
            <span><strong>{stats?.videoCount ?? 0}</strong> 投稿</span>
            <span><strong>{stats?.followerCount ?? 0}</strong> 粉丝</span>
            <span><strong>{stats?.followingCount ?? 0}</strong> 关注</span>
            <span>🪙 <strong>{user.coins}</strong> 硬币</span>
          </div>
        </div>
        {me && me.id !== user.id && (
          <button
            className={following ? 'btn btn-ghost' : 'btn btn-primary'}
            onClick={toggleFollow}
          >
            {following ? '已关注' : '+ 关注'}
          </button>
        )}
      </div>

      <h3 style={{ margin: '24px 0 12px 0' }}>TA 的投稿 ({videos.length})</h3>
      {videos.length === 0 ? (
        <div className="empty">还没有投稿过视频</div>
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
