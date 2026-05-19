import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useUserStore } from '../store/user';
import { useToast } from '../components/Toast';

const CATEGORIES = ['综合', '动画', '番剧', '国创', '音乐', '舞蹈', '游戏', '知识', '科技', '运动', '汽车', '生活', '美食', '娱乐', '影视'];

export default function Upload() {
  const user = useUserStore((s) => s.user);
  const navigate = useNavigate();
  const toast = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('综合');
  const [tags, setTags] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);

  if (!user) {
    return (
      <div className="empty">
        <p>请先登录后再投稿</p>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!videoFile) return toast.show('请选择视频文件');
    if (!title.trim()) return toast.show('请填写标题');
    const form = new FormData();
    form.append('video', videoFile);
    if (coverFile) form.append('cover', coverFile);
    form.append('title', title);
    form.append('description', description);
    form.append('category', category);
    form.append('tags', tags);
    setUploading(true);
    try {
      const { data } = await api.post('/videos/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.show('投稿成功！');
      navigate(`/video/${data.video.bvid}`);
    } catch (err: any) {
      toast.show(err.userMessage || '上传失败');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="upload-page">
      <div className="upload-card">
        <h2>视频投稿</h2>

        <form onSubmit={onSubmit}>
          <div
            className="upload-dropzone"
            onClick={() => videoInputRef.current?.click()}
          >
            {videoFile ? (
              <div>
                <div style={{ fontSize: 16, marginBottom: 4 }}>✅ {videoFile.name}</div>
                <div style={{ color: 'var(--bili-text-light)' }}>
                  {(videoFile.size / 1024 / 1024).toFixed(2)} MB · 点击重新选择
                </div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 36 }}>📹</div>
                <div style={{ marginTop: 8, fontSize: 16 }}>点击选择视频文件</div>
                <div style={{ color: 'var(--bili-text-light)', marginTop: 4 }}>
                  支持 mp4 / webm 等常见格式，最大 500MB
                </div>
              </div>
            )}
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              hidden
              onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="form-group">
            <label>标题 *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
          </div>

          <div className="form-group">
            <label>分区</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>标签 (用英文逗号分隔)</label>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="如：搞笑,日常,vlog" />
          </div>

          <div className="form-group">
            <label>视频简介</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid var(--bili-border)',
                borderRadius: 6,
                outline: 'none',
                resize: 'vertical',
              }}
            />
          </div>

          <div className="form-group">
            <label>封面 (选填，留空将自动生成)</label>
            <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
          </div>

          <button className="btn btn-primary btn-block" disabled={uploading}>
            {uploading ? '上传中...' : '立即投稿'}
          </button>
        </form>
      </div>
    </div>
  );
}
