import subprocess
import os

# 硬编码批处理文件路径
bat_path = r'd:\code\Niuchat\start_service.bat'

print("正在启动服务...")

# 执行批处理文件
subprocess.Popen([bat_path], shell=True)

print("服务已启动！")

