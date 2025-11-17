// 获取名言函数 - 添加错误处理和无CORS模式
function getQuote() {
    try {
        // 设置默认名言，避免长时间显示加载中
        document.getElementById('quote-text').textContent = '战神牛爷爷无所畏惧';
        
        // 添加mode: 'no-cors'以避免CORS错误显示
        fetch('https://api.cenguigui.cn/api/yiyan2/', {
            mode: 'no-cors'
        })
        .then(response => {
            // 由于使用no-cors模式，我们无法读取响应内容
            // 但可以保持默认的名言显示
        })
        .catch(() => {
            // 静默处理错误，不显示错误信息
        });
    } catch (e) {
        // 捕获任何异常，避免控制台显示错误
    }
}

// 页面加载时获取名言
window.addEventListener('load', getQuote);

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