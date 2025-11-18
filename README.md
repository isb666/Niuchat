# Niuchat - 局域网聊天应用

Niuchat是一个基于WebSocket的局域网聊天应用，支持多聊天室、私聊、主题切换等功能，适合在本地网络环境中快速搭建和使用。

## 项目结构

```
Niuchat/
├── .idea/                 # IDE配置目录
├── client/                # 前端代码
│   ├── chat.html         # 聊天主页面
│   ├── index.html        # 登录页面
│   └── static/           # 静态资源
│       ├── css/          # 样式文件
│       ├── images/       # 图片资源
│       ├── js/           # JavaScript文件
│       ├── audio/        # 音频资源
│       └── video/        # 视频资源
├── server/               # 后端代码
│   └── server.py         # WebSocket服务器
├── build/                # PyInstaller构建输出目录
│   └── start_all_only_client/  # 仅客户端构建输出
├── dist/                 # 打包后的可执行文件目录
│   ├── start_all.exe               # 一键启动应用的可执行文件
│   └── start_all_only_client.exe   # 仅启动客户端的可执行文件
├── start_all.py          # 一键启动服务和客户端的脚本
├── start_all_only_client.py  # 仅启动客户端的脚本
├── start_all_only_client.spec  # 仅客户端PyInstaller配置文件
├── start_client.py       # 启动客户端的脚本
├── start_server.bat      # 服务器启动批处理脚本
├── start_service.bat     # 服务启动批处理脚本
├── start_service.py      # 服务启动Python脚本
├── test_api.py           # API测试文件
├── test_cors.py          # CORS测试文件
├── venv/                 # Python虚拟环境
└── README.md             # 项目说明文档
```

## 功能特性

### 1. 基础聊天功能
- **多聊天室支持**：内置三个聊天室（用户大厅、翻斗花园居委会、双叶幼稚园）
- **实时消息**：基于WebSocket的实时消息传输
- **用户列表**：显示当前聊天室的在线用户
- **消息时间戳**：每条消息都带有发送时间

### 2. 高级功能
- **私聊功能**：支持与特定用户进行一对一私聊
- **聊天室管理**：支持重命名聊天室
- **主题切换**：提供浅蓝、浅绿、浅灰三种主题
- **特殊指令**：支持@摸鱼（获取随机摸鱼图片），@小旭（调用AI助手），@音乐 <提示词> ，@电影 <腾讯视频播放页url>

### 3. 系统功能
- **用户登录**：通过昵称登录系统
- **服务器选择**：支持配置不同的服务器
- **连接管理**：自动重连机制
- **房间人数限制**：主聊天室无限制，其他聊天室上限10人

## 安装和启动

### 环境要求
- 支持WebSocket的现代浏览器

### 快速启动（推荐）

#### 方法1：使用一键启动可执行文件（Windows）

**启动完整应用（服务器+客户端）**
直接双击运行 `dist/start_all.exe` 文件，系统将自动：
1. 启动WebSocket服务器
2. 启动HTTP服务器
3. 打开聊天客户端

**仅启动客户端**
直接双击运行 `dist/start_all_only_client.exe` 文件，系统将只打开聊天客户端（需要手动确保服务器已启动）

#### 方法2：使用Python脚本一键启动

```bash
# 进入项目目录
cd Niuchat

# 运行一键启动脚本
python start_all.py
```

### 手动安装和启动（高级用户）

#### 环境要求
- Python 3.12

#### 安装步骤

1. **克隆或下载项目**
   ```bash
   git clone <项目地址>
   cd Niuchat
   ```

2. **激活虚拟环境**
   ```bash
   # Windows
   venv\Scripts\activate
   
   # Linux/macOS
   source venv/bin/activate
   ```

3. **安装依赖**
   ```bash
   pip install websockets requests
   ```

### 手动启动服务器

**方法1：使用启动脚本**
```bash
# Windows
start_server.bat
# 或
start_service.py
```

**方法2：手动启动**
```bash
python server/server.py
```

服务器将在`ws://localhost:8765`上运行。

### 手动启动客户端

**方法1：使用客户端启动脚本**
```bash
python start_client.py
```

**方法2：手动启动HTTP服务器**

1. 打开命令行，进入client目录
   ```bash
   cd client
   ```

