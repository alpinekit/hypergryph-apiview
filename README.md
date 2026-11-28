# hypergryph-apiview v0.2.5

通过可视化方式查询鹰角网络本人授权的游戏数据。非官方项目。首要功能是查询游戏最后登录相关时间，并解释 API 返回但未充分展示的字段。

## 使用

1. 右上角「账号授权」→ [鹰角网络通行证](https://user.hypergryph.com/) 登录本人账号。
2. 在同一浏览器打开 [通行证凭证页面](https://web-api.hypergryph.com/account/info/hg)，复制 `data.content` 或完整成功 JSON。
3. 在审阅并信任本项目代码的前提下粘贴本人通行证 Token，点击「交换凭证并读取绑定角色」。此按钮无需另行勾选确认框，点击即同意发送凭证到官方接口。空值或错误格式立即提示。
4. 网页先向鹰角交换授权码，再换取森空岛 Cred 与签名 token，最后读取角色绑定。成功后自动查询当前游戏；其他页面可按需查询。

凭证仅在页面内存中使用，不发送给本项目服务器、不经过公共代理、不写入 GitHub Actions、不持久化。请勿把个人凭证或包含认证头的 Network 截图分享给他人。参考 [国服两步认证开发笔记](https://github.com/xjwwjx/skland-auto-sign/blob/main/NOTES.md)。

## 在线模块

- 终末地：国服角色卡实验性请求、登录/存档/创建时间、养成、字段探索。
- 明日方舟：国服角色卡请求、最近在线相关时间、注册/存档、干员、玩法字段探索。
- 角色绑定：展示本人本次授权返回的角色列表。
- 启动器版本：尝试匿名查询国服及国际服公开版本接口。

没有离线导入、粘贴数据或演示模式。寻访、社区、签到历史、Wiki、地图、蓝图等解析器或研究资料可供开发使用，但未接入真实在线请求的模块不出现在导航中。国服终末地与启动器尚未完成真实服务端联调；字段缺失不进行推断替代。

## 排查

- 页面初始化失败：检查 Actions、页面版本（v0.2.5）、Ctrl+F5 后的 JS 加载状态。
- 点击授权后会显示本地校验或 1/3 通行证、2/3 森空岛、3/3 角色绑定阶段；失败时显示具体阶段及 HTTP/业务状态（若可读取）。
- Network 只出现 OPTIONS 或请求被 CORS 拒绝：纯 GitHub Pages 无法控制目标服务器的跨域许可。不要关闭浏览器安全机制，不要使用公共凭证代理。真实服务端联调仍需本人在可信版本测试。

## 构建与测试

Node.js 22+，运行 `npm test`、`npm run build`、`npm run dev`。本地预览 http://127.0.0.1:4173/ 。GitHub Actions 固定使用 ubuntu-24.04，仅运行 Node 单元测试、构建并发布 Pages；不再安装 Python、Playwright 或 Chromium。浏览器回归由开发者在聊天沙盒中运行。测试不使用真实凭证，也不访问官方 API。浏览器测试本地运行：`python -m pip install playwright==1.51.0`、`python -m playwright install chromium`、`python tests/browser_smoke.py`。

部署：推送 main，Pages Source 选择 GitHub Actions。预期地址 https://alpinekit.github.io/hypergryph-apiview/ 。API 资料见 `docs/api-research.md`。

### 沙盒内无网络浏览器回归

`python tests/browser_embedded.py`：先构建，再将 dist 的 HTML、CSS、ES 模块嵌入真实 Chromium 页面，使用模拟 fetch 响应和独立 HMAC 实现验证授权按钮、错误及重试、角色切换、绑定页、公开版本页、退出和移动端交互。该方式不访问网络，不验证 HTTP 部署、CSP、原生浏览器 WebCrypto 或官方 API/CORS；不能替代 `browser_smoke.py` 的正常 HTTP 预览测试或真实服务端联调。


## v0.2.3 修复与发布

修复浏览器原生 `fetch` 被作为 SklandSession 的私有方法调用时产生的非法 receiver 问题。之前替换 `fetch` 的模拟测试和 Node 测试无法发现该缺陷。`python tests/browser_request.py` 使用真实 Chromium 原生 fetch，在浏览器网络层拦截全部请求并模拟响应，验证两种 Token 输入、首个 POST 的请求体、凭证交换、绑定与角色卡四个请求顺序，以及请求失败后的反馈。由于沙盒 DNS 与页面导航限制，真实官方服务端是否收到请求、真实 CORS、部署及账号授权仍未验证。

Windows 一键发布：解压后双击 `submit.cmd`。仅需 Git for Windows 和 Windows 自带 PowerShell；无需 Node.js、npm 或 Python；GitHub 登录使用 Git 自带认证，不需要把 PAT 写入脚本。若当前文件夹不是 Git 仓库，会在同级创建或复用 `hypergryph-apiview-repo`。如要使用原来的仓库，可在 PowerShell 中运行 ` .\submit.cmd -RepoPath "D:\ZhouZ\Downloads\hypergryph-apiview-v0.2.0\_repo" `。脚本检查仓库、分支、未提交状态和远端历史，仅提交清单中的项目文件，不在用户电脑执行测试或构建，不强推、不删除其他文件。测试和构建由开发者在聊天沙盒中执行；GitHub Actions 负责云端构建发布。PowerShell 脚本在 Linux 沙盒中无法实际执行，Windows 端尚未实测。

## v0.2.4
仅修正发布脚本和版本标识，不改变在线 API 逻辑。双击 submit.cmd 即可提交；不要求用户安装开发环境。

## v0.2.5

修复 Actions 日志中的 Ubuntu 26.04 / Playwright 1.51 不兼容问题。部署工作流不再安装浏览器，固定 Ubuntu 24.04；保留沙盒浏览器测试脚本以及无需 Node.js 的一键提交。API 业务逻辑不变。
