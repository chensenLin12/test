import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUserStore } from '../store/user';

export default function Register() {
  const [username, setUsername] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const register = useUserStore((s) => s.register);
  const loading = useUserStore((s) => s.loading);
  const navigate = useNavigate();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== password2) return setError('两次输入的密码不一致');
    try {
      await register(username, password, nickname);
      navigate('/');
    } catch (err: any) {
      setError(err.userMessage || '注册失败');
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit}>
        <h2>加入 BiliClone</h2>
        <div className="subtitle">创建账号开启你的视频之旅</div>

        {error && <div className="error-msg">{error}</div>}

        <div className="form-group">
          <label>用户名 (3-20 位)</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="用于登录的账号" />
        </div>
        <div className="form-group">
          <label>昵称 (选填)</label>
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="留空则与用户名相同" />
        </div>
        <div className="form-group">
          <label>密码 (至少 6 位)</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="form-group">
          <label>确认密码</label>
          <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
        </div>
        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? '注册中...' : '注 册'}
        </button>
        <div style={{ marginTop: 16, color: 'var(--bili-text-sub)', fontSize: 13, textAlign: 'center' }}>
          已有账号？<Link to="/login" style={{ color: 'var(--bili-pink)' }}>立即登录</Link>
        </div>
      </form>
    </div>
  );
}
