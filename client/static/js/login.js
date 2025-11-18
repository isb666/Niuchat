// 获取名言函数
function getQuote() {
    try {
        // 设置默认名言，避免长时间显示加载中
        document.getElementById('quote-text').textContent = '战神牛爷爷无所畏惧';
        
        // 尝试直接获取一言内容，不使用no-cors模式
        fetch('https://api.cenguigui.cn/api/yyan/api.php')
        .then(response => {
            if (response.ok) {
                return response.text();
            }
            throw new Error('Network response was not ok.');
        })
        .then(data => {
            // 成功获取一言内容，更新显示
            document.getElementById('quote-text').textContent = data;
        })
        .catch(() => {
            // 发生错误时保持默认显示
        });
    } catch (e) {
        // 捕获任何异常，避免控制台显示错误
    }
}

// 页面加载时获取名言和运势
window.addEventListener('load', function() {
    getQuote();
    getFortune();
});

// 获取运势函数
function getFortune() {
    try {
        // 向运势API请求数据
        fetch('https://v2.xxapi.cn/api/guanyinrandom')
        .then(response => {
            if (response.ok) {
                return response.json();
            }
            throw new Error('Network response was not ok.');
        })
        .then(data => {
            if (data.code === 200 && data.data) {
                // API请求成功，更新运势显示
                updateFortuneDisplay(data.data);
            }
        })
        .catch(() => {
            // 发生错误时保持默认显示
        });
    } catch (e) {
        // 捕获任何异常，避免控制台显示错误
    }
}

// 更新运势显示
function updateFortuneDisplay(fortuneData) {
    try {
        // 更新运势卡片的内容
        document.getElementById('fortune-name').textContent = fortuneData.name || '未知';
        document.getElementById('fortune-palace').textContent = fortuneData.palace || '';
        document.getElementById('fortune-level').textContent = fortuneData.fortune || '未知';
        document.getElementById('fortune-meaning').textContent = fortuneData.meaning || '';
        document.getElementById('fortune-explanation').textContent = fortuneData.explanation || '';
        document.getElementById('fortune-poem').textContent = fortuneData.poem_version_2 || '';
    } catch (e) {
        // 捕获任何异常，避免控制台显示错误
    }
}

document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const nickname = document.getElementById('nickname').value;
    const server = document.getElementById('server').value;
    
    // 存储用户信息到localStorage
    localStorage.setItem('nickname', nickname);
    localStorage.setItem('server', server);
    
    // 跳转到聊天页面
    window.location.href = 'chat.html';
});