2. 启动本地HTTP服务器
   ```bash
   python -m http.server 8000
   ```

3. 在浏览器中访问
   ```
   http://localhost:8000/index.html
   ```

## 使用指南

### 登录
1. 在登录页面输入昵称
2. 选择服务器（默认使用本地服务器）
3. 点击登录按钮

### 聊天操作

#### 发送消息
1. 选择要加入的聊天室
2. 在消息输入框中输入内容
3. 点击发送按钮或按Enter键发送消息

#### 私聊
1. 在在线用户列表中点击要私聊的用户
2. 在弹出的私聊窗口中发送消息
3. 点击关闭按钮返回公共聊天室

#### 切换聊天室
1. 在左侧聊天室列表中点击要切换的聊天室
2. 系统会自动切换并显示该聊天室的历史消息和在线用户

#### 创建聊天室
1. 点击聊天室标签上的创建按钮
2. 在弹出的对话框中选择要代替的聊天室
3. 输入新的聊天室名称
4. 点击确认创建按钮


### 特殊指令

#### @摸鱼
发送`@摸鱼`指令可以获取一张随机的摸鱼图片，图片会显示在聊天窗口中。

#### @小旭
发送`@小旭 <消息内容>`可以调用AI助手，AI会对消息内容进行回复。回复会显示在聊天窗口中。

#### @音乐
发送`@音乐 <提示词>`可以调用音乐助手，音乐助手会根据提示词播放音乐。

#### @电影
发送`@电影 <腾讯视频播放页url>`可以调用电影助手，电影助手会根据播放页url播放电影。

## 技术实现

### 前端
- **HTML5**：页面结构
- **CSS3**：样式设计和主题切换
- **JavaScript**：交互逻辑和WebSocket通信

### 后端
- **Python 3**：服务器开发
- **WebSockets**：实时通信支持
- **JSON**：数据传输格式

## API说明

### WebSocket消息类型

#### 1. 登录消息
```json
{
  "nickname": "用户名",
  "room": "聊天室ID"
}
```

#### 2. 文本消息
```json
{
  "type": "message",
  "content": "消息内容",
  "timestamp": "时间戳"
}
```

#### 3. 私聊消息
```json
{
  "type": "private_message",
  "to": "接收者昵称",
  "content": "消息内容",
  "timestamp": "时间戳"
}
```

#### 4. 聊天室重命名
```json
{
  "type": "rename_room",
  "room_id": "聊天室ID",
  "new_name": "新名称"
}
```

#### 5. 切换聊天室
```json
{
  "type": "join_room",
  "room": "新聊天室ID"
}
```

#### 6. 特殊指令
```json
{
  "type": "command",
  "content": "@摸鱼",
  "timestamp": "时间戳"
}
```

## 常见问题

### Q: 无法连接到服务器
A: 请确保服务器已启动，并且客户端配置的服务器地址正确。

### Q: 无法加入聊天室
A: 可能是该聊天室人数已满（上限10人），请尝试其他聊天室或稍后再试。

### Q: 消息发送失败
A: 请检查网络连接，确保WebSocket连接正常。

## 开发说明

### 添加新功能

1. **前端**：在`client/static/js/chat.js`中添加新的功能模块
2. **后端**：在`server/server.py`中实现对应的WebSocket消息处理
3. **样式**：在`client/static/css/style.css`中添加样式

### 扩展服务器

可以在`server/server.py`中修改以下配置：
- 服务器端口：默认8765
- 聊天室列表：在`rooms`字典中添加新的聊天室
- 人数限制：修改房间人数限制逻辑

## 更新日志

- v1.2.0
  - 添加仅启动客户端的脚本（start_all_only_client.py）
  - 提供仅客户端的可执行文件（start_all_only_client.exe）
  - 添加API测试文件（test_api.py）
  - 添加CORS测试文件（test_cors.py）
  - 更新项目结构文档

- v1.1.0
  - 添加一键启动脚本（start_all.py）
  - 提供Windows可执行文件（start_all.exe）
  - 优化启动流程，简化用户操作
  - 修复已知bug

- v1.0.0
  - 初始版本
  - 支持多聊天室和实时消息
  - 实现私聊功能
  - 添加主题切换
  - 支持特殊指令

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！
