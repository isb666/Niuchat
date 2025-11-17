// 获取用户信息
const nickname = localStorage.getItem('nickname');
const server = localStorage.getItem('server');

// 如果没有用户信息，返回登录页面
if (!nickname || !server) {
    window.location.href = 'index.html';
}

// WebSocket连接
let ws;

// 页面元素
const usersListEl = document.getElementById('usersList');
const userCountEl = document.getElementById('userCount');
const messageInputEl = document.getElementById('messageInput');
const sendBtnEl = document.getElementById('sendBtn');
const chatMessagesEl = document.getElementById('chatMessages');
const emojiBtnEl = document.getElementById('emojiBtn');
const emojiPickerEl = document.getElementById('emojiPicker');
const themeBtnEl = document.getElementById('themeBtn');
const themeDropdownEl = document.getElementById('themeDropdown');
const voiceBtnEl = document.getElementById('voiceBtn'); // 语音输入按钮
const currentRoomEl = document.getElementById('currentRoom');
const logoutBtnEl = document.getElementById('logoutBtn');
const roomTabs = document.querySelectorAll('.room-tab');
const toggleSidebarBtnEl = document.getElementById('toggleSidebarBtn'); // 侧边栏收起/展开按钮
const chatContainerEl = document.querySelector('.chat-container'); // 聊天容器

// 私聊相关DOM元素
const privateChatEl = document.getElementById('privateChat');
const privateMessagesEl = document.getElementById('privateMessages');
const privateNicknameEl = document.getElementById('privateNickname');
const closePrivateBtnEl = document.getElementById('closePrivateBtn');
const privateMessageInputEl = document.getElementById('privateMessageInput');
const privateSendBtnEl = document.getElementById('privateSendBtn');
const privateEmojiBtnEl = document.getElementById('privateEmojiBtn');
const privateEmojiPickerEl = document.getElementById('privateEmojiPicker');
const privateVoiceBtnEl = document.getElementById('privateVoiceBtn');
const chatInputContainerEl = document.getElementById('chatInputContainer');
const privateInputContainerEl = document.getElementById('privateInputContainer');

// 主题管理
let currentTheme = localStorage.getItem('chatTheme') || 'light-gray';

// 静音状态管理
let isMuted = localStorage.getItem('chatMuted') === 'true' || false;
const muteBtnEl = document.getElementById('muteBtn');

// 初始化静音按钮状态
function initMuteBtn() {
    updateMuteBtnIcon();
    // 添加点击事件监听器
    muteBtnEl.addEventListener('click', toggleMute);
}

// 切换静音状态
function toggleMute() {
    isMuted = !isMuted;
    localStorage.setItem('chatMuted', isMuted.toString());
    updateMuteBtnIcon();
}

// 更新静音按钮图标
function updateMuteBtnIcon() {
    muteBtnEl.textContent = isMuted ? '🔇' : '🔊';
    muteBtnEl.title = isMuted ? '取消静音' : '静音';
}

// 聊天室管理
let currentRoom = 'main'; // 默认主聊天室
// 聊天室名称映射
let roomNameMap = {
    'main': '用户大厅',
    'emotion': '翻斗花园居委会',
    'tech': '双叶幼稚园'
};

// 初始化主题
function initTheme() {
    document.body.className = `theme-${currentTheme}`;
}

// 初始化页面
function initPage() {
    connectWebSocket();
    initTheme();
    initMuteBtn();
}

// 切换主题
function changeTheme(theme) {
    currentTheme = theme;
    document.body.className = `theme-${currentTheme}`;
    localStorage.setItem('chatTheme', currentTheme);
    themeDropdownEl.classList.remove('active');
}

// 连接WebSocket服务器
function connectWebSocket() {
    ws = new WebSocket(server);
    
    ws.onopen = function() {
        // 发送登录信息和当前聊天室
        ws.send(JSON.stringify({
            'nickname': nickname,
            'room': currentRoom
        }));
    };
    
    ws.onmessage = function(event) {
        const data = JSON.parse(event.data);
        handleMessage(data);
    };
    
    ws.onclose = function() {
        // 连接关闭时的处理
        addMessage('系统', '与服务器断开连接', 'system');
        // 尝试重新连接
        setTimeout(connectWebSocket, 3000);
    };
    
    ws.onerror = function(error) {
        console.error('WebSocket错误:', error);
    };
}

