# v0.3.0 玩家数据映射、范围和验证

## 数据源

- https://endfield.hypergryph.com/operator ：国服官方干员中英文名称对照，36 个唯一英文名（管理员两个形态共享名称），职业/属性中文术语。不是完整游戏图鉴的分母依据。
- https://github.com/ProbiusOfficial/Skland_API ：明日方舟卡片字段、基建、玩法与个人资料表；其中 dump.json 是历史样本，使用结构而不复制玩家资料。
- https://github.com/AixLnyt/skport-api-docs ：终末地国际服卡片结构与枚举，国服使用相近结构属于待真实验证适配。
- https://github.com/Gordenghost/endlog ：国服寻访的独立授权、卡池类别、字段和游标规则参考。自行实现代码，未复制该项目源码。
- https://github.com/Gordenghost/arklog ：明日方舟寻访用户中心 cookie、分页与星级偏移信息；纯静态跨站限制未解决，不公开入口。
- https://prts.wiki/w/模块:GetNpcKey 与 https://github.com/KJH-x/Ak-Data/blob/main/data/complex-name-skill.md ：少量明日方舟干员 ID 中文对照核对。

## 处理规则

1. `base.createTime` / `status.registerTs` 是角色创建记录；`base.lastLoginTime` 与 `status.lastOnlineTs` 含义不同。存档时间不可替代登录。非有效时间、负值、未来历史时间不展示。入坑天数是日历时间差，不是实际游玩时间。
2. 终末地 `charData.name` 使用中文或官方英文别名表，明日方舟以 `charInfoMap[charId].name` 为主，`skinInfoMap[skinId].name` 对照时装。武器仅在名称可靠时显示。未识别名称不展示对应行；不把 ID 当名称。
3. 两款游戏的职业枚举分开。只接受明确枚举映射；星级使用 `rarity_N` / `TIER_N`，未验证数值偏移时不做推断。额外潜能以接口文档 0–5 口径显示。
4. 有效 0 保留；null、空字符串、布尔值、越界枚举不转数字。整列没有有效值时隐藏；没有可用指标和明细的标签自动隐藏。少数行字段缺失则留空，不渲染 null/undefined。
5. `base.weaponNum` 显示游戏返回数量；`chars[].weapon` 仅表示当前配装，不推断完整武器库存。探索只对同地区完整返回的同类收集计数求和，不猜总量。理智展示记录值和回满时间，不实时推算。
6. 终末地寻访单独使用通行证 type:1 授权，核对选中角色再读取。按卡池逐页查，700ms 间隔、50 页/池、最多 50 个武器池；如无法确认绑定、分页异常或结构不匹配，停止。以记录 ID 去重。历史保留窗口不明，统计只代表本次可识别记录，不作终身抽数或保底推断。

## 尚未开放

- 全图鉴未拥有、总量、收藏率：需要可核验且与版本匹配的完整可获取图鉴，外部 metadata 原始文件本次无法读取。
- 武器完整库存、细分挑战/成就、完整帝江号房间类型、完整时装名称：仍依赖具体接口返回及可靠映射。
- 明日方舟寻访：依赖用户中心 cookie，不能在 Pages 中假设可用。
- 寻访六星间隔、歪率与保底：需要验证星级基准、免费次数、非寻访事件、不同池的保底归属及完整记录窗口。
- 官方服务端联调、CORS、实际部署、Windows 脚本实机：当前未验证。模拟响应测试不能证明官方接口成功。
