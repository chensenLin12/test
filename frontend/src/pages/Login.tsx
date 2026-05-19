import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUserStore } from '../store/user';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const login = useUserStore((s) => s.login);
  const loading = useUserStore((s) => s.loading);
  const navigate = useNavigate();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await login(username, password);
      navigate('/');
    } catch (err: any) {
      setError(err.userMessage || '登录失败');
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit}>
        <h2>欢迎回来</h2>
        <div className="subtitle">登录 BiliClone 账号继续观看</div>

        {error && <div className="error-msg">{error}</div>}

        <div className="form-group">
          <label>用户名</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="请输入用户名"
            autoFocus
          />
        </div>
        <div className="form-group">
          <label>密码</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="请输入密码"
          />
        </div>
        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? '登录中...' : '登 录'}
        </button>
        <div style={{ marginTop: 16, color: 'var(--bili-text-sub)', fontSize: 13, textAlign: 'center' }}>
          还没有账号？<Link to="/register" style={{ color: 'var(--bili-pink)' }}>立即注册</Link>
        </div>
        <div style={{ marginTop: 12, color: 'var(--bili-text-light)', fontSize: 12, textAlign: 'center' }}>
          演示账号：demo / 123456
        </div>
      </form>
    </div>
  );
}
