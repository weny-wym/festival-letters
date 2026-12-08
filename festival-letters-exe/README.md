# 节日来信 · 单文件本地版

## 1. 概述

`FestivalLetters.exe` 把原项目文件夹中的 **11 个页面、9 组节日音频、9 套 favicon、9 张 OG 分享图以及项目文档** 全部嵌入到单个 Windows 可执行文件中，共 **72 个内嵌资源、15,875,078 字节**。

- 双击即可运行，无需安装 Node.js / Python / .NET / VC++ 运行库；
- 运行时不依赖外部文件，无需联网；
- 启动后仅在本机 `127.0.0.1` 上以随机空闲端口提供站点，并自动调用系统默认浏览器打开入口页；
- 站点目录结构与原项目完全一致（`/shengdan.html`、`/festival-spring.html`、`/assets/audio/...`），因此原页面内的相对路径、节日切换、音频与 favicon 引用全部保持不变。

程序本体大小 16,720,330 字节（约 15.9 MiB）。

## 2. 运行环境

| 项目 | 要求 |
| --- | --- |
| 操作系统 | Windows 10 / 11（x64） |
| 第三方运行时 | 无（静态链接） |
| 依赖的系统组件 | 仅 `KERNEL32.dll`、`msvcrt.dll`、`SHELL32.dll`、`WS2_32.dll` |
| 网络 | 不需要联网；仅本机回环通信 |

## 3. 使用方式

### 3.1 双击运行

双击 `FestivalLetters.exe`，控制台窗口会显示访问地址（形如 `http://127.0.0.1:52341/`），浏览器自动打开入口页（`index.html` 自动进入圣诞页）。页面顶部可切换 9 个节日。关闭控制台窗口或按 `Ctrl+C` 即可退出。

### 3.2 命令行参数

```text
FestivalLetters.exe [选项]

  --port <0-65535>   监听端口，默认 0（自动分配空闲端口）
  --open <页面>      启动后打开的页面，如 festival-spring.html（默认 index.html）
  --no-browser       启动后不自动打开浏览器
  --json             就绪后向 stdout 输出一行 JSON（含 url/port/pid），且不弹浏览器
  --stdin            从 stdin 读取控制指令：shutdown / exit / quit / stop；stdin 关闭亦退出
  --idle-exit <秒>   无请求超过指定秒数后自动退出（0 表示不启用）
  --list             输出内嵌资源清单（JSON）后退出
  --export <目录>    将内嵌资源完整导出到指定目录后退出
  --version          显示版本号
  --help             显示帮助

退出码：0 正常 / 1 运行错误 / 2 参数错误 / 3 端口占用
```

示例：

```powershell
.\FestivalLetters.exe --port 8080 --no-browser
.\FestivalLetters.exe --json --stdin --no-browser --idle-exit 60
.\FestivalLetters.exe --export .\extracted
```

## 4. 目录内容

| 文件 | 说明 |
| --- | --- |
| `FestivalLetters.exe` | 单文件主程序（含全部页面与静态资源） |
| `README.md` | 本说明 |
| `INTEGRATION.md` | 跨语言调用 / 嵌入接口说明（C、C++、Python、Lua、Java 等） |
| `RESOURCES.txt` | 内嵌资源清单（路径、大小、MIME、SHA-256） |
| `SHA256SUMS.txt` | 主程序完整性校验值 |

## 5. 内置站点与访问路径

| 内容 | 本地路径 |
| --- | --- |
| 入口页（自动跳转圣诞页） | `/` 或 `/index.html` |
| 圣诞 / 新春 / 元宵 / 情人节 / 感恩节 / 万圣夜 / 跨年 / 毕业 / 生日 | `/shengdan.html`、`/festival-spring.html` … |
| 背景音乐与音效 | `/assets/audio/*.wav` |
| favicon（16/32 PNG 与 ICO） | `/assets/favicon/*` |
| OG 分享图 | `/assets/og/*.png` |
| 项目文档 | `/DEPLOY.md`、`/docs/*.md` |

## 6. 功能一致性说明

- 3D 场景、降雪、信物弹层、节日切换、祝福文案、音频播放（循环 / 音量 / 淡入淡出 / Web Audio 降级）均按原逻辑运行，仅访问方式由本地文件变为同源 HTTP。
- 音频自动播放仍受浏览器策略限制，需要用户点击一次（与原网页行为一致）。
- 音效偏好通过 `localStorage` 保存，按本地回环地址独立存储，不影响线上站点。
- 页面中的 OG / Twitter 元数据为社交平台抓取用的绝对地址，不参与本地渲染，也不会产生额外外部请求。
- 内嵌的静态资源与源文件逐字节一致（见第 8 节验收记录）。

