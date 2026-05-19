const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('../db');
const { authRequired, authOptional } = require('../utils/auth');

const router = express.Router();

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');
fs.mkdirSync(path.join(UPLOAD_DIR, 'videos'), { recursive: true });
fs.mkdirSync(path.join(UPLOAD_DIR, 'covers'), { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const sub = file.fieldname === 'cover' ? 'covers' : 'videos';
    cb(null, path.join(UPLOAD_DIR, sub));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    cb(null, base + ext);
  },
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });

function genBvid() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789';
  let s = 'BV1';
  for (let i = 0; i < 9; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

function attachAuthor(video) {
  const author = db.prepare('SELECT id, username, nickname, avatar FROM users WHERE id = ?').get(video.author_id);
  return { ...video, author };
}

// 视频列表（首页推荐）
router.get('/', (req, res) => {
  const { category, sort = 'hot', page = 1, pageSize = 24, q } = req.query;
  const offset = (Number(page) - 1) * Number(pageSize);
  let where = ' WHERE 1=1 ';
  const params = [];
  if (category && category !== '全部') {
    where += ' AND category = ? ';
    params.push(category);
  }
  if (q) {
    where += ' AND (title LIKE ? OR tags LIKE ? OR description LIKE ?) ';
    const kw = '%' + q + '%';
    params.push(kw, kw, kw);
  }
  let order = ' ORDER BY views DESC, created_at DESC ';
  if (sort === 'new') order = ' ORDER BY created_at DESC ';
  if (sort === 'likes') order = ' ORDER BY likes DESC ';

  const list = db.prepare(`SELECT * FROM videos ${where} ${order} LIMIT ? OFFSET ?`).all(...params, Number(pageSize), offset);
  const total = db.prepare(`SELECT COUNT(*) c FROM videos ${where}`).get(...params).c;
  res.json({ list: list.map(attachAuthor), total, page: Number(page), pageSize: Number(pageSize) });
});

// 视频详情
router.get('/:bvid', authOptional, (req, res) => {
  const video = db.prepare('SELECT * FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });
  db.prepare('UPDATE videos SET views = views + 1 WHERE id = ?').run(video.id);
  video.views += 1;

  let userActions = { liked: false, coined: 0, favorited: false, followed: false };
  if (req.user) {
    const rows = db.prepare('SELECT action, amount FROM user_video_actions WHERE user_id = ? AND video_id = ?').all(req.user.id, video.id);
    for (const r of rows) {
      if (r.action === 'like') userActions.liked = true;
      if (r.action === 'coin') userActions.coined = r.amount;
      if (r.action === 'favorite') userActions.favorited = true;
    }
    const followed = db.prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?').get(req.user.id, video.author_id);
    userActions.followed = !!followed;
  }

  res.json({ video: attachAuthor(video), userActions });
});

// 我上传的视频
router.get('/user/:userId/videos', (req, res) => {
  const userId = Number(req.params.userId);
  const list = db.prepare('SELECT * FROM videos WHERE author_id = ? ORDER BY created_at DESC').all(userId);
  res.json({ list: list.map(attachAuthor) });
});

// 上传视频
router.post('/upload', authRequired, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'cover', maxCount: 1 },
]), (req, res) => {
  const videoFile = req.files?.video?.[0];
  const coverFile = req.files?.cover?.[0];
  if (!videoFile) return res.status(400).json({ message: '请上传视频文件' });

  const { title, description = '', category = '综合', tags = '' } = req.body || {};
  if (!title) return res.status(400).json({ message: '请填写标题' });

  const url = '/uploads/videos/' + path.basename(videoFile.path);
  const cover = coverFile
    ? '/uploads/covers/' + path.basename(coverFile.path)
    : `https://picsum.photos/seed/${encodeURIComponent(title)}/640/360`;

  const bvid = genBvid();
  const result = db.prepare(
    `INSERT INTO videos (bvid, title, description, cover, url, category, tags, author_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(bvid, title, description, cover, url, category, tags, req.user.id, Date.now());

  const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(result.lastInsertRowid);
  res.json({ video: attachAuthor(video) });
});

// 点赞 / 取消点赞
router.post('/:bvid/like', authRequired, (req, res) => {
  const video = db.prepare('SELECT * FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });
  const existing = db.prepare('SELECT id FROM user_video_actions WHERE user_id = ? AND video_id = ? AND action = ?').get(req.user.id, video.id, 'like');
  if (existing) {
    db.prepare('DELETE FROM user_video_actions WHERE id = ?').run(existing.id);
    db.prepare('UPDATE videos SET likes = MAX(0, likes - 1) WHERE id = ?').run(video.id);
    return res.json({ liked: false, likes: video.likes - 1 });
  }
  db.prepare('INSERT INTO user_video_actions (user_id, video_id, action, amount, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, video.id, 'like', 1, Date.now());
  db.prepare('UPDATE videos SET likes = likes + 1 WHERE id = ?').run(video.id);
  res.json({ liked: true, likes: video.likes + 1 });
});

// 投币
router.post('/:bvid/coin', authRequired, (req, res) => {
  const amount = Math.min(2, Math.max(1, Number(req.body?.amount) || 1));
  const video = db.prepare('SELECT * FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });
  if (video.author_id === req.user.id) return res.status(400).json({ message: '不能给自己投币' });

  const existing = db.prepare('SELECT amount FROM user_video_actions WHERE user_id = ? AND video_id = ? AND action = ?').get(req.user.id, video.id, 'coin');
  const already = existing ? existing.amount : 0;
  if (already >= 2) return res.status(400).json({ message: '已经投过 2 个硬币啦' });
  const realAmount = Math.min(amount, 2 - already);

  const user = db.prepare('SELECT coins FROM users WHERE id = ?').get(req.user.id);
  if (user.coins < realAmount) return res.status(400).json({ message: '硬币不足' });

  if (existing) {
    db.prepare('UPDATE user_video_actions SET amount = amount + ? WHERE user_id = ? AND video_id = ? AND action = ?')
      .run(realAmount, req.user.id, video.id, 'coin');
  } else {
    db.prepare('INSERT INTO user_video_actions (user_id, video_id, action, amount, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(req.user.id, video.id, 'coin', realAmount, Date.now());
  }
  db.prepare('UPDATE videos SET coins = coins + ? WHERE id = ?').run(realAmount, video.id);
  db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(realAmount, req.user.id);

  res.json({ coined: already + realAmount, coins: video.coins + realAmount });
});

// 收藏
router.post('/:bvid/favorite', authRequired, (req, res) => {
  const video = db.prepare('SELECT * FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });
  const existing = db.prepare('SELECT id FROM user_video_actions WHERE user_id = ? AND video_id = ? AND action = ?').get(req.user.id, video.id, 'favorite');
  if (existing) {
    db.prepare('DELETE FROM user_video_actions WHERE id = ?').run(existing.id);
    db.prepare('UPDATE videos SET favorites = MAX(0, favorites - 1) WHERE id = ?').run(video.id);
    return res.json({ favorited: false, favorites: video.favorites - 1 });
  }
  db.prepare('INSERT INTO user_video_actions (user_id, video_id, action, amount, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, video.id, 'favorite', 1, Date.now());
  db.prepare('UPDATE videos SET favorites = favorites + 1 WHERE id = ?').run(video.id);
  res.json({ favorited: true, favorites: video.favorites + 1 });
});

// 我的收藏
router.get('/my/favorites', authRequired, (req, res) => {
  const list = db.prepare(`
    SELECT v.* FROM videos v
    JOIN user_video_actions a ON a.video_id = v.id
    WHERE a.user_id = ? AND a.action = 'favorite'
    ORDER BY a.created_at DESC
  `).all(req.user.id);
  res.json({ list: list.map(attachAuthor) });
});

// 观看历史
router.post('/:bvid/history', authRequired, (req, res) => {
  const { progress = 0 } = req.body || {};
  const video = db.prepare('SELECT id FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });
  db.prepare(`
    INSERT INTO watch_history (user_id, video_id, progress, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, video_id) DO UPDATE SET progress = excluded.progress, updated_at = excluded.updated_at
  `).run(req.user.id, video.id, progress, Date.now());
  res.json({ ok: true });
});

router.get('/my/history', authRequired, (req, res) => {
  const list = db.prepare(`
    SELECT v.*, h.progress, h.updated_at AS watched_at FROM videos v
    JOIN watch_history h ON h.video_id = v.id
    WHERE h.user_id = ?
    ORDER BY h.updated_at DESC
    LIMIT 100
  `).all(req.user.id);
  res.json({ list: list.map(attachAuthor) });
});

module.exports = router;
