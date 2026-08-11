# Cloud Agent 开发环境说明

本目录下的 [`environment.json`](./environment.json) 定义了 `daily_chat` 仓库在
[Cursor Cloud Agent](https://cursor.com/docs/cloud-agent/setup) 中运行时的开发环境。
它是**仓库托管(repository-managed)**的配置——随代码一起进版本控制,是优先级最高的
环境来源。合并到默认分支后,后续新启动的 Cloud Agent 会自动使用它,无需在面板里另存。

## 这个环境能做什么

有了这套配置,Cloud Agent 一启动就是一台可直接干活的开发机,能够:

- 免手动安装:按锁文件干净、可重复地装好项目依赖。
- 一键起服务:自动在可见终端里运行实时聊天服务器,日志随时可看、可重启。
- 跑测试:执行单元测试与端到端 Socket.IO 测试(`npm test`)。
- 浏览器实测:通过暴露的 3000 端口做真实交互测试(如双人实时聊天)。
- 可复现构建:可打快照并在全新 Cloud Agent 中验证环境可一致重建。

## 配置字段

| 字段 | 值 | 作用 |
| --- | --- | --- |
| `name` | `daily_chat` | 环境名称。 |
| `install` | `npm ci` | 检出代码后运行,按 `package-lock.json` 干净安装依赖。幂等,可重复运行。 |
| `terminals[0]` | `npm start`(名为 `server`) | 每次启动机器时在一个持久、可见的终端里运行聊天服务器(3000 端口),便于查看日志与重启。 |
| `ports[0]` | `3000` | 暴露 Web 端口,供浏览器访问 / 预览。 |

## 生命周期(install / terminals 的区别)

- `install` 用于**一次性、可重复**的依赖准备,必须能正常结束——不要在这里放常驻服务、
  迁移或测试。
- `terminals` 用于**长期前台进程**(如开发服务器 / worker),日志与生命周期对 agent 可见,
  可随时查看和重启。因此聊天服务器放在 `terminals` 而不是 `install` 里。

## 本地复现

在本机跑出与该环境一致的效果:

```bash
npm ci        # 安装依赖(对应 install)
npm start     # 启动服务器,访问 http://localhost:3000(对应 terminals 的 server)
npm test      # 运行测试套件
```

## 验证结论

该环境已端到端验证通过:

- `npm ci` 干净、幂等(连续两次),`npm audit` 报告 0 漏洞。
- `npm test` 4/4 通过(单元 + 端到端广播)。
- `npm start` 后 `/api/health`、`/api/messages` 与聊天界面均正常响应。
- 浏览器双标签页实时聊天正常,在线人数正确显示。
- 触发的草稿环境构建成功;从该构建启动的全新 Cloud Agent 复验通过
  (Node v22.14.0、依赖齐全、接口正常、测试 4/4)。
