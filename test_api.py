import requests

try:
    response = requests.get('https://api.cenguigui.cn/api/yyan/api.php')
    print('状态码:', response.status_code)
    print('响应内容:', response.text)
except Exception as e:
    print('错误:', e)