# GitHub Pages 部署说明

## 部署配置

- 仓库：`https://github.com/weny-wym/festival-letters`
- 部署分支：`main`
- 部署路径：`/`（仓库根目录）
- 构建方式：GitHub Pages 默认构建（legacy / Jekyll 兼容，无自定义 Actions）
- 站点地址：`https://weny-wym.github.io/festival-letters/`
- HTTPS：已强制启用
- 自定义域名：未配置（使用 github.io 子域名）

## 目录约定

- 入口页：`index.html`（自动跳转圣诞页，并提供 9 个节日入口）
- 页面：根目录下 9 个节日 HTML
- 静态资源：`assets/audio`、`assets/favicon`、`assets/og`
- 所有页面资源使用相对路径，因此必须保持 `index.html` 与 `assets/` 同级部署在根目录

## 更新流程

1. 修改本地文件并自测
2. `git add -A`
3. `git commit -m "描述本次变更"`
4. `git push origin main`
5. 等待 Pages 构建完成（通常 1 分钟内，可在仓库 Actions / Settings → Pages 查看）
6. 打开站点验证页面与资源

## 缓存与版本

- 静态资源引用带 `?v=<sha256 前 8 位>` 版本参数；资源内容变化后需同步更新版本号
- HTML 本身无构建步骤，推送后即生效；如浏览器缓存较旧，可强制刷新

## 部署后验证清单

- 首页与 9 个节日页返回 200
- 3D 场景、降雪、信物弹层、节日切换正常
- 背景音乐与音效可播放（需用户点击触发）
- favicon 与 OG 分享图路径可访问
- 浏览器控制台无异常、无 404 资源

## 回滚

```bash
git revert <commit>
git push origin main
```

推送后 Pages 会自动重新构建，回滚同样约 1 分钟内生效。
