const express = require('express');
const db = require('../db');
const { authRequired, authOptional } = require('../utils/auth');

const router = express.Router();

function attachUser(comment) {
  const user = db.prepare('SELECT id, username, nickname, avatar FROM users WHERE id = ?').get(comment.user_id);
  let replyToUser = null;
  if (comment.reply_to_user) {
    replyToUser = db.prepare('SELECT id, nickname FROM users WHERE id = ?').get(comment.reply_to_user);
  }
  return { ...comment, user, replyToUser };
}

router.get('/:bvid', authOptional, (req, res) => {
  const video = db.prepare('SELECT id FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });

  const top = db.prepare(
    'SELECT * FROM comments WHERE video_id = ? AND parent_id IS NULL ORDER BY created_at DESC'
  ).all(video.id);

  const userId = req.user?.id || 0;
  const list = top.map((c) => {
    const replies = db.prepare(
      'SELECT * FROM comments WHERE parent_id = ? ORDER BY created_at ASC'
    ).all(c.id).map(attachUser).map((r) => ({
      ...r,
      liked: userId ? !!db.prepare('SELECT 1 FROM comment_likes WHERE user_id = ? AND comment_id = ?').get(userId, r.id) : false,
    }));
    const full = attachUser(c);
    return {
      ...full,
      liked: userId ? !!db.prepare('SELECT 1 FROM comment_likes WHERE user_id = ? AND comment_id = ?').get(userId, c.id) : false,
      replies,
    };
  });

  res.json({ list, total: list.length });
});

router.post('/:bvid', authRequired, (req, res) => {
  const video = db.prepare('SELECT id FROM videos WHERE bvid = ?').get(req.params.bvid);
  if (!video) return res.status(404).json({ message: '视频不存在' });
  const { content, parentId = null, replyToUser = null } = req.body || {};
  if (!content || !content.trim()) return res.status(400).json({ message: '评论不能为空' });
  if (content.length > 500) return res.status(400).json({ message: '评论过长' });

  const result = db.prepare(
    'INSERT INTO comments (video_id, user_id, parent_id, reply_to_user, content, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(video.id, req.user.id, parentId || null, replyToUser || null, content.trim(), Date.now());

  const c = db.prepare('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid);
  res.json({ comment: { ...attachUser(c), liked: false, replies: [] } });
});

router.post('/:bvid/like/:commentId', authRequired, (req, res) => {
  const commentId = Number(req.params.commentId);
  const existing = db.prepare('SELECT id FROM comment_likes WHERE user_id = ? AND comment_id = ?').get(req.user.id, commentId);
  if (existing) {
    db.prepare('DELETE FROM comment_likes WHERE id = ?').run(existing.id);
    db.prepare('UPDATE comments SET likes = MAX(0, likes - 1) WHERE id = ?').run(commentId);
    const c = db.prepare('SELECT likes FROM comments WHERE id = ?').get(commentId);
    return res.json({ liked: false, likes: c?.likes ?? 0 });
  }
  db.prepare('INSERT INTO comment_likes (user_id, comment_id, created_at) VALUES (?, ?, ?)').run(req.user.id, commentId, Date.now());
  db.prepare('UPDATE comments SET likes = likes + 1 WHERE id = ?').run(commentId);
  const c = db.prepare('SELECT likes FROM comments WHERE id = ?').get(commentId);
  res.json({ liked: true, likes: c?.likes ?? 0 });
});

module.exports = router;
