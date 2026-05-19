import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useUserStore } from '../store/user';

export default function Header() {
  const user = useUserStore((s) => s.user);
  const logout = useUserStore((s) => s.logout);
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const t = q.trim();
    if (!t) return;
    navigate('/search?q=' + encodeURIComponent(t));
  }

  return (
    <header className="bili-header">
      <div className="bili-header-inner">
        <Link to="/" className="bili-logo">
          <span className="bili-logo-icon">B</span>
          <span>BiliClone</span>
        </Link>

        <nav className="bili-nav">
          <NavLink to="/" end>首页</NavLink>
          <NavLink to="/?category=动画">动画</NavLink>
          <NavLink to="/?category=游戏">游戏</NavLink>
          <NavLink to="/?category=音乐">音乐</NavLink>
          <NavLink to="/?category=知识">知识</NavLink>
          <NavLink to="/?category=美食">美食</NavLink>
        </nav>

        <form className="bili-search" onSubmit={onSearch}>
          <input
            placeholder="搜索视频、UP主..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="submit">搜索</button>
        </form>

        <div className="bili-user-area">
          {user ? (
            <>
              <Link to="/upload" className="btn btn-primary">投稿</Link>
              <div className="user-menu" ref={menuRef}>
                <div
                  className="avatar"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setMenuOpen((v) => !v)}
                  title={user.nickname}
                >
                  <img src={user.avatar} alt="" />
                </div>
                {menuOpen && (
                  <div className="user-menu-dropdown">
                    <Link to={`/user/${user.id}`} onClick={() => setMenuOpen(false)}>个人主页</Link>
                    <Link to="/me/favorites" onClick={() => setMenuOpen(false)}>我的收藏</Link>
                    <Link to="/me/history" onClick={() => setMenuOpen(false)}>历史记录</Link>
                    <Link to="/upload" onClick={() => setMenuOpen(false)}>视频投稿</Link>
                    <hr />
                    <button
                      onClick={() => {
                        logout();
                        setMenuOpen(false);
                        navigate('/');
                      }}
                    >
                      退出登录
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">登录</Link>
              <Link to="/register" className="btn btn-primary">注册</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
