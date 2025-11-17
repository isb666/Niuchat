import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QVBoxLayout, QWidget
from PyQt5.QtWebEngineWidgets import QWebEngineView
from PyQt5.QtCore import QUrl
import subprocess
import os

class BrowserWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        
        # 设置窗口标题和大小
        self.setWindowTitle('Niuchat')
        self.resize(1024, 768)
        
        # 创建中央部件
        central_widget = QWidget()
        self.setCentralWidget(central_widget)
        
        # 创建布局
        layout = QVBoxLayout(central_widget)
        
        # 创建WebEngineView组件
        self.web_view = QWebEngineView()
        
        # 加载本地网页
        url = QUrl('http://localhost:8000/index.html')
        self.web_view.load(url)
        
        # 将WebEngineView添加到布局
        layout.addWidget(self.web_view)
        
        # 窗口居中显示
        self.center()
    
    def center(self):
        # 获取屏幕的几何信息
        screen_geometry = QApplication.desktop().availableGeometry()
        # 获取窗口的几何信息
        window_geometry = self.frameGeometry()
        # 计算中心位置
        center_point = screen_geometry.center()
        # 将窗口中心移动到屏幕中心
        window_geometry.moveCenter(center_point)
        self.move(window_geometry.topLeft())

if __name__ == '__main__':
 
    # 确保应用程序实例化
    app = QApplication(sys.argv)
    
    # 创建窗口实例
    window = BrowserWindow()
    
    # 显示窗口
    window.show()
    
    # 运行应用程序主循环
    sys.exit(app.exec_())