## 7. 安全说明

- 服务仅绑定 `127.0.0.1`，不监听局域网或公网地址；使用独占地址复用（`SO_EXCLUSIVEADDRUSE`）避免端口劫持。
- 不写注册表、不注册服务 / 计划任务 / 开机启动项；运行期间不落盘（仅 `--export` 会在用户指定目录写出文件）。
- 路径规范化并阻断 `..` 目录穿越（含 `%2e%2e` 编码形式）；不提供目录列举；请求头限制 64 KB；仅支持 `GET` / `HEAD`。
- 程序无壳、无自解压、无压缩壳、无混淆、无下载器行为，静态链接 MinGW-w64 运行库，仅依赖上述 Windows 系统 DLL。
- 程序未做代码签名，首次运行可能出现 SmartScreen「未知发布者」提示，这是所有未签名程序的常规提示，并非查毒结果；请用 `SHA256SUMS.txt` 核对文件完整性。正式对外分发建议使用代码签名证书。
- 构建机的 Windows Defender 由第三方安全软件接管、处于停用状态，因此未能提供本机杀毒扫描结果；可在目标机器上对 EXE 直接扫描，并与 `SHA256SUMS.txt` 的哈希比对。

## 8. 验收记录

验收日期：2026-12-08，Windows x64 本机环境。

| 项目 | 结果 |
| --- | --- |
| 资源完整性 | 72 个内嵌资源经 HTTP 获取后逐一计算 SHA-256，与源文件 0 差异 |
| 页面可用性 | 11 个 HTML 全部返回 200；`HEAD` 响应长度与实体一致 |
| 音频 Range | `bytes=100-299` 返回 `206` 且 `Content-Range` 正确 |
| 404 / 目录穿越 | 不存在的页面、`/../../Windows/win.ini`、`/%2e%2e/...` 均被拒绝 |
| 方法限制 | `POST` 返回 `405`，并声明 `Allow: GET, HEAD` |
| favicon / 文档 | `/favicon.ico`、`/docs/*.md`、`/DEPLOY.md` 均正常 |
| 自动端口 | `--port 0` 正确分配端口并在 `--json` 中输出 |
| 自动退出 | `--idle-exit 2` 在约 3.2 秒后以退出码 0 结束 |
| 参数校验 | 非法端口 / 未知参数 / 不存在页面均返回退出码 2 |
| 资源导出 | `--export` 导出 72 个文件，与源文件逐字节一致 |
| 浏览器验证 | 圣诞页完整渲染；点击音乐开关后控制台无报错；切换新春页成功加载 |
| 源文件保护 | 72 个源文件 SHA-256 与打包时一致，原目录未新增临时文件 |

## 9. 未打包内容说明

以下内容不属于站点运行资源，未嵌入程序（原文件仍完整保留在原目录中）：

- `.git`（版本历史）、`.screenshots`（测试截图）、`.gitignore`（开发工具配置）；
- `.trae-html-share-packages`（9 个历史离线分享 ZIP，约 250 MB）；
- `festival-letters-offline-20261208-3753d5db.zip`（旧版离线分发包）。

站点运行所需的全部页面、音频、图标、分享图与文档均已完整嵌入。

## 10. 常见问题

- **浏览器没有自动打开**：手动访问控制台显示的地址，或检查系统默认浏览器关联。
- **端口冲突**：默认使用随机端口；固定端口被占用时程序返回退出码 3，可改用 `--port 0`。
- **想直接进入某个节日**：使用 `--open festival-birthday.html`。
- **需要原始文件**：执行 `--export <目录>` 完整导出。
- **在其他语言中调用**：见 `INTEGRATION.md`。

## 11. 构建信息

- 编译器：MinGW-w64 g++ 16.1.0（x86_64-w64-mingw32）
- 选项：`-O2 -std=c++17 -municode -static -static-libgcc -static-libstdc++`
- 链接：`ws2_32`、`shell32`
- 子系统：控制台（Console）
- 版本资源：`FestivalLetters.exe` 1.0.0.0，含图标与 `asInvoker` 清单（不请求管理员权限）
