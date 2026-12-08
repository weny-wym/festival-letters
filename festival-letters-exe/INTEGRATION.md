# 跨语言调用与嵌入接口说明

`FestivalLetters.exe` 是一个自包含的独立进程（不是 DLL），对外提供三类标准接口，任何能启动子进程、读写管道、发起 HTTP 请求的语言都可以调用或嵌入：

1. **进程接口**：命令行参数 + stdout 单行 JSON + stdin 控制指令 + 标准退出码；
2. **HTTP 接口**：启动后在本机回环地址提供完整站点，可直接嵌入 WebView2 / CEF / Electron / Qt WebEngine；
3. **资源导出接口**：`--export` 将内嵌资源原样导出，供原生程序自行托管。

## 1. 进程接口约定

### 1.1 启动参数（集成场景推荐组合）

```text
FestivalLetters.exe --json --stdin --no-browser [--port 0] [--open 页面] [--idle-exit 秒]
```

- `--json`：不打印横幅，只在就绪后输出 **一行** JSON，并且不自动弹出浏览器；
- `--stdin`：开启 stdin 控制通道；stdin 被关闭（EOF）时进程自动退出；
- `--no-browser`：不调用系统默认浏览器（嵌入自有 WebView 时必须加）；
- `--port 0`：自动选择空闲端口，多个实例互不冲突；
- `--idle-exit <秒>`：无人访问时自动回收进程，避免调用方异常退出后遗留后台进程。

### 1.2 就绪输出（stdout，单行 JSON）

```json
{"status":"ready","app":"festival-letters","version":"1.0.0","host":"127.0.0.1","port":52341,"url":"http://127.0.0.1:52341/","pages":11,"resources":72,"entry":"index.html","pid":12345}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `status` | string | 固定为 `ready` |
| `app` / `version` | string | 应用标识与版本 |
| `host` / `port` | string / int | 监听地址与端口 |
| `url` | string | 直接可访问的入口地址（含 `--open` 指定页面） |
| `pages` / `resources` | int | 内嵌 HTML 页面数 / 资源总数 |
| `entry` | string | 入口页面文件名 |
| `pid` | int | 进程 ID |

调用方应**按行读取**该输出（以 `\n` 结束，单次写入并 flush）。

### 1.3 控制指令（stdin）

| 指令 | 行为 |
| --- | --- |
| `shutdown` / `exit` / `quit` / `stop` | 优雅退出，退出码 0 |
| 关闭 stdin（EOF） | 视为退出信号，退出码 0 |

### 1.4 退出码

| 退出码 | 含义 |
| --- | --- |
| 0 | 正常结束（控制指令、EOF、空闲超时、Ctrl+C） |
| 1 | 运行错误（套接字初始化、导出失败等） |
| 2 | 参数错误（未知参数、非法端口、页面不存在等） |
| 3 | 端口被占用导致绑定失败 |

### 1.5 辅助模式（不常驻）

```text
FestivalLetters.exe --list              # 输出内嵌资源清单 JSON 后退出
FestivalLetters.exe --export <目录>     # 导出全部资源后退出
FestivalLetters.exe --version           # 版本号
```

`--list` 输出结构：

```json
{"app":"festival-letters","version":"1.0.0","resourceCount":72,"totalSize":15875078,
 "pages":["index.html","shengdan.html","..."],
 "resources":[{"path":"assets/audio/bgm-spring-v61.wav","size":1058444,"mime":"audio/wav"}]}
```

`--export` 输出结构：

```json
{"status":"exported","target":"C:\\path\\out","files":72,"bytes":15875078}
```

## 2. HTTP 接口约定

- 基地址：`http://127.0.0.1:<port>/`（只监听回环地址，局域网与公网不可达）；
- 方法：`GET`、`HEAD`（其他方法返回 `405` 并带 `Allow: GET, HEAD`）；
- 路径：与原项目目录一致，如 `/shengdan.html`、`/assets/audio/bgm-christmas-v61.wav`、`/docs/audio-config-v6.md`；
- 支持单区间 `Range` 请求（`bytes=a-b`、`bytes=a-`、`bytes=-n`），音频可拖动定位，响应 `206`；
- 不存在的资源返回内置 `404` 页面；目录穿越与目录列举均被禁止；
- 每次响应携带 `Content-Type`、`Content-Length`、`Accept-Ranges`、`Cache-Control`、`X-Content-Type-Options: nosniff`，连接为 `Connection: close`。

嵌入 WebView 时，只需把控件导航到 JSON 中的 `url`；页面内部全部使用相对路径，无需额外配置。

## 3. 各语言示例

以下示例均假设 `FestivalLetters.exe` 与调用程序在同一目录（或替换为绝对路径）。

### 3.1 C（Win32）

