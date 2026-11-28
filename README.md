# hypergryph-apiview

该仓库希望通过可视化的方式调用鹰角网络接口使您得知更多想要的有关信息。

首要功能：查询部分游戏的上次登录时间（v0.2.0 新增实验性国服在线查询）。

模块化、无运行时依赖的 GitHub Pages 前端，用于在线读取本人授权的游戏响应或查看公开资料。基于 `docs/api-research.md`，并非官方项目。所有示例均为虚构。

## 运行与构建

需要 Node.js 22 或更新版本，无需安装依赖。

```sh
npm test
npm run build
npm run dev
```

本地预览： http://127.0.0.1:4173 。不建议直接打开 HTML（ES 模块需要 HTTP 服务）。

## GitHub Pages

将代码推送到仓库的 `main` 分支，在 Settings → Pages → Build and deployment → Source 选择 GitHub Actions。工作流先测试再构建 `dist/`，成功后发布。PR 仅测试和构建，不发布。无需自定义 PAT 或把任何 token 配置到 Actions。若组织有额外 Pages 政策，请按实际设置处理。

预期发布地址（须成功部署后才可访问）： https://alpinekit.github.io/hypergryph-apiview/ 。

## 当前功能

- 终末地：登录、存档、注册、干员与数据块覆盖。
- 明日方舟：在线相关时间、存档、等级、干员和玩法数据块覆盖。
- 社区资料、角色绑定（默认遮盖角色及社区 ID）。
- 寻访记录、签到历史、Wiki、地图点位、蓝图、启动器版本。
- JSON 文件/粘贴输入、虚构样例、可筛选明细、时区切换、响应式布局。
- 右上角授权：本人通行证 Token → 社区会话 → 绑定角色；国服明日方舟、终末地角色卡及角色绑定支持实验性在线查询。
- 字段探索：只展示已知游戏数据块，过滤常见敏感字段；最多 5000 项，可按路径筛选。
- 启动器匿名查询仍未实测；其他模块暂时仅支持离线输入。国际服会话与寻访角色级授权尚未实现。

## 架构

```
src/api/skland.js      国服会话、固定官方只读接口、签名
src/api/md5.js         社区签名协议兼容算法
src/modules/explore.js 游戏字段分类与过滤
src/core/data.js       输入检查、时间、字段解析
src/core/provider.js   匿名公开接口适配器
src/modules/roles.js   游戏角色与社区资料
src/modules/history.js 寻访记录分析
src/modules/catalog.js 资料、地图、签到历史、版本
src/modules/registry.js 模块注册、资料来源、演示数据
src/app.js             UI 与状态管理
src/style.css          响应式主题
scripts/              构建及本地预览
.github/workflows/     CI / Pages 发布
```

扩展模块时实现 `run(input, options)`，返回 `{metrics, sections, notes}`，在 registry 中注册，并添加脱敏、虚构或经许可的测试 fixture。未知字段保持未知。当前别名适配是启发式的，需实际脱敏样本核对。

## 隐私与已知限制

导入数据在浏览器内存中处理，不写入 localStorage、不上传、不使用第三方统计或外部 JS。切换模块或区域会清空输入。浏览器并非保险库，导入前请主动删去 token、cookie、联系方式和不需要的个人数据。昵称仍可能显示于屏幕。不要提交真实响应。静态页面无法持有安全的服务器密钥；凭证交换仅请求官方固定域名，原始 Token 不持久化，业务凭证和绑定角色只保存在浏览器内存；断开账号或刷新网页清除会话。不要在不信任的站点使用通行证 Token；请自行审阅发布源码。没有实现第三方账号查询、签到写入或 CORS 绕过。若官方拒绝跨域，Pages 在线查询会失败；本版本没有后端或代理。

国服终末地 `lastLoginTime` 未独立验证，国际服依据公开逆向资料；数据字段不等于官方保证。签到记录与地图点位不等于登录历史和个人收集进度。寻访不推断保底或消费。版本查询未实测。

本地测试使用合成数据，不请求目标 API。部署工作流需在真实 GitHub 仓库运行后才算验证。详见 `docs/api-research.md`。

## 在线适配证据与验收

参考 [国服认证与历史角色卡](https://github.com/ProbiusOfficial/Skland_API)、[国服社区签名开发笔记](https://github.com/xjwwjx/skland-auto-sign/blob/main/NOTES.md)、[国际服终末地字段与请求结构](https://github.com/AixLnyt/skport-api-docs)。国服终末地卡片使用国际服结构作实验性适配，非已验证路由；国服签名参数、凭证响应、CORS 及业务权限都需要用本人账户验证。页面不会把错误或演示值展示为真实查询。

部署后应先检查页面加载，再用本人凭证确认授权、绑定、角色卡、字段缺失与断开会话。测试使用虚构响应，不向官方发送任何凭证。
