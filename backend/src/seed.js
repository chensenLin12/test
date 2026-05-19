require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

console.log('开始填充示例数据...');

// 清空旧示例数据（保留表结构）
db.exec(`
  DELETE FROM danmaku;
  DELETE FROM comments;
  DELETE FROM user_video_actions;
  DELETE FROM comment_likes;
  DELETE FROM follows;
  DELETE FROM watch_history;
  DELETE FROM videos;
  DELETE FROM users;
  DELETE FROM sqlite_sequence;
`);

const password = bcrypt.hashSync('123456', 10);
const now = Date.now();

const users = [
  { username: 'demo', nickname: '小破站官方', bio: '欢迎来到 BiliClone！', seed: 'demo' },
  { username: 'akira', nickname: '阿基拉同学', bio: '动画区UP主，每周更新', seed: 'akira' },
  { username: 'gamer', nickname: '电竞老男孩', bio: '游戏区，老腊肉一枚', seed: 'gamer' },
  { username: 'lofi', nickname: '深夜电台', bio: '一个分享音乐的UP主', seed: 'lofi' },
  { username: 'foodie', nickname: '吃货小当家', bio: '吃遍全世界', seed: 'foodie' },
];

const insertUser = db.prepare(
  'INSERT INTO users (username, password, nickname, avatar, bio, coins, level, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
const userIds = [];
for (const u of users) {
  const avatar = `https://api.dicebear.com/9.x/fun-emoji/svg?seed=${u.seed}`;
  const r = insertUser.run(u.username, password, u.nickname, avatar, u.bio, 500, 5, now);
  userIds.push(r.lastInsertRowid);
}

const sampleVideoUrls = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
];

const categories = ['动画', '番剧', '国创', '音乐', '舞蹈', '游戏', '知识', '科技', '运动', '汽车', '生活', '美食', '娱乐', '影视'];

const sampleVideos = [
  { title: '【4K修复】童年经典动画混剪，回忆杀来袭！', category: '动画', tags: '童年,动画,混剪' },
  { title: '我把整个游戏通关了10遍，终于发现这些彩蛋', category: '游戏', tags: '攻略,彩蛋,实况' },
  { title: '深夜电台 | 适合一个人静静听的纯音乐合集', category: '音乐', tags: '纯音乐,深夜,治愈' },
  { title: '【纪录片】走遍中国，舌尖上的家乡味道', category: '美食', tags: '美食,纪录片,中国' },
  { title: '从零开始学习前端开发，30分钟入门 React', category: '知识', tags: '前端,React,编程' },
  { title: '这部番真的好看到爆！剧情节奏神还原原作', category: '番剧', tags: '番剧,推荐,日漫' },
  { title: '街头表演 | 在巴黎拉小提琴是怎样的体验', category: '音乐', tags: '小提琴,街头,旅行' },
  { title: '一镜到底！开车穿越秦岭山脉的绝美风光', category: '汽车', tags: '自驾,风光,秦岭' },
  { title: 'AI绘画到底有多离谱？亲测100张图给你看', category: '科技', tags: 'AI,绘画,科技' },
  { title: '宿舍煮泡面，但是米其林三星摆盘', category: '生活', tags: '宿舍,泡面,搞笑' },
  { title: '健身房新手入门，这些动作千万别做错', category: '运动', tags: '健身,新手,教程' },
  { title: '这部国创动画，建模炸裂，剧情封神！', category: '国创', tags: '国创,动画,推荐' },
];

const insertVideo = db.prepare(
  `INSERT INTO videos (bvid, title, description, cover, url, duration, category, tags, author_id, views, likes, coins, favorites, danmaku_count, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);

function genBvid(i) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789';
  let s = 'BV1';
  for (let j = 0; j < 9; j++) s += chars[(i * 31 + j * 7) % chars.length];
  return s + i;
}

const videoIds = [];
sampleVideos.forEach((v, i) => {
  const bvid = genBvid(i);
  const author = userIds[i % userIds.length];
  const url = sampleVideoUrls[i % sampleVideoUrls.length];
  const cover = `https://picsum.photos/seed/${encodeURIComponent(v.title)}/640/360`;
  const r = insertVideo.run(
    bvid,
    v.title,
    `这是一个关于「${v.title}」的视频简介。\n欢迎大家三连支持UP主！\n\n标签：${v.tags}`,
    cover,
    url,
    Math.floor(Math.random() * 600) + 60,
    v.category,
    v.tags,
    author,
    Math.floor(Math.random() * 200000) + 1000,
    Math.floor(Math.random() * 20000),
    Math.floor(Math.random() * 5000),
    Math.floor(Math.random() * 3000),
    0,
    now - i * 3600 * 1000,
  );
  videoIds.push(r.lastInsertRowid);
});

// 示例弹幕
const insertDm = db.prepare(
  'INSERT INTO danmaku (video_id, user_id, content, time, color, mode, font_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
const sampleDms = [
  '前方高能！', '23333', '泪目了', 'awsl', '这画质绝了', 'UP主好棒', '一键三连',
  '入站必刷', '催更催更', '又看了一遍', '太治愈了', 'BGM是什么', '弹幕护体',
  '哈哈哈哈', '是我了', '名场面来了', '这剪辑神了', '永远的神', '冲冲冲',
];
const colors = ['#ffffff', '#ffd700', '#ff7f50', '#7fffd4', '#87cefa', '#ff69b4'];
for (const vid of videoIds) {
  const count = 20 + Math.floor(Math.random() * 30);
  for (let k = 0; k < count; k++) {
    insertDm.run(
      vid,
      userIds[Math.floor(Math.random() * userIds.length)],
      sampleDms[Math.floor(Math.random() * sampleDms.length)],
      Math.random() * 120,
      colors[Math.floor(Math.random() * colors.length)],
      Math.random() < 0.85 ? 0 : (Math.random() < 0.5 ? 4 : 5),
      25,
      now,
    );
  }
  db.prepare('UPDATE videos SET danmaku_count = ? WHERE id = ?').run(count, vid);
}

// 示例评论
const insertComment = db.prepare(
  'INSERT INTO comments (video_id, user_id, parent_id, reply_to_user, content, likes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
);
const sampleComments = [
  'UP主太牛了，必须三连！',
  '终于等到更新，催更一整周',
  '这画质这剪辑，简直不要太用心',
  '前排打卡，留下今日观看证明',
  'BGM求歌名，跪谢！',
  '哈哈哈这一段笑死我了',
  '已经投币收藏，希望UP主继续做下去',
];
for (const vid of videoIds) {
  for (let k = 0; k < 4; k++) {
    const author = userIds[Math.floor(Math.random() * userIds.length)];
    const r = insertComment.run(vid, author, null, null, sampleComments[Math.floor(Math.random() * sampleComments.length)], Math.floor(Math.random() * 100), now - k * 60000);
    if (Math.random() < 0.5) {
      const replier = userIds[Math.floor(Math.random() * userIds.length)];
      insertComment.run(vid, replier, r.lastInsertRowid, author, '同感！', Math.floor(Math.random() * 50), now - k * 30000);
    }
  }
}

console.log('示例数据填充完成！');
console.log('演示账号 / 密码：');
for (const u of users) console.log(`  - ${u.username} / 123456`);