```c
#include <windows.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    SECURITY_ATTRIBUTES sa = { sizeof(sa), NULL, TRUE };
    HANDLE childInR = NULL, parentInW = NULL, parentOutR = NULL, childOutW = NULL;
    CreatePipe(&childInR, &parentInW, &sa, 0);   /* 父进程写 -> 子进程 stdin */
    CreatePipe(&parentOutR, &childOutW, &sa, 0); /* 子进程 stdout -> 父进程读 */

    STARTUPINFOA si = { sizeof(si) };
    si.dwFlags = STARTF_USESTDHANDLES;
    si.hStdInput = childInR;
    si.hStdOutput = childOutW;
    si.hStdError = childOutW;

    char cmdline[] = "FestivalLetters.exe --json --stdin --no-browser --port 0";
    PROCESS_INFORMATION pi = {0};
    BOOL ok = CreateProcessA(NULL, cmdline, NULL, NULL, TRUE,
                             CREATE_NO_WINDOW, NULL, NULL, &si, &pi);
    CloseHandle(childInR);
    CloseHandle(childOutW);
    if (!ok) return 1;

    char line[2048];
    DWORD n = 0;
    ReadFile(parentOutR, line, sizeof(line) - 1, &n, NULL);   /* 建议循环读到 '\n' */
    line[n] = '\0';
    printf("ready: %s\n", line);   /* 解析 url 字段后交给 WinHTTP / WebView2 */

    const char *stop = "shutdown\n";
    DWORD written = 0;
    WriteFile(parentInW, stop, (DWORD)strlen(stop), &written, NULL);
    WaitForSingleObject(pi.hProcess, 5000);

    CloseHandle(parentInW);
    CloseHandle(parentOutR);
    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);
    return 0;
}
```

编译：`gcc demo.c -o demo.exe`（`CREATE_NO_WINDOW` 可避免控制台窗口闪现）。

### 3.2 C++

与 C 版本流程相同（`CreatePipe` + `CreateProcess` + `CreateNoWindow`），读取一行 JSON 后用 `std::string` 解析 `"url"` 字段，再交给 `cpp-httplib`、`libcurl`、`WinHTTP` 或 WebView2 使用。Qt 场景可直接使用 `QProcess`：

```cpp
QProcess proc;
proc.start("FestivalLetters.exe", {"--json", "--stdin", "--no-browser"});
proc.waitForReadyRead(5000);
QJsonObject info = QJsonDocument::fromJson(proc.readLine()).object();
QString url = info.value("url").toString();   // 交给 QWebEngineView::load(QUrl(url))
// 结束时：
proc.write("shutdown\n");
proc.waitForFinished(5000);
```

### 3.3 Python

```python
import json
import subprocess
import urllib.request

proc = subprocess.Popen(
    [r"FestivalLetters.exe", "--json", "--stdin", "--no-browser", "--idle-exit", "60"],
    stdin=subprocess.PIPE, stdout=subprocess.PIPE,
    stderr=subprocess.DEVNULL, text=True, encoding="utf-8")

info = json.loads(proc.stdout.readline())      # 就绪行
print("访问地址:", info["url"])

with urllib.request.urlopen(info["url"], timeout=10) as resp:
    print(resp.status, resp.headers["Content-Type"], len(resp.read()))

proc.stdin.write("shutdown\n")
proc.stdin.flush()
print("exit:", proc.wait(timeout=10))
```

### 3.4 Lua

```lua
-- 1) 读取资源清单（r 模式管道）
local f = assert(io.popen('"FestivalLetters.exe" --list', "r"))
local resource_json = f:read("*a")
f:close()
print(resource_json)

-- 2) 启动服务并访问（需要 luasocket）
-- local p = io.popen('"FestivalLetters.exe" --json --no-browser --idle-exit 60 2>nul')
-- local ready = p:read("*l")          -- 就绪 JSON
-- local http = require("socket.http") -- 解析 ready 中的 url 后用 socket.http.request(url)
```

### 3.5 Java

```java
import java.io.*;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;

public class Demo {
    public static void main(String[] args) throws Exception {
        Process p = new ProcessBuilder(
                "FestivalLetters.exe", "--json", "--stdin", "--no-browser", "--idle-exit", "60")
                .redirectError(ProcessBuilder.Redirect.DISCARD)
                .start();

        BufferedReader br = new BufferedReader(
                new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8));
        String ready = br.readLine();                       // 就绪 JSON
        System.out.println(ready);
        String url = ready.replaceAll(".*\"url\":\"([^\"]+)\".*", "$1");

        HttpResponse<String> resp = HttpClient.newHttpClient().send(
                HttpRequest.newBuilder(URI.create(url)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
        System.out.println(resp.statusCode());

        p.getOutputStream().write("shutdown\n".getBytes(StandardCharsets.UTF_8));
        p.getOutputStream().flush();
        System.out.println("exit: " + p.waitFor());
    }
}
```

> 生产代码请使用 JSON 库解析就绪行，示例中的正则为简化写法。

### 3.6 其他语言 / 脚本

Bash / PowerShell 也可直接使用：

```powershell
$p = Start-Process -FilePath .\FestivalLetters.exe `
     -ArgumentList '--json','--stdin','--no-browser' -PassThru -RedirectStandardOutput ready.txt
# 读取 ready.txt 首行的 url 后访问；退出：
$p.CloseMainWindow() | Out-Null
```

## 4. 嵌入与进程管理建议

1. 通过 `--json --stdin --no-browser` 启动，始终以 stdout 首个 `\n` 行为就绪信号，不要依赖固定延时；
2. 使用 `CREATE_NO_WINDOW`（C/C++）或等效选项隐藏控制台窗口；
3. 正常退出优先写入 `shutdown\n` 并关闭 stdin；同时设置 `--idle-exit` 作为调用方崩溃时的兜底回收；
4. 多实例部署时使用 `--port 0`，从 JSON 读取实际端口，避免端口冲突；
5. 若仅需静态资源而不需要内置服务，使用 `--export` 后由宿主程序自行托管，行为与线上站点一致。

## 5. 安全边界

- 服务只绑定 `127.0.0.1`，不会向局域网或公网暴露端口；
- 不读取外部文件、不写注册表、不创建服务或启动项；只有 `--export` 会写入你指定的目录；
- 所有请求路径都会做规范化与 `..` 拦截，且不提供目录列举；
- 调用方无需管理员权限（清单为 `asInvoker`）。