// 播放消息提示音
function playNotificationSound() {
    // 如果静音，则不播放提示音
    if (isMuted) {
        return;
    }
    const audio = new Audio('/static/audio/msgincoming2.mp3');
    audio.play().catch(error => {
        console.log('播放提示音失败:', error);
    });
}

// 处理接收到的消息
function handleMessage(data) {
    // 只处理当前聊天室的消息
    if (data.room && data.room !== currentRoom) {
        return;
    }
    
    // 只有接收到其他用户的消息或系统消息时才播放提示音
    let shouldPlaySound = false;
    switch (data.type) {
        case 'system':
            shouldPlaySound = true;
            break;
        case 'message':
            shouldPlaySound = (data.nickname !== nickname);
            break;
        case 'private_message':
            shouldPlaySound = (data.nickname !== nickname);
            break;
        case 'command':
            // 指令响应也播放提示音
            shouldPlaySound = (data.nickname !== nickname && data.nickname !== '你');
            break;
    }
    
    if (shouldPlaySound) {
        playNotificationSound();
    }
    
    switch (data.type) {
        case 'system':
            addMessage('系统', data.message, 'system');
            updateUsersList(data.users);
            break;
        case 'message':
            addMessage(data.nickname, data.content, 'user');
            break;
        case 'private_message':
            // 处理私聊消息
            const isFromCurrentPrivateUser = data.nickname === currentPrivateUser;
            const isToCurrentUser = data.to === nickname;
            
            // 如果是当前打开的私聊窗口对应的用户，或者是发给当前用户的私聊消息
            if (isFromCurrentPrivateUser || isToCurrentUser) {
                // 如果不是当前打开的私聊窗口，自动打开
                if (!currentPrivateUser && isToCurrentUser) {
                    openPrivateChat(data.nickname);
                }
                
                // 显示私聊消息
                const privateMessageEl = document.createElement('div');
                privateMessageEl.className = data.nickname === nickname ? 'message my-message' : 'message other-message';
                privateMessageEl.innerHTML = `
                    <div class="message-header">
                        <div class="message-nickname">${data.nickname}</div>
                        <div class="message-time">${new Date().toLocaleTimeString()}</div>
                    </div>
                    <div class="message-content">${data.content}</div>
                `;
                privateMessagesEl.appendChild(privateMessageEl);
                
                // 滚动到底部
                privateMessagesEl.scrollTop = privateMessagesEl.scrollHeight;
            }
            break;
        case 'command':
            // 处理@摸鱼指令
            if (data.content === '@摸鱼' && data.moyu_url) {
                addMoyuCard('系统', data.moyu_url);
            }
            // 处理@电影指令
            else if (data.content === '@电影' && data.video_url) {
                addVideoMessage('系统', data.video_url);
            } 
            // 处理@音乐指令
            else if (data.content === '@音乐' && data.music_info) {
                addMusicMessage('系统', data.music_info);
            }
            // 处理@天气指令
            else if (data.content === '@天气' && data.weather_info) {
                addWeatherMessage('系统', data.weather_info);
                // 添加天气背景特效
                addWeatherBackgroundEffect(data.weather_info);
            }
            // 处理@小旭指令
            else if (data.content === '@小旭' && data.ai_response) {
                addXiaoXuMessage(data.nickname, data.ai_response);
            }
            else {
                addMessage(data.nickname, data.content, 'system');
            }
            break;
        case 'error':
            // 处理错误消息，比如聊天室人数已满
            alert(data.message);
            // 如果是切换聊天室时的错误，保持当前聊天室状态
            if (data.room !== currentRoom) {
                // 更新UI，确保显示当前所在的聊天室
                updateCurrentRoomUI();
            }
            break;
        case 'rename_room':
            // 处理聊天室重命名消息
            const { room_id, new_name } = data;
            
            // 更新HTML中的聊天室名称并显示标签
            const roomTab = document.querySelector(`[data-room="${room_id}"]`);
            if (roomTab) {
                roomTab.textContent = new_name;
                roomTab.classList.remove('hidden'); // 显示聊天室标签
            }
            
            // 更新聊天室名称映射
            roomNameMap[room_id] = new_name;
            
            // 如果当前正在查看被修改的聊天室，更新header显示
            if (currentRoom === room_id) {
                currentRoomEl.textContent = new_name;
            }
            break;
    }
}

