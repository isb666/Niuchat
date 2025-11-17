import requests

try:
    response = requests.get('https://api.cenguigui.cn/api/yiyan2/')
    print('状态码:', response.status_code)
    print('响应内容:', response.text)
except Exception as e:
    print('错误:', e)