import subprocess
import sys
import time
import os

# 硬编码路径
venv_python = r'd:\code\Niuchat\venv\Scripts\python.exe'
start_service_script = r'd:\code\Niuchat\start_service.py'
start_client_script = r'd:\code\Niuchat\start_client.py'

print("正在启动Niuchat应用...")

# 步骤1：启动服务
print("1. 正在启动服务...")
try:
    # 使用虚拟环境中的Python执行start_service.py
    subprocess.Popen([venv_python, start_service_script], shell=True)
    print("服务启动命令已执行！")
except Exception as e:
    print(f"启动服务失败: {e}")
    input("按回车键退出...")
    sys.exit(1)

# 步骤2：等待服务启动（增加等待时间确保服务完全启动）
print("2. 等待服务启动...")
time.sleep(7)  # 等待7秒，确保http server和WebSocket server都已启动

# 步骤3：启动客户端
print("3. 正在启动客户端...")
try:
    # 使用虚拟环境中的Python执行start_client.py
    subprocess.Popen([venv_python, start_client_script], shell=True)
    print("客户端启动命令已执行！")
except Exception as e:
    print(f"启动客户端失败: {e}")
    input("按回车键退出...")
    sys.exit(1)

print("\nNiuchat应用已启动完成！")
print("如果客户端窗口没有自动打开，请手动运行 start_client.py")

# 保持窗口打开一段时间，让用户看到信息
time.sleep(3)