const express = require('express');
const db = require('../db');
const { authRequired } = require('../utils/auth');

const router = express.Router();

// 获取视频的全部弹幕
router.get('/:bvid', (req, res) => {
  const video = db.prepare('SELECT id FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });
  const list = db.prepare(
    'SELECT id, content, time, color, mode, font_size AS fontSize, created_at FROM danmaku WHERE video_id = ? ORDER BY time ASC'
  ).all(video.id);
  res.json({ list });
});

// 发送弹幕
router.post('/:bvid', authRequired, (req, res) => {
  const video = db.prepare('SELECT id FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });

  let { content, time = 0, color = '#ffffff', mode = 0, fontSize = 25 } = req.body || {};
  content = String(content || '').trim();
  if (!content) return res.status(400).json({ message: '弹幕内容不能为空' });
  if (content.length > 100) return res.status(400).json({ message: '弹幕内容过长' });

  const result = db.prepare(
    'INSERT INTO danmaku (video_id, user_id, content, time, color, mode, font_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(video.id, req.user.id, content, Number(time), color, Number(mode), Number(fontSize), Date.now());
  db.prepare('UPDATE videos SET danmaku_count = danmaku_count + 1 WHERE id = ?').run(video.id);

  res.json({
    danmaku: {
      id: result.lastInsertRowid,
      content,
      time: Number(time),
      color,
      mode: Number(mode),
      fontSize: Number(fontSize),
      created_at: Date.now(),
    },
  });
});

module.exports = router;
