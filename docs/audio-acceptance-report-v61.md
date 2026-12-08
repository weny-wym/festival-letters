# v6.1 音色分音表替换验收报告

| 项目 | 内容 |
|---|---|
| 版本 | `audio-v6.1` |
| 日期 | 2026-12-08 |
| 变更范围 | 新春 `guzhengBright`、圣诞 `musicBoxBright` 两组分音表 |
| 变更依据 | `docs/audio-perceptual-evaluation-v6.md` 第 9 节 Q/H 方案 |
| 结论 | 全部验收项通过；线上与离线播放正常 |

---

## 1. 变更内容

### 1.1 新春 Q 方案

替换 `TIMBRES.guzhengBright`：

```js
[[1, 1], [2, 0.5425], [3, 0.35], [4, 0.2075], [5, 0.125], [6, 0.0725], [7, 0.04375]]
```

### 1.2 圣诞 H 方案

替换 `TIMBRES.musicBoxBright`：

```js
[[1, 0.89], [2, 0.31], [3, 0.225], [4, 0.14], [5.01, 0.09], [7.02, 0.0475], [9, 0.0225]]
```

### 1.3 变更边界

生成器差异仅包含：

- `OUT_DIR` 切换为 v6.1 临时目录；
- 上述两组分音表；
- 两个 variant 的 `id/label` 改为 `v61 / v6.1 分音替换`。

其余曲目参数、BPM、调性、节奏、混响、增益、格式与处理链路均未改动。

---

## 2. 产物与哈希

| 项目 | 新春 | 圣诞 |
|---|---|---|
| 文件 | `assets/audio/bgm-spring-v61.wav` | `assets/audio/bgm-christmas-v61.wav` |
| 大小 | 1,058,444 B | 1,134,044 B |
| 时长 | 24.000 s | 25.714 s |
| SHA-256 | `5A8D86155978886481CC6E98C38F21DB60192870CF9F9E3B5950C3CFAE02A950` | `23C74ED743491AC9A65207F2CE09B9E3598CEAEEEEFA7DA53DF1E47371F67EFD` |
| 缓存参数 | `?v=5a8d8615` | `?v=23c74ed7` |
| 页面引用 | 10 处 | 10 处 |

> 两首 v6.1 渲染文件与验收前试渲染的 `spring-q.wav`、`christmas-h.wav` 逐字节一致，确认渲染链路未引入额外变量。

---

## 3. 验收结果

### 3.1 音色还原度

| 检查项 | 新春 | 圣诞 | 结果 |
|---|---|---|---|
| 分音表目标匹配 | 7 个分音逐项一致 | 7 个分音逐项一致 | PASS |
| 渲染指纹 | 与 Q 试渲染 SHA-256 一致 | 与 H 试渲染 SHA-256 一致 | PASS |
| 频谱质心 | 1,262→1,284 Hz | 1,015→1,047 Hz | PASS |
| 85% 滚降 | 1,981 Hz（不变） | 1,184→1,314 Hz | PASS |
| 音色方向 | 古筝泛音略增，仍偏温润 | 音乐盒泛音增加，更通透 | PASS |

### 3.2 分音匹配精度

| 检查项 | 结果 |
|---|---|
| `guzhengBright` 与 Q 目标数组 | 0 差异 |
| `musicBoxBright` 与 H 目标数组 | 0 差异 |
| 非目标参数改动 | 0 处 |
| 分音数量/频率点 | 7 / 7，无错位、无漏配 |

### 3.3 客观指标

| 指标 | 验收线 | 新春 v6.1 | 圣诞 v6.1 | 结果 |
|---|---|---|---|---|
| 亮度 | 新春 ≤0.141；圣诞 0.090–0.095 | **0.1401** | **0.0931** | PASS |
| 2–4 kHz | 不低于 −7.5 dB | −5.1 dB | **−6.8 dB** | PASS |
| 4–8 kHz | 不低于 −14.5 dB | **−9.7 dB** | **−13.3 dB** | PASS |
| 8–10.5 kHz | 不低于 −20.5 dB | **−17.2 dB** | **−19.9 dB** | PASS |
| 低频占比 | 新春 ≤0.315；圣诞 ≤0.170 | **0.3074** | **0.1621** | PASS |
| Crest | ≥7.4 | **7.91** | **7.66** | PASS |
| 起音次数 | 新春 ≥68；圣诞 ≥43 | **69** | **45** | PASS |
| 尾音比 | ≤0.712 | **0.679** | **0.708** | PASS |
| 晚期/早期 | 新春 ≤1.65；圣诞 ≤1.70 | **1.558** | **1.643** | PASS |
| 峰值 / 削波 | 0.88 / 0 | **0.88 / 0** | **0.88 / 0** | PASS |