// 添加消息到聊天区域
function addMessage(sender, content, type) {
    const messageEl = document.createElement('div');
    
    // 根据发送者是否为当前用户设置不同的类
    if (type === 'user') {
        if (sender === nickname) {
            messageEl.className = 'message user user-sent';
        } else {
            messageEl.className = 'message user user-received';
        }
        
        messageEl.innerHTML = `
            <div class="message-info">
                <span class="nickname">${sender}</span>
                <span class="timestamp">${new Date().toLocaleTimeString()}</span>
            </div>
            <div class="message-content">${content}</div>
        `;
    } else {
        messageEl.className = `message ${type}`;
        messageEl.innerHTML = `
            <div class="message-content">${content}</div>
        `;
    }
    
    chatMessagesEl.appendChild(messageEl);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// 更新用户列表
function updateUsersList(users) {
    usersListEl.innerHTML = '';
    users.forEach(user => {
        const userEl = document.createElement('li');
        userEl.textContent = user;
        if (user === nickname) {
            userEl.style.fontWeight = 'bold';
            userEl.style.color = '#1890ff';
            userEl.style.cursor = 'default';
        } else {
            userEl.style.cursor = 'pointer';
        }
        
        // 添加点击事件监听器
        userEl.addEventListener('click', () => {
            if (user !== nickname) {
                openPrivateChat(user);
            }
        });
        
        usersListEl.appendChild(userEl);
    });
    
    // 更新在线人数
    userCountEl.textContent = `(${users.length})`;
}

// 全局变量：当前私聊对象
let currentPrivateUser = null;

// 打开私聊界面
function openPrivateChat(user) {
        currentPrivateUser = user;
        
        // 显示私聊窗口，隐藏普通聊天
        chatMessagesEl.style.display = 'none';
        privateChatEl.style.display = 'flex';
        
        // 隐藏普通输入框，显示私聊输入框
        chatInputContainerEl.style.display = 'none';
        privateInputContainerEl.style.display = 'flex';
        
        // 设置私聊窗口标题
        privateNicknameEl.textContent = user;
        
        // 清空私聊消息区域
        privateMessagesEl.innerHTML = '';
        
        // 设置当前房间显示为私聊
        currentRoomEl.textContent = `与 ${user} 私聊中`;
    }
    
    // 关闭私聊界面
    function closePrivateChat() {
        // 添加退出动画
        privateChatEl.classList.add('fade-out');
        privateInputContainerEl.classList.add('fade-out');
        
        // 等待动画完成后再隐藏元素
        setTimeout(() => {
            currentPrivateUser = null;
            
            // 显示普通聊天，隐藏私聊窗口
            chatMessagesEl.style.display = 'block';
            privateChatEl.style.display = 'none';
            privateChatEl.classList.remove('fade-out');
            
            // 显示普通输入框，隐藏私聊输入框
            chatInputContainerEl.style.display = 'flex';
            privateInputContainerEl.style.display = 'none';
            privateInputContainerEl.classList.remove('fade-out');
            
            // 恢复当前房间显示
            currentRoomEl.textContent = currentRoom;
        }, 300); // 与CSS过渡时间一致
    }

// 添加摸鱼卡片到聊天区域
function addMoyuCard(sender, moyuUrl) {
    const messageEl = document.createElement('div');
    messageEl.className = 'message system';
    
    messageEl.innerHTML = `
        <div class="message-content">
            <div class="moyu-container">
                <img src="${moyuUrl}" alt="摸鱼图片" class="moyu-image">
            </div>
        </div>
    `;
    
    chatMessagesEl.appendChild(messageEl);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// 切换聊天室
function switchRoom(roomId) {
    // 发送切换聊天室请求到服务器
    ws.send(JSON.stringify({
        'type': 'join_room',
        'room': roomId
    }));
    
    // 更新当前聊天室
    currentRoom = roomId;
    
    // 获取聊天室名称
    const roomName = roomNameMap[roomId] || roomId;
    
    // 更新选项卡样式
    roomTabs.forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('data-room') === roomId) {
            tab.classList.add('active');
            // 显示当前聊天室标签
            tab.classList.remove('hidden');
        }
    });
    
    // 更新header中显示的当前聊天室名称
    currentRoomEl.textContent = roomName;
    
    // 清空当前消息列表，为新聊天室准备
    chatMessagesEl.innerHTML = '';
    
    // 添加系统消息提示已切换聊天室
    addMessage('系统', `已切换到${roomName}`, 'system');
}

