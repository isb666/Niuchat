import requests

# 测试API的CORS支持情况
url = 'https://api.cenguigui.cn/api/yyan/api.php'

print('Testing API:', url)

# 发送简单请求获取响应头
response = requests.get(url)
print('\nResponse Status Code:', response.status_code)
print('Response Content:', response.text)
print('\nResponse Headers:')
for key, value in response.headers.items():
    print(f'{key}: {value}')

# 测试带有Origin头的请求
print('\n\nTesting with Origin header:')
headers = {
    'Origin': 'http://localhost:8000'
}
response_with_origin = requests.get(url, headers=headers)
print('Response Status Code:', response_with_origin.status_code)
print('Response Headers:')
for key, value in response_with_origin.headers.items():
    print(f'{key}: {value}')