### 3.4 格式与电平

| 检查项 | 新春 | 圣诞 | 结果 |
|---|---|---|---|
| 编码 | PCM / RIFF-WAVE | PCM / RIFF-WAVE | PASS |
| 采样率 | 22,050 Hz | 22,050 Hz | PASS |
| 位深 | 16-bit | 16-bit | PASS |
| 声道 | mono | mono | PASS |
| 字节率 / 码率 | 44,100 B/s / 352.8 kbps | 44,100 B/s / 352.8 kbps | PASS |
| RMS | 0.1113（−19.07 dBFS） | 0.1149（−18.79 dBFS） | PASS |
| 直流偏移 | +0.000357 | −0.000023 | PASS |
| 循环边界 | 首/尾样本为 0 | 首/尾样本为 0 | PASS |

### 3.5 主题切换兼容性

| 检查项 | 结果 |
|---|---|
| 圣诞页 → 新春页切换 | PASS，`body[data-festival=spring]`，BGM 切为 `bgm-spring-v61.wav?v=5a8d8615` |
| 新春页 → 圣诞页切换 | PASS，`body[data-festival=christmas]`，BGM 切为 `bgm-christmas-v61.wav?v=23c74ed7` |
| 9 个页面主题键 | PASS，全部与页面主题一致 |
| 非新春/圣诞页面 BGM | PASS，继续使用各自 `v2` 音频，未被误替换 |

### 3.6 全场景播放稳定性

| 场景 | 结果 |
|---|---|
| 本地桌面播放（1366×768） | PASS，播放/暂停/循环/音量正常 |
| 音量档位 | PASS，0.3 / 0.6 / 0.85 均可设置 |
| 循环播放 | PASS，尾端回绕后继续播放，无中断 |
| 9 个页面加载 | PASS，无控制台异常、无 4xx/5xx 资源请求、无横向溢出 |
| 移动端 390×844 | PASS，生日页布局与音乐按钮正常 |
| 离线包播放 | PASS，两首均播放，0 个联网请求 |
| 离线包静态校验 | PASS，`issues: []`，65 条目 |

---

## 4. 问题与修复

本轮未发现参数错配、漏配、格式异常或播放故障。

验收过程中仅修正测试脚本的旧版本断言（由 `v6` 改为 `v61`），不涉及业务代码。

---

## 5. 兼容性与回滚

| 项目 | 说明 |
|---|---|
| 页面接口 | 不变，仍为 `#bgmPlayer` + `#musicButton` |
| 音量上限 | 不变，0.85 |
| 循环/淡入淡出 | 不变 |
| 旧 v5 音频 URL | 继续 404 |
| 旧 v6 音频 URL | v6.1 上线后 404，需改用 v61 地址 |
| 回滚 | `git revert` 本次提交即可恢复 v6 文件与引用；离线包需按回滚版本重建 |

---

## 6. 离线包

| 项目 | 值 |
|---|---|
| 文件 | `festival-letters-offline-20261208-3753d5db.zip` |
| 大小 | 13,216,797 B（12.60 MB） |
| 条目 | 65 |
| SHA-256 | `2F229D4BECDF1BEC9C7FE7FAEC18DDBC6DC93D1ADB2BFAE5C90A15E363709D09` |
| 静态校验 | `issues: []`，`unversioned: 0`，`hashBad: 0` |
| 离线播放 | 2/2 PASS，`httpRequests: []` |

---

## 7. 复现命令

```text
node %TEMP%\gen-bgm-v61.js
node %TEMP%\perceptual-v61.js
powershell -NoProfile -ExecutionPolicy Bypass -File %TEMP%\run-test-v61-local.ps1
node %TEMP%\build-offline-package.js
python %TEMP%\zip-offline-package.py
python %TEMP%\extract-offline-package.py
node %TEMP%\verify-offline-static.js
powershell -NoProfile -ExecutionPolicy Bypass -File %TEMP%\run-test-package-audio.ps1
```

---

## 8. 结论

v6.1 仅替换两组分音表，未改动其他音频参数。分音表匹配、渲染指纹、格式电平、亮度/频响、低频/动态、尾音、主题切换与全场景播放均通过验收，可交付。
