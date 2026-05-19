import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import DanmakuPlayer, { Danmaku, PlayerHandle } from '../components/DanmakuPlayer';
import { formatCount } from '../components/VideoCard';
import { useUserStore } from '../store/user';
import { useToast } from '../components/Toast';

interface VideoDetail {
  id: number;
  bvid: string;
  title: string;
  description: string;
  cover: string;
  url: string;
  category: string;
  tags: string;
  views: number;
  likes: number;
  coins: number;
  favorites: number;
  danmaku_count: number;
  created_at: number;
  author: { id: number; nickname: string; avatar: string };
}

interface UserActions {
  liked: boolean;
  coined: number;
  favorited: boolean;
  followed: boolean;
}

interface CommentItem {
  id: number;
  content: string;
  likes: number;
  liked: boolean;
  created_at: number;
  user: { id: number; nickname: string; avatar: string };
  replyToUser?: { id: number; nickname: string } | null;
  replies: CommentItem[];
}

const COLORS = ['#ffffff', '#ff7878', '#ffd700', '#7fffd4', '#87cefa', '#ff69b4', '#90ee90'];

export default function VideoPlay() {
  const { bvid } = useParams<{ bvid: string }>();
  const user = useUserStore((s) => s.user);
  const refreshUser = useUserStore((s) => s.refresh);
  const toast = useToast();

  const [video, setVideo] = useState<VideoDetail | null>(null);
  const [actions, setActions] = useState<UserActions>({ liked: false, coined: 0, favorited: false, followed: false });
  const [danmakus, setDanmakus] = useState<Danmaku[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [dmText, setDmText] = useState('');
  const [dmColor, setDmColor] = useState('#ffffff');
  const [dmMode, setDmMode] = useState(0);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [replyText, setReplyText] = useState('');

  const playerRef = useRef<PlayerHandle>(null);
  const lastReportRef = useRef(0);

  useEffect(() => {
    if (!bvid) return;
    api.get(`/videos/${bvid}`).then(({ data }) => {
      setVideo(data.video);
      setActions(data.userActions);
    });
    api.get(`/danmaku/${bvid}`).then(({ data }) => setDanmakus(data.list));
    api.get(`/comments/${bvid}`).then(({ data }) => setComments(data.list));
  }, [bvid]);

  function onTimeUpdate(t: number) {
    if (!user || !bvid) return;
    if (t - lastReportRef.current > 10) {
      lastReportRef.current = t;
      api.post(`/videos/${bvid}/history`, { progress: t }).catch(() => {});
    }
  }

  async function sendDanmaku() {
    if (!user) return toast.show('请先登录');
    const text = dmText.trim();
    if (!text) return;
    const t = playerRef.current?.getCurrentTime() || 0;
    try {
      const { data } = await api.post(`/danmaku/${bvid}`, {
        content: text,
        time: t,
        color: dmColor,
        mode: dmMode,
      });
      playerRef.current?.pushDanmaku({ ...data.danmaku });
      setDanmakus((arr) => [...arr, data.danmaku]);
      setDmText('');
      if (video) setVideo({ ...video, danmaku_count: video.danmaku_count + 1 });
    } catch (e: any) {
      toast.show(e.userMessage || '发送失败');
    }
  }

  async function onLike() {
    if (!user) return toast.show('请先登录');
    try {
      const { data } = await api.post(`/videos/${bvid}/like`);
      setActions((a) => ({ ...a, liked: data.liked }));
      if (video) setVideo({ ...video, likes: data.likes });
    } catch (e: any) {
      toast.show(e.userMessage || '操作失败');
    }
  }

  async function onCoin() {
    if (!user) return toast.show('请先登录');
    if (actions.coined >= 2) return toast.show('已投过 2 个硬币啦');
    try {
      const { data } = await api.post(`/videos/${bvid}/coin`, { amount: 1 });
      setActions((a) => ({ ...a, coined: data.coined }));
      if (video) setVideo({ ...video, coins: data.coins });
      refreshUser();
      toast.show('投币成功，感谢支持！');
    } catch (e: any) {
      toast.show(e.userMessage || '投币失败');
    }
  }

  async function onFavorite() {
    if (!user) return toast.show('请先登录');
    try {
      const { data } = await api.post(`/videos/${bvid}/favorite`);
      setActions((a) => ({ ...a, favorited: data.favorited }));
      if (video) setVideo({ ...video, favorites: data.favorites });
    } catch (e: any) {
      toast.show(e.userMessage || '操作失败');
    }
  }

  async function onFollow() {
    if (!user) return toast.show('请先登录');
    if (!video) return;
    if (video.author.id === user.id) return toast.show('不能关注自己');
    try {
      const { data } = await api.post(`/users/${video.author.id}/follow`);
      setActions((a) => ({ ...a, followed: data.following }));
      toast.show(data.following ? '已关注' : '已取消关注');
    } catch (e: any) {
      toast.show(e.userMessage || '操作失败');
    }
  }

  async function onSendComment() {
    if (!user) return toast.show('请先登录');
    const text = newComment.trim();
    if (!text) return;
    try {
      const { data } = await api.post(`/comments/${bvid}`, { content: text });
      setComments((c) => [data.comment, ...c]);
      setNewComment('');
    } catch (e: any) {
      toast.show(e.userMessage || '发送失败');
    }
  }

  async function onSendReply() {
    if (!user || !replyTo) return;
    const text = replyText.trim();
    if (!text) return;
    try {
      const { data } = await api.post(`/comments/${bvid}`, {
        content: text,
        parentId: replyTo.id,
        replyToUser: replyTo.user.id,
      });
      setComments((arr) =>
        arr.map((c) =>
          c.id === replyTo.id ? { ...c, replies: [...c.replies, data.comment] } : c,
        ),
      );
      setReplyText('');
      setReplyTo(null);
    } catch (e: any) {
      toast.show(e.userMessage || '发送失败');
    }
  }

  async function onLikeComment(c: CommentItem, parent?: CommentItem) {
    if (!user) return toast.show('请先登录');
    try {
      const { data } = await api.post(`/comments/${bvid}/like/${c.id}`);
      setComments((arr) =>
        arr.map((top) => {
          if (top.id === c.id) return { ...top, liked: data.liked, likes: data.likes };
          if (parent && top.id === parent.id) {
            return {
              ...top,
              replies: top.replies.map((r) =>
                r.id === c.id ? { ...r, liked: data.liked, likes: data.likes } : r,
              ),
            };
          }
          return top;
        }),
      );
    } catch (e: any) {
      toast.show(e.userMessage || '操作失败');
    }
  }

  if (!video) return <div className="empty">加载中...</div>;

  return (
    <div className="player-page">
      <div>
        <DanmakuPlayer
          ref={playerRef}
          src={video.url}
          poster={video.cover}
          danmakus={danmakus}
          onTimeUpdate={onTimeUpdate}
        />

        <div className="danmaku-bar">
          <div className="color-picker">
            {COLORS.map((c) => (
              <span
                key={c}
                style={{ background: c, borderColor: dmColor === c ? '#fb7299' : 'transparent' }}
                className={dmColor === c ? 'active' : ''}
                onClick={() => setDmColor(c)}
                title={c}
              />
            ))}
          </div>
          <select value={dmMode} onChange={(e) => setDmMode(Number(e.target.value))}>
            <option value={0}>滚动</option>
            <option value={5}>顶部</option>
            <option value={4}>底部</option>
          </select>
          <input
            placeholder="发个友善的弹幕见证当下"
            value={dmText}
            onChange={(e) => setDmText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendDanmaku()}
            maxLength={100}
          />
          <button className="btn btn-primary" onClick={sendDanmaku}>发送</button>
        </div>

        <div className="video-info">
          <h1>{video.title}</h1>
          <div className="video-meta">
            <span>📅 {new Date(video.created_at).toLocaleString()}</span>
            <span>📂 {video.category}</span>
            <span>▶ {formatCount(video.views)} 播放</span>
            <span>💬 {formatCount(video.danmaku_count)} 弹幕</span>
          </div>

          <div className="video-actions">
            <div className={'video-action' + (actions.liked ? ' active' : '')} onClick={onLike}>
              <div className="video-action-icon">👍</div>
              <div>{formatCount(video.likes)}</div>
              <div>{actions.liked ? '已点赞' : '点赞'}</div>
            </div>
            <div className={'video-action' + (actions.coined ? ' active' : '')} onClick={onCoin}>
              <div className="video-action-icon">🪙</div>
              <div>{formatCount(video.coins)}</div>
              <div>{actions.coined ? `已投 ${actions.coined} 币` : '投币'}</div>
            </div>
            <div className={'video-action' + (actions.favorited ? ' active' : '')} onClick={onFavorite}>
              <div className="video-action-icon">⭐</div>
              <div>{formatCount(video.favorites)}</div>
              <div>{actions.favorited ? '已收藏' : '收藏'}</div>
            </div>
            <div className="video-action" onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              toast.show('链接已复制');
            }}>
              <div className="video-action-icon">🔗</div>
              <div>—</div>
              <div>分享</div>
            </div>
          </div>

          <div className="video-author-bar">
            <Link to={`/user/${video.author.id}`} className="avatar">
              <img src={video.author.avatar} alt="" />
            </Link>
            <div style={{ flex: 1 }}>
              <Link to={`/user/${video.author.id}`} className="name">
                {video.author.nickname}
              </Link>
              <span className="level">Lv.5</span>
              <div style={{ color: 'var(--bili-text-light)', fontSize: 12, marginTop: 2 }}>
                {video.tags || '暂无标签'}
              </div>
            </div>
            {user && user.id !== video.author.id && (
              <button
                className={actions.followed ? 'btn btn-ghost' : 'btn btn-primary'}
                onClick={onFollow}
              >
                {actions.followed ? '已关注' : '+ 关注'}
              </button>
            )}
          </div>

          <div className="video-description">{video.description}</div>
        </div>

        <div className="comments-block">
          <h3>评论 {comments.length}</h3>
          <div className="comment-input">
            {user ? (
              <div className="avatar">
                <img src={user.avatar} alt="" />
              </div>
            ) : (
              <div className="avatar" />
            )}
            <textarea
              placeholder={user ? '善语结善缘，恶语伤人心' : '请先登录后发表评论'}
              disabled={!user}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength={500}
            />
            <button
              className="btn btn-primary"
              onClick={onSendComment}
              disabled={!user || !newComment.trim()}
              style={{ alignSelf: 'flex-end' }}
            >
              发布
            </button>
          </div>

          {comments.map((c) => (
            <div className="comment-item" key={c.id}>
              <Link to={`/user/${c.user.id}`} className="avatar">
                <img src={c.user.avatar} alt="" />
              </Link>
              <div className="comment-body">
                <div className="comment-author">{c.user.nickname}</div>
                <div className="comment-content">{c.content}</div>
                <div className="comment-meta">
                  <span>{relTime(c.created_at)}</span>
                  <button
                    className={c.liked ? 'liked' : ''}
                    onClick={() => onLikeComment(c)}
                  >
                    {c.liked ? '♥' : '♡'} {c.likes || ''}
                  </button>
                  <button
                    onClick={() => {
                      setReplyTo(replyTo?.id === c.id ? null : c);
                      setReplyText('');
                    }}
                  >
                    回复
                  </button>
                </div>

                {(c.replies.length > 0 || replyTo?.id === c.id) && (
                  <div className="replies">
                    {c.replies.map((r) => (
                      <div className="reply-item" key={r.id}>
                        <span className="reply-author">{r.user.nickname}</span>
                        {r.replyToUser && (
                          <>
                            <span className="reply-target">回复</span>
                            <span className="reply-to">@{r.replyToUser.nickname}</span>
                          </>
                        )}
                        ：{r.content}
                        <div className="comment-meta" style={{ marginTop: 2 }}>
                          <span>{relTime(r.created_at)}</span>
                          <button
                            className={r.liked ? 'liked' : ''}
                            onClick={() => onLikeComment(r, c)}
                          >
                            {r.liked ? '♥' : '♡'} {r.likes || ''}
                          </button>
                        </div>
                      </div>
                    ))}
                    {replyTo?.id === c.id && user && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        <input
                          style={{ flex: 1, padding: '6px 10px', border: '1px solid var(--bili-border)', borderRadius: 4 }}
                          placeholder={`回复 @${c.user.nickname}`}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && onSendReply()}
                        />
                        <button className="btn btn-primary" onClick={onSendReply}>回复</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {comments.length === 0 && <div className="empty">还没有评论，快来抢沙发！</div>}
        </div>
      </div>

      <aside className="sidebar">
        <h3>实时弹幕 ({danmakus.length})</h3>
        <div className="danmaku-list">
          {danmakus.length === 0 && <div style={{ color: 'var(--bili-text-light)', padding: 12 }}>暂无弹幕，发个弹幕和大家一起玩吧～</div>}
          {danmakus.slice(-200).reverse().map((d, i) => (
            <div className="danmaku-list-item" key={d.id ?? i}>
              <span style={{ color: d.color || '#333' }}>{d.content}</span>
              <span className="time">{fmt(d.time)}</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

function fmt(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function relTime(ts: number) {
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} 天前`;
  return new Date(ts).toLocaleDateString();
}
