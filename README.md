# BiliClone · 全栈 B 站克隆项目

一个完整、可运行的 B 站（Bilibili）克隆项目，包含 **后端 API** 和 **前端 Web** 两部分，重点还原了 B 站的核心玩法：

- 用户系统（注册 / 登录 / 个人主页 / 关注 / 等级 / 硬币）
- 视频系统（上传 / 浏览 / 分区 / 排序 / 搜索 / 播放量）
- **弹幕系统**（B 站招牌功能 - 实时滚动弹幕 / 顶部 / 底部 / 颜色 / 字号 / 弹幕轨道防重叠）
- 视频互动（点赞 / 投币 / 收藏 / 分享 / 历史记录）
- 评论系统（楼层 / 回复 / 点赞）
- 个人中心（我的收藏 / 历史记录 / 投稿）

## 技术栈

### 后端 `backend/`
- **Node.js + Express** —— 轻量 Web 框架
- **better-sqlite3** —— 同步式 SQLite，零依赖即可运行
- **bcryptjs** —— 密码哈希
- **jsonwebtoken** —— JWT 鉴权
- **multer** —— 视频/封面文件上传

### 前端 `frontend/`
- **React 18 + TypeScript + Vite**
- **React Router v6** —— 路由
- **Zustand** —— 用户态全局存储
- **Axios** —— HTTP 请求
- 原生 CSS（B 站粉色主题）
- **自研弹幕渲染器**（基于 requestAnimationFrame，多轨道分配避免重叠）

## 目录结构

```
.
├── backend/
│   ├── src/
│   │   ├── server.js          # 入口
│   │   ├── db.js              # 表结构定义
│   │   ├── seed.js            # 演示数据填充
│   │   ├── routes/
│   │   │   ├── users.js       # 注册/登录/主页/关注
│   │   │   ├── videos.js      # 视频列表/详情/上传/点赞/投币/收藏/历史
│   │   │   ├── danmaku.js     # 弹幕收发
│   │   │   └── comments.js    # 评论与回复
│   │   └── utils/auth.js      # JWT 鉴权中间件
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── api/client.ts      # axios 实例
│   │   ├── store/user.ts      # 用户态
│   │   ├── components/
│   │   │   ├── Header.tsx
│   │   │   ├── VideoCard.tsx
│   │   │   ├── DanmakuPlayer.tsx   # 弹幕播放器（核心）
│   │   │   └── Toast.tsx
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── VideoPlay.tsx       # 视频播放页
│   │   │   ├── Upload.tsx
│   │   │   ├── Profile.tsx
│   │   │   ├── MyList.tsx
│   │   │   └── Search.tsx
│   │   └── styles/global.css
│   ├── vite.config.ts
│   └── package.json
└── README.md
```

## 快速启动

> 前置要求：**Node.js >= 18**

### 1. 启动后端

```bash
cd backend
npm install
npm run seed     # 首次运行：填充演示视频和账号
npm start        # 启动 API 服务，默认 http://localhost:4000
```

可以通过环境变量自定义（参考 `backend/.env.example`）：
```
PORT=4000
JWT_SECRET=请改成自己的密钥
UPLOAD_DIR=./uploads
DB_PATH=./data/bilibili.db
```

### 2. 启动前端

```bash
cd frontend
npm install
npm run dev      # 启动 Vite 开发服务器，默认 http://localhost:5173
```

打开浏览器访问 [http://localhost:5173](http://localhost:5173) 即可开始体验。

前端 dev server 已配置代理，会把 `/api` 和 `/uploads` 自动转发到后端 `http://localhost:4000`，无需额外配置 CORS。

### 演示账号

`npm run seed` 后会创建若干演示账号，密码都是 `123456`：

| 用户名 | 昵称 |
|------|------|
| `demo` | 小破站官方 |
| `akira` | 阿基拉同学 |
| `gamer` | 电竞老男孩 |
| `lofi` | 深夜电台 |
| `foodie` | 吃货小当家 |

## 核心功能演示

### 1. 浏览与搜索
- 首页按分区（动画/番剧/游戏/音乐/知识/美食 等 14 个分区）筛选
- 支持按"最热 / 最新 / 点赞最多"排序
- 顶部搜索框支持关键词搜索视频

### 2. 弹幕播放器
- 内置 `<video>` + 自研弹幕层
- 三种弹幕模式：滚动弹幕、顶部弹幕、底部弹幕
- 7 种内置颜色可选
- 多轨道智能分配，避免弹幕重叠
- 拖动进度条 / 切换速率（0.5x ~ 2x）/ 全屏 / 静音 / 弹幕开关 一应俱全

### 3. 三连（点赞/投币/收藏）
- 点赞 / 取消点赞
- 投币（每个视频最多投 2 个币，扣减用户硬币余额）
- 收藏 / 取消收藏
- 个人中心可查看"我的收藏"和"历史记录"

### 4. 评论系统
- 一级评论 + 楼中楼（回复）
- 评论点赞
- @某用户

### 5. 投稿
- 支持上传 mp4/webm 等视频
- 选择分区、填写标签
- 自定义封面（不传则自动生成）
- 上传后立即跳转到播放页

## API 一览

所有 API 以 `/api` 为前缀，详见 `backend/src/routes/`。

### 用户
| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/users/register` | 注册 |
| POST | `/api/users/login` | 登录 |
| GET | `/api/users/me` | 当前登录用户 |
| PUT | `/api/users/me` | 修改资料 |
| GET | `/api/users/:id` | 公开主页 |
| POST | `/api/users/:id/follow` | 关注/取关 |

### 视频
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/videos` | 视频列表（支持 category / sort / q / page） |
| GET | `/api/videos/:bvid` | 视频详情 |
| GET | `/api/videos/user/:userId/videos` | UP 主投稿 |
| POST | `/api/videos/upload` | 上传视频 |
| POST | `/api/videos/:bvid/like` | 点赞 |
| POST | `/api/videos/:bvid/coin` | 投币 |
| POST | `/api/videos/:bvid/favorite` | 收藏 |
| GET | `/api/videos/my/favorites` | 我的收藏 |
| GET | `/api/videos/my/history` | 历史记录 |
| POST | `/api/videos/:bvid/history` | 上报观看进度 |

### 弹幕
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/danmaku/:bvid` | 获取视频全部弹幕 |
| POST | `/api/danmaku/:bvid` | 发送弹幕 |

### 评论
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/comments/:bvid` | 评论列表（含楼中楼） |
| POST | `/api/comments/:bvid` | 发表评论或回复 |
| POST | `/api/comments/:bvid/like/:commentId` | 给评论点赞 |

## 数据模型

SQLite 表结构定义在 `backend/src/db.js`：

- `users` — 用户
- `videos` — 视频
- `danmaku` — 弹幕（关联 video_id + user_id）
- `comments` — 评论（支持 parent_id 形成楼中楼）
- `user_video_actions` — 用户对视频的行为（like / coin / favorite）
- `comment_likes` — 评论点赞
- `follows` — 关注关系
- `watch_history` — 观看历史

## 后续可扩展方向

这是一个 MVP 实现，可继续扩展：

- 视频转码（HLS 多码率切片，使用 ffmpeg）
- 弹幕池密度控制（B 站有"防挡字幕"等高级功能）
- 实时弹幕推送（WebSocket）
- 推荐算法 / 协同过滤
- 私信、动态 timeline
- 直播功能
- 移动端 H5 / 客户端

## 许可

MIT License — 本项目仅作技术学习用途，与哔哩哔哩官方无任何关系。