// 添加视频消息到聊天区域
function addVideoMessage(sender, videoUrl) {
    const messageEl = document.createElement('div');
    messageEl.className = 'message system';
    
    messageEl.innerHTML = `
        <div class="message-content">
            <div class="video-container">
                <iframe src="${videoUrl}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
            </div>
        </div>
    `;
    
    chatMessagesEl.appendChild(messageEl);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// 添加小旭AI消息到聊天区域
function addXiaoXuMessage(sender, aiResponse) {
    const messageEl = document.createElement('div');
    messageEl.className = 'message user user-received';
    
    // 将换行符转换为<br>标签
    const formattedResponse = aiResponse.replace(/\n/g, '<br>');
    
    messageEl.innerHTML = `
        <div class="message-info">
            <span class="nickname">小旭</span>
            <span class="timestamp">${new Date().toLocaleTimeString()}</span>
        </div>
        <div class="message-content">${formattedResponse}</div>
    `;
    
    chatMessagesEl.appendChild(messageEl);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// 添加音乐消息到聊天区域
function addMusicMessage(sender, musicInfo) {
    const messageEl = document.createElement('div');
    messageEl.className = 'message system';
    
    messageEl.innerHTML = `
        <div class="message-content">
            <div class="music-container">
                <div class="music-info">
                    <h4>${musicInfo.title}</h4>
                    <p>${musicInfo.singer}</p>
                </div>
                <audio controls class="music-player">
                    <source src="${musicInfo.music_url}" type="audio/mpeg">
                    您的浏览器不支持音频播放
                </audio>
            </div>
        </div>
    `;
    
    chatMessagesEl.appendChild(messageEl);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// 添加天气消息到聊天区域
function addWeatherMessage(sender, weatherInfo) {
    const messageEl = document.createElement('div');
    messageEl.className = 'message system';
    
    // 解析天气数据
    const todayWeather = weatherInfo.data[0];
    const weatherParts = todayWeather.split('\n');
    const weatherDesc = weatherParts[0] || '暂无天气描述';
    const temperature = weatherParts[1] || '暂无温度信息';
    const wind = weatherParts[2] || '暂无风向信息';
    const airQuality = weatherParts[3] || '暂无空气质量信息';
    const humidity = weatherParts[4] || '暂无湿度信息';
    
    messageEl.innerHTML = `
        <div class="message-content">
            <div class="weather-container">
                <h3>${weatherInfo.name} 天气预报</h3>
                <div class="weather-info">
                    <div class="weather-desc">${weatherDesc}</div>
                    <div class="weather-details">
                        <div class="weather-item">${temperature}</div>
                        <div class="weather-item">${wind}</div>
                        <div class="weather-item">${airQuality}</div>
                        <div class="weather-item">${humidity}</div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    chatMessagesEl.appendChild(messageEl);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// 添加天气背景特效
function addWeatherBackgroundEffect(weatherInfo) {
    // 移除之前的天气特效
    const existingEffect = document.getElementById('weather-effect');
    if (existingEffect) {
        existingEffect.remove();
    }
    
    // 创建天气特效容器
    const effectContainer = document.createElement('div');
    effectContainer.id = 'weather-effect';
    effectContainer.style.position = 'fixed';
    effectContainer.style.top = '0';
    effectContainer.style.left = '0';
    effectContainer.style.width = '100%';
    effectContainer.style.height = '100%';
    effectContainer.style.pointerEvents = 'none';
    effectContainer.style.zIndex = '999';
    effectContainer.style.opacity = '0.5';
    
    // 解析天气描述
    const todayWeather = weatherInfo.data[0];
    const weatherDesc = todayWeather.split('\n')[0] || '';
    
    // 根据天气类型添加不同的特效
    if (weatherDesc.includes('雨') || weatherDesc.includes('雷')) {
        // 雨天特效
        createRainEffect(effectContainer);
    } else if (weatherDesc.includes('阴') || weatherDesc.includes('云')) {
        // 阴天特效
        createCloudEffect(effectContainer);
    } else if (weatherDesc.includes('晴')) {
        // 晴天特效
        createSunEffect(effectContainer);
    }
    
    // 添加到页面
    if (effectContainer.children.length > 0) {
        document.body.appendChild(effectContainer);
        
        // 10秒后移除特效
        setTimeout(() => {
            const effectEl = document.getElementById('weather-effect');
            if (effectEl) {
                effectEl.remove();
            }
        }, 10000);
    }
}

// 创建雨天特效
function createRainEffect(container) {
    const rainContainer = document.createElement('div');
    rainContainer.style.width = '100%';
    rainContainer.style.height = '100%';
    rainContainer.style.overflow = 'hidden';
    
    // 创建雨滴
    for (let i = 0; i < 100; i++) {
        const rainDrop = document.createElement('div');
        rainDrop.style.position = 'absolute';
        rainDrop.style.top = `${Math.random() * 100}%`;
        rainDrop.style.left = `${Math.random() * 100}%`;
        rainDrop.style.width = '2px';
        rainDrop.style.height = `${Math.random() * 20 + 10}px`;
        rainDrop.style.backgroundColor = '#4fc3f7';
        rainDrop.style.opacity = '0.6';
        rainDrop.style.borderRadius = '0 0 50% 50%';
        rainDrop.style.animation = `rain ${Math.random() * 1 + 0.5}s linear infinite`;
        rainDrop.style.animationDelay = `${Math.random() * 2}s`;
        
        rainContainer.appendChild(rainDrop);
    }
    
    container.appendChild(rainContainer);
    
    // 添加雨滴动画样式
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
        @keyframes rain {
            0% {
                transform: translateY(-100px);
                opacity: 0;
            }
            10% {
                opacity: 0.6;
            }
            90% {
                opacity: 0.6;
            }
            100% {
                transform: translateY(100vh);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(styleSheet);
}

// 创建阴天特效
function createCloudEffect(container) {
    const cloudContainer = document.createElement('div');
    cloudContainer.style.width = '100%';
    cloudContainer.style.height = '100%';
    cloudContainer.style.overflow = 'hidden';
    
    // 创建云朵
    for (let i = 0; i < 10; i++) {
        const cloud = document.createElement('div');
        cloud.style.position = 'absolute';
        cloud.style.top = `${Math.random() * 30 + 10}%`;
        cloud.style.left = `${Math.random() * 100}%`;
        cloud.style.width = `${Math.random() * 150 + 100}px`;
        cloud.style.height = `${Math.random() * 80 + 50}px`;
        cloud.style.backgroundColor = '#e0e0e0';
        cloud.style.borderRadius = '50px';
        cloud.style.opacity = '0.8';
        cloud.style.animation = `cloudMove ${Math.random() * 20 + 15}s linear infinite`;
        cloud.style.animationDelay = `${Math.random() * 10}s`;
        
        // 创建云朵的多个圆形部分
        for (let j = 0; j < 3; j++) {
            const cloudPart = document.createElement('div');
            cloudPart.style.position = 'absolute';
            cloudPart.style.top = `${Math.random() * 30}%`;
            cloudPart.style.left = `${Math.random() * 70}%`;
            cloudPart.style.width = `${Math.random() * 60 + 40}px`;
            cloudPart.style.height = `${Math.random() * 60 + 40}px`;
            cloudPart.style.backgroundColor = '#e0e0e0';
            cloudPart.style.borderRadius = '50%';
            cloud.appendChild(cloudPart);
        }
        
        cloudContainer.appendChild(cloud);
    }
    
    container.appendChild(cloudContainer);
    
    // 添加云朵动画样式
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
        @keyframes cloudMove {
            0% {
                transform: translateX(-200px);
            }
            100% {
                transform: translateX(100vw);
            }
        }
    `;
    document.head.appendChild(styleSheet);
}

// 创建晴天特效
function createSunEffect(container) {
    const sunContainer = document.createElement('div');
    sunContainer.style.width = '100%';
    sunContainer.style.height = '100%';
    
    // 创建太阳
    const sun = document.createElement('div');
    sun.style.position = 'absolute';
    sun.style.top = '10%';
    sun.style.right = '10%';
    sun.style.width = '100px';
    sun.style.height = '100px';
    sun.style.backgroundColor = '#ffeb3b';
    sun.style.borderRadius = '50%';
    sun.style.boxShadow = '0 0 50px #ffeb3b, 0 0 100px #ffc107';
    sun.style.animation = 'sunRotate 20s linear infinite';
    
    sunContainer.appendChild(sun);
    container.appendChild(sunContainer);
    
    // 添加太阳动画样式
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
        @keyframes sunRotate {
            0% {
                transform: rotate(0deg);
            }
            100% {
                transform: rotate(360deg);
            }
        }
    `;
    document.head.appendChild(styleSheet);
}

// 发送普通消息
function sendMessage() {
    const content = messageInputEl.value.trim();
    if (!content) return;
    
    // 检查是否是特殊指令
    if (content.startsWith('@')) {
        ws.send(JSON.stringify({
            'type': 'command',
            'content': content,
            'timestamp': new Date().toISOString()
        }));
    } else {
        // 发送普通消息
        ws.send(JSON.stringify({
            'type': 'message',
            'content': content,
            'timestamp': new Date().toISOString()
        }));
    }
    
    // 清空输入框
    messageInputEl.value = '';
}

// 发送私聊消息
function sendPrivateMessage() {
    if (!currentPrivateUser) return;
    
    const content = privateMessageInputEl.value.trim();
    if (content === '') return;
    
    const timestamp = new Date().toLocaleTimeString();
    
    // 发送私聊消息到服务器
    const message = {
        type: 'private_message',
        content: content,
        timestamp: new Date().toISOString(),
        to: currentPrivateUser
    };
    ws.send(JSON.stringify(message));
    
    // 自己显示发送的私聊消息
    const privateMessageEl = document.createElement('div');
    privateMessageEl.className = 'message my-message';
    privateMessageEl.innerHTML = `
        <div class="message-header">
            <div class="message-nickname">${nickname}</div>
            <div class="message-time">${timestamp}</div>
        </div>
        <div class="message-content">${content}</div>
    `;
    privateMessagesEl.appendChild(privateMessageEl);
    
    // 滚动到底部
    privateMessagesEl.scrollTop = privateMessagesEl.scrollHeight;
    
    // 清空输入框
    privateMessageInputEl.value = '';
}

// 退出登录
function logout() {
    // 关闭WebSocket连接
    if (ws) {
        ws.close();
    }
    
    // 清除本地存储
    localStorage.removeItem('nickname');
    localStorage.removeItem('server');
    
    // 返回登录页面
    window.location.href = 'index.html';
}

// 切换表情选择器显示/隐藏
function toggleEmojiPicker() {
    emojiPickerEl.classList.toggle('active');
    // 关闭私聊表情选择器
    privateEmojiPickerEl.classList.remove('active');
}

// 切换私聊表情选择器显示/隐藏
function togglePrivateEmojiPicker() {
    privateEmojiPickerEl.classList.toggle('active');
    // 关闭普通表情选择器
    emojiPickerEl.classList.remove('active');
}

// 插入表情到输入框
function insertEmoji(emoji) {
    const startPos = messageInputEl.selectionStart;
    const endPos = messageInputEl.selectionEnd;
    const text = messageInputEl.value;
    
    // 在光标位置插入表情
    messageInputEl.value = text.substring(0, startPos) + emoji + text.substring(endPos);
    
    // 移动光标到表情后面
    messageInputEl.selectionStart = messageInputEl.selectionEnd = startPos + emoji.length;
    messageInputEl.focus();
    
    // 隐藏表情选择器
    emojiPickerEl.classList.remove('active');
}

// 插入表情到私聊输入框
function insertPrivateEmoji(emoji) {
    const startPos = privateMessageInputEl.selectionStart;
    const endPos = privateMessageInputEl.selectionEnd;
    const text = privateMessageInputEl.value;
    
    // 在光标位置插入表情
    privateMessageInputEl.value = text.substring(0, startPos) + emoji + text.substring(endPos);
    
    // 移动光标到表情后面
    privateMessageInputEl.selectionStart = privateMessageInputEl.selectionEnd = startPos + emoji.length;
    privateMessageInputEl.focus();
    
    // 隐藏私聊表情选择器
    privateEmojiPickerEl.classList.remove('active');
}

// 点击页面其他地方隐藏表情选择器
function hideEmojiPickerOnClickOutside(event) {
    if (!emojiPickerEl.contains(event.target) && !emojiBtnEl.contains(event.target)) {
        emojiPickerEl.classList.remove('active');
    }
    if (!privateEmojiPickerEl.contains(event.target) && !privateEmojiBtnEl.contains(event.target)) {
        privateEmojiPickerEl.classList.remove('active');
    }
}

// 绑定事件监听器
function bindEvents() {
    // 聊天室选项卡点击事件
    roomTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const roomId = this.getAttribute('data-room');
            switchRoom(roomId);
        });
    });
    
    // 发送按钮点击事件
    sendBtnEl.addEventListener('click', sendMessage);
    
    // 输入框回车事件
    messageInputEl.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // 退出按钮点击事件
    logoutBtnEl.addEventListener('click', logout);
    
    // 关闭私聊按钮点击事件
    closePrivateBtnEl.addEventListener('click', closePrivateChat);
    
    // 私聊发送按钮点击事件
    privateSendBtnEl.addEventListener('click', sendPrivateMessage);
    
    // 私聊输入框回车事件
    privateMessageInputEl.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendPrivateMessage();
        }
    });
    
    // 表情按钮点击事件
    emojiBtnEl.addEventListener('click', toggleEmojiPicker);
    
    // 私聊表情按钮点击事件
    privateEmojiBtnEl.addEventListener('click', togglePrivateEmojiPicker);
    
    // 语音输入按钮点击事件
    voiceBtnEl.addEventListener('click', function() {
        alert('语音输入功能暂未实现');
    });
    
    // 私聊语音输入按钮点击事件
    privateVoiceBtnEl.addEventListener('click', function() {
        alert('语音输入功能暂未实现');
    });
    
    // 普通聊天表情选择器中表情点击事件
    document.querySelectorAll('#emojiPicker .emoji-item').forEach(item => {
        item.addEventListener('click', function() {
            insertEmoji(this.textContent);
        });
    });
    
    // 私聊表情选择器中表情点击事件
    document.querySelectorAll('#privateEmojiPicker .emoji-item').forEach(item => {
        item.addEventListener('click', function() {
            insertPrivateEmoji(this.textContent);
        });
    });
    
    // 点击页面其他地方隐藏表情选择器
    document.addEventListener('click', hideEmojiPickerOnClickOutside);
    
    // 主题按钮点击事件
    themeBtnEl.addEventListener('click', function() {
        themeDropdownEl.classList.toggle('active');
    });
    
    // 主题选项点击事件
    document.querySelectorAll('.theme-option').forEach(option => {
        option.addEventListener('click', function() {
            const theme = this.getAttribute('data-theme');
            changeTheme(theme);
        });
    });
    
    // 自定义弹窗元素
    const customPrompt = document.getElementById('customPrompt');
    const promptInput = document.getElementById('promptInput');
    const promptCancelBtn = document.getElementById('promptCancelBtn');
    const promptConfirmBtn = document.getElementById('promptConfirmBtn');
    const optionBtns = document.querySelectorAll('.option-btn');
    let selectedOption = null;
    
    // 显示自定义弹窗
    function showCustomPrompt() {
        customPrompt.style.display = 'flex';
        promptInput.focus();
        selectedOption = null;
        
        // 动态更新选项按钮的文本，显示当前聊天室的实际名称
        const upperBtn = document.querySelector('[data-option="upper"]');
        const lowerBtn = document.querySelector('[data-option="lower"]');
        
        if (upperBtn) {
            upperBtn.textContent = `上（${roomNameMap['emotion']}）`;
        }
        
        if (lowerBtn) {
            lowerBtn.textContent = `下（${roomNameMap['tech']}）`;
        }
        
        optionBtns.forEach(btn => btn.classList.remove('selected'));
    }
    
    // 隐藏自定义弹窗
    function hideCustomPrompt() {
        customPrompt.style.display = 'none';
        promptInput.value = '';
        selectedOption = null;
        optionBtns.forEach(btn => btn.classList.remove('selected'));
    }
    
    // 处理选项按钮点击
    function handleOptionClick(e) {
        const option = e.target.dataset.option;
        selectedOption = option;
        optionBtns.forEach(btn => btn.classList.remove('selected'));
        e.target.classList.add('selected');
    }
    
    // 为选项按钮添加点击事件监听器
    optionBtns.forEach(btn => {
        btn.addEventListener('click', handleOptionClick);
    });
    
    // 处理确认按钮点击
    function handlePromptConfirm() {
        const roomName = promptInput.value.trim();
        if (roomName !== '' && selectedOption) {
            // 根据选择的选项确定要修改的聊天室
            let roomIdToRename;
            if (selectedOption === 'upper') {
                roomIdToRename = 'emotion'; // 上 (翻斗花园居委会)
            } else if (selectedOption === 'lower') {
                roomIdToRename = 'tech'; // 下 (双叶幼稚园)
            }
            
            // 发送修改聊天室名称的请求到服务器
            if (ws && ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({
                    'type': 'rename_room',
                    'room_id': roomIdToRename,
                    'new_name': roomName
                }));
            }
            
            // 显示被修改的聊天室标签
            const roomTabToShow = document.querySelector(`[data-room="${roomIdToRename}"]`);
            if (roomTabToShow) {
                roomTabToShow.classList.remove('hidden');
            }
            
            hideCustomPrompt();
        } else if (!selectedOption) {
            alert('请选择要修改的聊天室！');
        }
    }
    
    // 添加聊天室按钮点击事件
    const addRoomBtn = document.getElementById('addRoomBtn');
    addRoomBtn.addEventListener('click', showCustomPrompt);
    
    // 取消按钮点击事件
    promptCancelBtn.addEventListener('click', hideCustomPrompt);
    
    // 确认按钮点击事件
    promptConfirmBtn.addEventListener('click', handlePromptConfirm);
    
    // 输入框回车事件
    promptInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handlePromptConfirm();
        }
    });
    
    // 点击遮罩层关闭弹窗
    customPrompt.addEventListener('click', function(e) {
        if (e.target === customPrompt) {
            hideCustomPrompt();
        }
    });
    
    // 点击页面其他地方隐藏主题下拉菜单
    document.addEventListener('click', function(event) {
        if (!themeDropdownEl.contains(event.target) && !themeBtnEl.contains(event.target)) {
            themeDropdownEl.classList.remove('active');
        }
    });
    
    // 侧边栏收起/展开按钮点击事件
    toggleSidebarBtnEl.addEventListener('click', function() {
        chatContainerEl.classList.toggle('sidebar-collapsed');
        // 切换按钮显示的符号
        if (chatContainerEl.classList.contains('sidebar-collapsed')) {
            toggleSidebarBtnEl.textContent = '▶';
        } else {
            toggleSidebarBtnEl.textContent = '◀';
        }
    });
}

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    initPage();
    bindEvents();
});