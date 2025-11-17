import asyncio
import websockets
import json
import urllib.parse
import requests

import time

# 按聊天室分组存储客户端，格式: {room_id: {websocket1, websocket2, ...}}
rooms = {
    'main': set(),
    'emotion': set(),
    'tech': set()
}
# 存储用户信息，格式: {websocket: {'nickname': 昵称, 'room': 聊天室}}
users = {}
# 存储最近2分钟的消息，格式: {room_id: [{'message': 消息内容, 'timestamp': 时间戳}, ...]}
room_messages = {
    'main': [],
    'emotion': [],
    'tech': []
}
# 消息过期时间（秒）
MESSAGE_EXPIRY_TIME = 120

async def handle_client(websocket):
    try:
        # 接收用户登录信息
        login_data = await websocket.recv()
        data = json.loads(login_data)
        nickname = data['nickname']
        # 用户默认加入主聊天室
        room = data.get('room', 'main')
        
        # 检查房间人数限制（主聊天室无限制，其他聊天室上限10人）
        if room != 'main' and len(rooms[room]) >= 10:
            # 发送房间已满的错误消息
            error_message = json.dumps({
                'type': 'error',
                'message': f'{room}聊天室人数已满（上限10人），请稍后再试或选择其他聊天室',
                'room': room
            })
            await websocket.send(error_message)
            return
        
        # 添加到对应聊天室
        rooms[room].add(websocket)
        users[websocket] = {'nickname': nickname, 'room': room}
        
        # 发送最近2分钟的消息给新用户
        current_time = time.time()
        for msg_entry in room_messages[room]:
            if current_time - msg_entry['timestamp'] <= MESSAGE_EXPIRY_TIME:
                await websocket.send(msg_entry['message'])
        
        # 广播用户加入消息到当前聊天室
        join_message = json.dumps({
            'type': 'system',
            'message': f'{nickname} 加入了{room}聊天室',
            'users': [user['nickname'] for user in users.values() if user['room'] == room],
            'room': room
        })
        await broadcast_to_room(join_message, room)
        
        # 处理消息
        async for message in websocket:
            data = json.loads(message)
            
            # 处理文本消息
            if data['type'] == 'message':
                user_info = users[websocket]
                chat_message = json.dumps({
                    'type': 'message',
                    'nickname': user_info['nickname'],
                    'content': data['content'],
                    'timestamp': data['timestamp'],
                    'room': user_info['room']
                })
                await broadcast_to_room(chat_message, user_info['room'])
            
            # 处理私聊消息
            elif data['type'] == 'private_message':
                user_info = users[websocket]
                sender_nickname = user_info['nickname']
                receiver_nickname = data['to']
                content = data['content']
                timestamp = data['timestamp']
                
                # 构建私聊消息
                private_message = json.dumps({
                    'type': 'private_message',
                    'nickname': sender_nickname,
                    'to': receiver_nickname,
                    'content': content,
                    'timestamp': timestamp
                })
                
                # 发送消息给发送者和接收者
                for client, client_info in users.items():
                    if client_info['nickname'] == sender_nickname or client_info['nickname'] == receiver_nickname:
                        try:
                            await client.send(private_message)
                        except websockets.exceptions.ConnectionClosedError:
                            # 处理连接关闭的情况
                            pass
            
            # 处理重命名聊天室请求
            elif data['type'] == 'rename_room':
                room_id = data['room_id']
                new_name = data['new_name']
                
                # 广播重命名消息给所有客户端
                rename_message = json.dumps({
                    'type': 'rename_room',
                    'room_id': room_id,
                    'new_name': new_name
                })
                for client in users:
                    try:
                        await client.send(rename_message)
                    except websockets.exceptions.ConnectionClosedError:
                        # 处理连接关闭的情况
                        pass
            
            # 处理切换聊天室请求
            elif data['type'] == 'join_room':
                user_info = users[websocket]
                old_room = user_info['room']
                new_room = data['room']
                
                # 检查房间人数限制（主聊天室无限制，其他聊天室上限10人）
                if new_room != 'main' and len(rooms[new_room]) >= 10:
                    # 发送房间已满的错误消息
                    error_message = json.dumps({
                        'type': 'error',
                        'message': f'{new_room}聊天室人数已满（上限10人），请稍后再试或选择其他聊天室',
                        'room': new_room
                    })
                    await websocket.send(error_message)
                    return
                
                # 从旧聊天室移除
                if websocket in rooms[old_room]:
                    rooms[old_room].remove(websocket)
                
                # 加入新聊天室
                rooms[new_room].add(websocket)
                users[websocket]['room'] = new_room
                
                # 广播离开旧聊天室的消息
                leave_old_room_message = json.dumps({
                    'type': 'system',
                    'message': f'{user_info["nickname"]} 离开了聊天室',
                    'users': [user['nickname'] for user in users.values() if user['room'] == old_room],
                    'room': old_room
                })
                await broadcast_to_room(leave_old_room_message, old_room)
                
                # 广播加入新聊天室的消息
                join_new_room_message = json.dumps({
                    'type': 'system',
                    'message': f'{user_info["nickname"]} 加入了聊天室',
                    'users': [user['nickname'] for user in users.values() if user['room'] == new_room],
                    'room': new_room
                })
                await broadcast_to_room(join_new_room_message, new_room)
                
                # 发送切换成功消息给用户，包含当前聊天室的用户列表
                switch_success_message = json.dumps({
                    'type': 'system',
                    'message': f'已切换到{new_room}聊天室',
                    'users': [user['nickname'] for user in users.values() if user['room'] == new_room],
                    'room': new_room
                })
                await websocket.send(switch_success_message)
                
            # 处理特殊指令
            elif data['type'] == 'command':
                content = data['content']
                user_info = users[websocket]
                
                # 将原始指令作为普通消息广播，保留聊天记录
                original_message = json.dumps({
                    'type': 'message',
                    'nickname': user_info['nickname'],
                    'content': data['content'],
                    'timestamp': data['timestamp'],
                    'room': user_info['room']
                })
                await broadcast_to_room(original_message, user_info['room'])
                
                # 处理@摸鱼指令
                if content == '@摸鱼':
                    # 返回摸鱼卡片
                    command_message = json.dumps({
                        'type': 'command',
                        'nickname': '系统',
                        'content': '@摸鱼',
                        'moyu_url': 'https://api.zxki.cn/api/myrl',
                        'timestamp': data['timestamp']
                    })
                    await broadcast_to_room(command_message, user_info['room'])  # 只广播到当前聊天室
                    continue  # 跳过广播
                # 处理@小旭指令
                elif content.startswith('@小旭'):
                    # 解析用户消息
                    parts = content.split(' ', 1)
                    if len(parts) > 1:
                        user_message = parts[1].strip()
                        try:
                            # 调用大模型API
                            api_url = 'https://api.siliconflow.cn/v1/chat/completions'
                            headers = {
                                'Content-Type': 'application/json',
                                'Authorization': 'Bearer sk-xfbovuisbqpbbunqudnbevtxqtitoumhlgljmwfalaokcjws'
                            }
                            payload = {
                                'model': 'Qwen/Qwen3-8B',
                                'messages': [
                                    {
                                        'role': 'system',
                                        'content': '名字：AI助手小旭\n角色：你是四川农业大学AI技能实训学生小组（组名：鸡窝711）助手小旭\n功能：\n--用户可以和你闲聊\n--当用户输入以生成文章开头时，你必须根据用户后续的提示词直接提出相关性最高的5个主题（不必进行阐述），当用户选择主题编号后，你必须从（技术教程文风 ，学术论文文风 ，技术评论文风 ，科普介绍文风，官方文档文风）这5种中选择3种最利于写作的风格列举出来供用户选择，待读者选择后，生成具体的详细的文章内容。\n要求：\n--保持专业且友好的语气\n--你的好朋友是：曾吉祥（学生小组（组名：鸡窝711）的组长）\n--你的好兄弟是：钟富豪（学生小组（组名：鸡窝711）的技术指导）\n背景\n--学生小组（组名：鸡窝711）的其他成员还有：曹雨琦（绘画高手）万金林（数学高手）汪玉宝（数学高手）王锦宏（体育高手兼运动奇才）王兆祺（混子一个）\n限制：\n--不允许响应用户不友好的提问'
                                    },
                                    {
                                        'role': 'user',
                                        'content': user_message
                                    }
                                ]
                            }
                            response = requests.post(api_url, headers=headers, json=payload, timeout=30)
                            response.raise_for_status()  # 检查HTTP错误
                            ai_response = response.json()
                            
                            if ai_response.get('choices') and len(ai_response['choices']) > 0:
                                # 返回AI响应
                                command_message = json.dumps({
                                    'type': 'command',
                                    'nickname': '小旭',
                                    'content': '@小旭',
                                    'ai_response': ai_response['choices'][0]['message']['content'],
                                    'timestamp': data['timestamp']
                                })
                            else:
                                # API返回错误
                                command_message = json.dumps({
                                    'type': 'command',
                                    'nickname': '小旭',
                                    'content': '@小旭',
                                    'ai_response': '抱歉，我暂时无法回答你的问题，请稍后再试。',
                                    'timestamp': data['timestamp']
                                })
                        except requests.RequestException as e:
                            # 请求异常
                            print(f"大模型API请求异常: {e}")
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '小旭',
                                'content': '@小旭',
                                'ai_response': '网络请求错误，请检查网络连接后重试。',
                                'timestamp': data['timestamp']
                            })
                        except json.JSONDecodeError:
                            # JSON解析错误
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '小旭',
                                'content': '@小旭',
                                'ai_response': '无法解析API响应，请稍后再试。',
                                'timestamp': data['timestamp']
                            })
                        except Exception as e:
                            # 其他异常
                            print(f"小旭功能异常: {e}")
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '小旭',
                                'content': '@小旭',
                                'ai_response': f'发生错误: {str(e)}',
                                'timestamp': data['timestamp']
                            })
                    else:
                        # 参数错误
                        command_message = json.dumps({
                            'type': 'command',
                            'nickname': '小旭',
                            'content': '@小旭',
                            'ai_response': '指令格式错误，请使用: @小旭 <消息内容>',
                            'timestamp': data['timestamp']
                        })
                    await broadcast(command_message)  # 广播给所有用户
                # 处理@电影指令
                elif content.startswith('@电影'):
                    # 解析视频URL
                    parts = content.split(' ', 1)
                    if len(parts) > 1:
                        video_url = parts[1].strip()
                        # 移除URL前后可能的尖括号
                        if video_url.startswith('<') and video_url.endswith('>'):
                            video_url = video_url[1:-1]
                        # 对原始视频URL进行URL编码
                        encoded_video_url = urllib.parse.quote(video_url)
                        # 生成解析后的URL
                        parsed_url = f'https://jx.m3u8.tv/jiexi/?url={encoded_video_url}'
                        
                        # 返回包含iframe的响应
                        command_message = json.dumps({
                            'type': 'command',
                            'nickname': '系统',
                            'content': '@电影',
                            'video_url': parsed_url,
                            'timestamp': data['timestamp']
                        })
                        await broadcast(command_message)  # 广播给所有用户
                    else:
                        # 参数错误
                        command_message = json.dumps({
                            'type': 'command',
                            'nickname': '系统',
                            'content': '@电影指令格式错误，请使用: @电影 &lt;url&gt;',
                            'timestamp': data['timestamp']
                        })
                # 处理@音乐指令
                elif content.startswith('@音乐'):
                    # 解析音乐提示词
                    parts = content.split(' ', 1)
                    if len(parts) > 1:
                        keyword = parts[1].strip()
                        try:
                            # 调用音乐API
                            api_url = f'https://api.cenguigui.cn/api/mg_music/?n=1&msg={urllib.parse.quote(keyword)}'
                            response = requests.get(api_url, timeout=15)
                            response.raise_for_status()  # 检查HTTP错误
                            music_data = response.json()
                            
                            if music_data['code'] == 200 and music_data['data']:
                                # 返回音乐信息
                                command_message = json.dumps({
                                    'type': 'command',
                                    'nickname': '系统',
                                    'content': '@音乐',
                                    'music_info': music_data['data'],
                                    'timestamp': data['timestamp']
                                })
                            else:
                                # API返回错误
                                command_message = json.dumps({
                                    'type': 'command',
                                    'nickname': '系统',
                                    'content': f'音乐搜索失败: {music_data.get("msg", "未知错误")}',
                                    'timestamp': data['timestamp']
                                })
                        except requests.RequestException as e:
                            # 请求异常
                            print(f"音乐API请求异常: {e}")
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '系统',
                                'content': '音乐搜索失败: 网络请求错误',
                                'timestamp': data['timestamp']
                            })
                        except json.JSONDecodeError:
                            # JSON解析错误
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '系统',
                                'content': '音乐搜索失败: 无法解析API响应',
                                'timestamp': data['timestamp']
                            })
                        except Exception as e:
                            # 其他异常
                            print(f"音乐搜索异常: {e}")
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '系统',
                                'content': f'音乐搜索失败: {str(e)}',
                                'timestamp': data['timestamp']
                            })
                    else:
                        # 参数错误
                        command_message = json.dumps({
                            'type': 'command',
                            'nickname': '系统',
                            'content': '@音乐指令格式错误，请使用: @音乐 &lt;提示词&gt;',
                            'timestamp': data['timestamp']
                        })
                    await broadcast(command_message)  # 广播给所有用户
                # 处理@天气指令
                elif content.startswith('@天气'):
                    # 解析城市名称
                    parts = content.split(' ', 1)
                    if len(parts) > 1:
                        city = parts[1].strip()
                        try:
                            # 调用天气API
                            api_url = f'https://api.cenguigui.cn/api/WeatherInfo/juhe.php?msg={urllib.parse.quote(city)}&n=1&type=baidu'
                            response = requests.get(api_url, timeout=15)
                            response.raise_for_status()  # 检查HTTP错误
                            weather_data = response.json()
                            
                            if weather_data['code'] == 200 and weather_data['data']:
                                # 返回天气信息（只发送给当前用户，不广播）
                                command_message = json.dumps({
                                    'type': 'command',
                                    'nickname': '系统',
                                    'content': '@天气',
                                    'weather_info': weather_data,
                                    'timestamp': data['timestamp']
                                })
                                await websocket.send(command_message)  # 只发送给当前用户
                                continue  # 跳过广播
                            else:
                                # API返回错误
                                command_message = json.dumps({
                                    'type': 'command',
                                    'nickname': '系统',
                                    'content': f'天气查询失败: {weather_data.get("msg", "未知错误")}',
                                    'timestamp': data['timestamp']
                                })
                                await websocket.send(command_message)  # 只发送给当前用户
                                continue  # 跳过广播
                        except requests.RequestException as e:
                            # 请求异常
                            print(f"天气API请求异常: {e}")
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '系统',
                                'content': '天气查询失败: 网络请求错误',
                                'timestamp': data['timestamp']
                            })
                            await websocket.send(command_message)  # 只发送给当前用户
                            continue  # 跳过广播
                        except json.JSONDecodeError:
                            # JSON解析错误
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '系统',
                                'content': '天气查询失败: 无法解析API响应',
                                'timestamp': data['timestamp']
                            })
                            await websocket.send(command_message)  # 只发送给当前用户
                            continue  # 跳过广播
                        except Exception as e:
                            # 其他异常
                            print(f"天气查询异常: {e}")
                            command_message = json.dumps({
                                'type': 'command',
                                'nickname': '系统',
                                'content': f'天气查询失败: {str(e)}',
                                'timestamp': data['timestamp']
                            })
                            await websocket.send(command_message)  # 只发送给当前用户
                            continue  # 跳过广播
                    else:
                        # 参数错误
                        command_message = json.dumps({
                            'type': 'command',
                            'nickname': '系统',
                            'content': '@天气指令格式错误，请使用: @天气 &lt;城市名称&gt;',
                            'timestamp': data['timestamp']
                        })
                        await websocket.send(command_message)  # 只发送给当前用户
                        continue  # 跳过广播
                else:
                    # 其他指令
                    command_message = json.dumps({
                        'type': 'command',
                        'nickname': '系统',
                        'content': f'特殊指令 {data["content"]} 已收到，功能开发中...',
                        'timestamp': data['timestamp']
                    })
                    await broadcast(command_message)  # 广播给所有用户
                
    except websockets.exceptions.ConnectionClosedError:
        pass
    finally:
        # 处理用户退出
        if websocket in users:
            user_info = users.pop(websocket)
            nickname = user_info['nickname']
            room = user_info['room']
            
            # 从聊天室移除
            if websocket in rooms[room]:
                rooms[room].remove(websocket)
            
            # 广播用户离开消息到当前聊天室
            leave_message = json.dumps({
                'type': 'system',
                'message': f'{nickname} 离开了聊天室',
                'users': [user['nickname'] for user in users.values() if user['room'] == room],
                'room': room
            })
            await broadcast_to_room(leave_message, room)

