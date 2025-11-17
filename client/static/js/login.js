// 获取名言函数
function getQuote() {
    fetch('https://api.cenguigui.cn/api/yiyan2/')
        .then(response => response.text()) // API返回纯文本，所以使用text()而不是json()
        .then(data => {
            // 更新页面上的名言内容
            document.getElementById('quote-text').textContent = data;
            document.getElementById('quote-author').textContent = ''; // 这个API没有返回作者信息
        })
        .catch(error => {
            console.error('获取名言失败:', error);
            document.getElementById('quote-text').textContent = '战神牛爷爷无所畏惧';
        });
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