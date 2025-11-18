import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QVBoxLayout, QWidget, QMenuBar, QMenu, QAction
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
        
        # 创建菜单栏
        self.create_menu_bar()
        
        # 窗口居中显示
        self.center()
    
    def create_menu_bar(self):
        # 创建菜单栏
        menu_bar = self.menuBar()
        
        # 创建"操作"菜单
        action_menu = menu_bar.addMenu('操作')
        
        # 创建"在浏览器中打开"动作
        open_in_browser_action = QAction('在浏览器中打开', self)
        open_in_browser_action.triggered.connect(self.open_in_browser)
        
        # 将动作添加到菜单
        action_menu.addAction(open_in_browser_action)
    
    def open_in_browser(self):
        # 获取URL
        url = 'http://localhost:8000/index.html'
        
        # 在系统默认浏览器中打开URL
        if sys.platform.startswith('win'):
            # Windows系统
            os.startfile(url)
        elif sys.platform.startswith('darwin'):
            # macOS系统
            subprocess.Popen(['open', url])
        else:
            # Linux系统
            subprocess.Popen(['xdg-open', url])
    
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