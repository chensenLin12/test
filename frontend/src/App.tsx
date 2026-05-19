import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import { ToastProvider } from './components/Toast';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import VideoPlay from './pages/VideoPlay';
import Upload from './pages/Upload';
import Profile from './pages/Profile';
import MyList from './pages/MyList';
import Search from './pages/Search';
import { useUserStore } from './store/user';

export default function App() {
  const init = useUserStore((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <ToastProvider>
      <Header />
      <main className="bili-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/video/:bvid" element={<VideoPlay />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/user/:id" element={<Profile />} />
          <Route path="/search" element={<Search />} />
          <Route path="/me/favorites" element={<MyList type="favorites" />} />
          <Route path="/me/history" element={<MyList type="history" />} />
          <Route path="*" element={<div className="empty">页面不存在</div>} />
        </Routes>
      </main>
    </ToastProvider>
  );
}