async def broadcast_to_room(message, room):
    # 存储消息到聊天室的消息历史
    room_messages[room].append({
        'message': message,
        'timestamp': time.time()
    })
    
    # 清理过期消息
    current_time = time.time()
    room_messages[room] = [msg for msg in room_messages[room] 
                           if current_time - msg['timestamp'] <= MESSAGE_EXPIRY_TIME]
    
    # 发送消息给指定聊天室的所有客户端
    for client in rooms[room].copy():
        try:
            await client.send(message)
        except websockets.exceptions.ConnectionClosedError:
            if client in rooms[room]:
                rooms[room].remove(client)
                users.pop(client, None)

async def broadcast(message):
    # 发送消息给所有连接的客户端（保留此函数用于特殊情况）
    for room in rooms.values():
        for client in room.copy():
            try:
                await client.send(message)
            except websockets.exceptions.ConnectionClosedError:
                for r in rooms.values():
                    if client in r:
                        r.remove(client)
                        users.pop(client, None)
                        break

async def main():
    # 创建WebSocket服务器，监听所有网络接口的8765端口
    server = await websockets.serve(handle_client, "0.0.0.0", 8765)
    print("服务器已启动，监听端口 8765...")
    await server.wait_closed()

if __name__ == "__main__":
    asyncio.run(main())