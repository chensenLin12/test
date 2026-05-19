const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, authRequired } = require('../utils/auth');

const router = express.Router();

// 注册
router.post('/register', (req, res) => {
  const { username, password, nickname } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: '用户名和密码不能为空' });
  }
  if (username.length < 3 || username.length > 20) {
    return res.status(400).json({ message: '用户名长度需在 3-20 之间' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: '密码至少 6 位' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) return res.status(409).json({ message: '用户名已被占用' });

  const hash = bcrypt.hashSync(password, 10);
  const finalNick = (nickname && nickname.trim()) || username;
  const avatar = `https://api.dicebear.com/9.x/fun-emoji/svg?seed=${encodeURIComponent(username)}`;
  const result = db.prepare(
    'INSERT INTO users (username, password, nickname, avatar, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(username, hash, finalNick, avatar, Date.now());

  const user = db.prepare('SELECT id, username, nickname, avatar, bio, coins, level FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = signToken(user);
  res.json({ token, user });
});

// 登录
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ message: '用户名和密码不能为空' });
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) return res.status(401).json({ message: '用户名或密码错误' });
  if (!bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ message: '用户名或密码错误' });
  }
  const safeUser = { id: user.id, username: user.username, nickname: user.nickname, avatar: user.avatar, bio: user.bio, coins: user.coins, level: user.level };
  const token = signToken(safeUser);
  res.json({ token, user: safeUser });
});

// 当前用户
router.get('/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

// 公开主页
router.get('/:id', (req, res) => {
  const userId = Number(req.params.id);
  const user = db.prepare('SELECT id, username, nickname, avatar, bio, coins, level, created_at FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(404).json({ message: '用户不存在' });
  const stats = {
    videoCount: db.prepare('SELECT COUNT(*) c FROM videos WHERE author_id = ?').get(userId).c,
    followingCount: db.prepare('SELECT COUNT(*) c FROM follows WHERE follower_id = ?').get(userId).c,
    followerCount: db.prepare('SELECT COUNT(*) c FROM follows WHERE following_id = ?').get(userId).c,
  };
  res.json({ user, stats });
});

// 更新个人资料
router.put('/me', authRequired, (req, res) => {
  const { nickname, bio, avatar } = req.body || {};
  db.prepare('UPDATE users SET nickname = COALESCE(?, nickname), bio = COALESCE(?, bio), avatar = COALESCE(?, avatar) WHERE id = ?')
    .run(nickname || null, bio || null, avatar || null, req.user.id);
  const user = db.prepare('SELECT id, username, nickname, avatar, bio, coins, level FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

// 关注 / 取关
router.post('/:id/follow', authRequired, (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user.id) return res.status(400).json({ message: '不能关注自己' });
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ message: '用户不存在' });

  const existing = db.prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?').get(req.user.id, targetId);
  if (existing) {
    db.prepare('DELETE FROM follows WHERE id = ?').run(existing.id);
    return res.json({ following: false });
  }
  db.prepare('INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)').run(req.user.id, targetId, Date.now());
  res.json({ following: true });
});

// 是否已关注
router.get('/:id/follow-status', authRequired, (req, res) => {
  const targetId = Number(req.params.id);
  const row = db.prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?').get(req.user.id, targetId);
  res.json({ following: !!row });
});

module.exports = router;
