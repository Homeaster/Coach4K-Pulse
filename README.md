# Coach4K Pulse 2.4

Coach4K Pulse 是一款 osu!mania 4K 训练插件，配合 [tosu](https://github.com/tosuapp/tosu/releases) 使用。

选好想练的键型和段位后，插件会从本地曲库推荐谱面，并根据每局表现调整难度。打歌时可以实时查看分轨 KPS 和偏移，结算时还能对比四指的准确率。

**[下载 Windows 版](https://github.com/Homeaster/Coach4K-Pulse/releases/download/v2.4.0/Coach4K-Pulse-2.4.zip)**　|　[安装步骤](#开始训练)　|　[打开本机训练面板](http://127.0.0.1:24050/Coach4K-Pulse/control.html)　|　[快捷键](#快捷键)　|　[编辑布局](#编辑布局)

![选歌推荐、分轨 KPS 和四指偏移对比](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/overview.png)

*曲库、成绩和回放使用模拟数据。点各节的「图解」展开操作步骤。*

| 面板 | 常用功能 |
| --- | --- |
| [今日训练](#今日训练) | 复制谱面 ID、换歌、手选排队、调整段位、自由练习 |
| [训练计划](#训练计划) | 设置阶段目标、键型权重、长条比例和自动升降档 |
| [曲库](#曲库) | 选择收录范围、计算段位、筛选谱面、管理黑名单、导出收藏夹 |
| [成绩](#成绩) | 查看四指偏移、对比训练日、补录回放、导出成绩 |
| [设置](#设置) | 切换叠加层、编辑布局、连接 OBS、修改快捷键、备份数据 |

[更新与迁移](#更新与迁移)　|　[常见问题](#常见问题)　|　[致谢与引用](#致谢与引用)　|　[免责声明](#免责声明)

## 开始训练

准备一台 Windows 电脑，安装 osu!stable 和 [tosu](https://github.com/tosuapp/tosu/releases)。插件支持原生 osu!mania 4K 谱面。

1. **安装插件**　完整解压 `Coach4K-Pulse-2.4.zip`。双击「安装或更新 Coach.exe」，选择 `tosu.exe` 所在的文件夹，点击「安装」。
2. **打开面板**　启动 osu!stable 和 tosu，在 [tosu 本机页面](http://127.0.0.1:24050/) 找到 Coach4K Pulse，点这一行的「Settings」，再点「训练面板」旁的「open link」。训练时保持这个标签页打开。
3. **读取曲库**　点「选择游戏文件夹」，选中含 `osu!.db` 的 osu! 目录，同时连接谱面和回放。若只提供文件选择，点「选择 osu!.db」，由 tosu 读取谱面。歌曲保存在其他位置时，可点「另选 Songs」指定目录。
4. **设置范围**　选择训练强度、RC 或 LN、长条比例和谱面状态。选「扫描全部 4K」或「自己勾选谱面」，点击「连接曲库」。手选模式还需在「曲库 → 收录范围」勾选谱面并保存。
5. **试用快捷键**　在引导里按一次组合键或点击示例按钮。在「设置 → 训练快捷键」的绿色提示框内点击 **PulseKeys.exe**，按浏览器提示打开程序，启用游戏内快捷键和四轨按键统计。
6. **添加叠加层**　在 tosu 游戏内布局的空白处右击，添加 **Coach4K Pulse**。建议尺寸为 **480 × 282**。
7. **开始第一局**　第一张匹配谱面完成评级后，点击「今日训练 → 开始训练」。回到 osu! 选歌页，按 `Ctrl + Alt + C` 复制推荐谱面 ID，再按 `Ctrl + V` 粘贴到搜索框。想换一首就按 `Ctrl + Alt + N`。

点右上角「使用引导」可重看步骤。游戏内快捷键和实时按键统计需要 tosu 使用默认端口 `24050`。

**手动安装**　把 `Coach4K-Pulse` 文件夹复制到 `tosu/static`。确认 `tosu/static/Coach4K-Pulse/index.html` 存在，再双击同目录的 `PulseKeys.exe` 启用面板启动链接。

![选择含 tosu.exe 的目录。按钮显示「安装」后再点它。图中的目录为示例。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/install.png)

<details>
<summary>图解　安装和打开面板</summary>

**1. 解压后可看到四个项目。手动安装时，核对右侧列出的目录层级。**

![解压后可看到四个项目。手动安装时，核对右侧列出的目录层级。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/files.png)

**2. 在插件列表找到 Coach4K Pulse，点同一行的 Settings。**

![在插件列表找到 Coach4K Pulse，点同一行的 Settings。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/tosu-entry.png)

**3. 点训练面板右侧的 open link。下方可调整叠加层开关、主题色和底色。**

![点训练面板右侧的 open link。下方可调整叠加层开关、主题色和底色。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/tosu-settings.png)

</details>

<details>
<summary>图解　首次连接曲库</summary>

**1. 能选择文件夹时，选择包含 osu!.db 的游戏目录。**

![能选择文件夹时，选择包含 osu!.db 的游戏目录。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/import.png)

**2. 只有文件选择按钮时，直接选择 osu!.db。**

![只有文件选择按钮时，直接选择 osu!.db。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/connect-file.png)

**3. 看到「已选 osu!.db」后，确认谱面来源并点「下一步」。**

![看到「已选 osu!.db」后，确认谱面来源并点「下一步」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/connect-db.png)

**4. 想让插件自动收录时，选「扫描全部 4K」，再点「连接曲库」。**

![想让插件自动收录时，选「扫描全部 4K」，再点「连接曲库」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/scope-start.png)

**5. 想自己定范围时，选「自己勾选谱面」。完成引导后再勾选并保存。**

![想自己定范围时，选「自己勾选谱面」。完成引导后再勾选并保存。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/scope-only.png)

</details>

<details>
<summary>图解　完成引导和开始第一局</summary>

**1. 试按 Ctrl + Alt + N，或点引导中的「换一首」。下方会预览操作结果。**

![试按 Ctrl + Alt + N，或点引导中的「换一首」。下方会预览操作结果。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/guide-keys.png)

**2. 确认组件名称和尺寸。手选模式点「去勾选曲目」，全库模式点「进入今日训练」。**

![确认组件名称和尺寸。手选模式点「去勾选曲目」，全库模式点「进入今日训练」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/guide-overlay.png)

**3. 顶栏可切换五个页面，右侧可重新打开引导。**

![顶栏可切换五个页面，右侧可重新打开引导。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/nav.png)

**4. 在「今日训练」点「开始训练」，返回游戏后复制推荐谱面 ID。**

![在「今日训练」点「开始训练」，返回游戏后复制推荐谱面 ID。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/start.png)

</details>

## 今日训练

「下一首」显示歌名、曲师、难度名、键型、RC / LN 段位、速度、时长、物件数、长条占比和谱面 ID。顶部显示今日键数、完整局数、当前阶段和全天剩余曲数。按键数或分钟训练时，面板根据可选谱面的长度估算剩余曲数。

| 想做什么 | 操作 |
| --- | --- |
| 换一首或找回上一首 | 点「换一首」跳过这首歌，点「撤销换歌」找回。点「重置跳过歌曲」让今天跳过的歌重新参与推荐 |
| 自己安排顺序 | 点「自己选曲」进入曲库。「下一首」插到队首，「入队」加到末尾。可在「手选队列」移除曲目 |
| 临时调整难度 | 点当前段位旁的 `−` 或 `+`，整个段位范围一起移动。没有匹配谱面时，可切换到面板建议的邻近段位 |
| 提前进入下一阶段 | 点「跳过当前阶段」。点「撤回跳过」可回到跳过的阶段 |
| 回看刚打完的一局 | 查看「上一局」，点「全部成绩」进入逐局记录 |

![左侧看推荐谱面和队列，右侧看阶段进度和上一局成绩。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/today.png)

<details>
<summary>图解　复制 ID、换歌、升降档和跳过阶段</summary>

**1. 点「复制谱面 ID」后粘贴到游戏搜索框。「换一首」旁会出现「撤销换歌」。**

![点「复制谱面 ID」后粘贴到游戏搜索框。「换一首」旁会出现「撤销换歌」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/change.png)

**2. 点加号升一小段，减号降一小段。查看 RC 和 LN 范围的变化。**

![点加号升一小段，减号降一小段。查看 RC 和 LN 范围的变化。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/shift.png)

**3. 跳过当前阶段后，点「撤回跳过」可以继续原阶段。**

![跳过当前阶段后，点「撤回跳过」可以继续原阶段。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/undo-stage.png)

</details>

### 练习模式与进度

| 操作 | 成绩和进度 |
| --- | --- |
| 按计划训练 | 记录成绩、推进阶段，按计划推荐下一首 |
| 自由练习 | 自己选曲，保留成绩，暂停推荐和调档。默认计入阶段目标，可在「训练计划」关闭「自由练习计入目标」 |
| 暂停记录 | 冻结训练进度和成绩记录。回到面板点「恢复记录」继续 |
| 结束训练 | 保留当天进度，重新开始可接着练。面板按本地日期分开记录每天的训练 |

主动中途退出会回到选歌页。按局数训练时，通关才算一局。开启「记录失败局」后，失败局达到 30 次判定就会保留已练键数和时长。少于 30 个物件的短谱需达到整谱物件数。观看回放、观战和 Auto 演示均跳过记录。

<details>
<summary>图解　自由练习、暂停记录和结束训练</summary>

**1. 训练中可选择「自由练习」「结束训练」或「暂停记录」。**

![训练中可选择「自由练习」「结束训练」或「暂停记录」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/session.png)

**2. 自由练习时推荐卡显示「自由选曲」。点「返回计划」恢复推荐。**

![自由练习时推荐卡显示「自由选曲」。点「返回计划」恢复推荐。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/free.png)

**3. 暂停后点「恢复记录」继续。结束训练会保留当天进度。**

![暂停后点「恢复记录」继续。结束训练会保留当天进度。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/paused.png)

</details>

## 训练计划

### 预设与阶段

首次使用默认选「极限」。四套预设都是 **3 局热手，57 局主练**。热手优先选原速，单曲 35 至 180 秒。主练从范围内较低的段位逐步往上选。

| 预设 | 热手 RC | 热手 LN | 主练 RC | 主练 LN | 主练单曲时长 |
| --- | --- | --- | --- | --- | --- |
| 入门 | Intro | 5 至 5++ | Intro 至 3 | 5 至 6++ | 35 至 240 秒 |
| 均衡 | 4 至 5 | 5 至 5++ | 4 至 7 | 6 至 7 | 35 至 270 秒 |
| 进阶 | 8 至 9 | 6 至 7 | 8 至 β | 7 至 8 | 35 至 360 秒 |
| 极限 | α 至 β | 7 至 8 | γ 至 δ | 9 至 10 | 35 至 420 秒 |

在「训练强度」点「添加阶段」，或复制现有阶段。每个阶段都能改名、调序、停用和删除。调序保留已有进度。改错可以点「撤回上一步」，最后点页面底部的「保存计划」，或按 `Ctrl + S`。

- **目标**　按局数、键数或分钟设置。不同阶段可以用不同单位，例如按局数热手，再按键数主练。
- **难度走向**　可选原速优先、逐步升档、保持平稳或逐步降档。推荐会在目标段位附近随机选曲。
- **范围**　分别设置 RC 和 LN 的上下限，支持「不限」。单曲时长按变速后的实际时长筛选。
- **参考键数**　按局数训练时，插件根据剩余键数和局数挑选合适的曲长。「极限」主练默认参考 20 万键，完成 57 局就结束。填 0 可关闭曲长匹配。

![在训练强度里选择预设，点击右上角的添加阶段调整计划。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/plan.png)

<details>
<summary>图解　选预设、添加阶段和保存计划</summary>

**1. 添加阶段后，填写名称、目标、单位、段位范围和单曲时长。右侧可调序、复制和删除。**

![添加阶段后，填写名称、目标、单位、段位范围和单曲时长。右侧可调序、复制和删除。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/stage.png)

**2. 顶部显示「未保存」时，点「保存设置」或按 Ctrl + S。**

![顶部显示「未保存」时，点「保存设置」或按 Ctrl + S。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/plan-save.png)

</details>

### 键型分配

可以只练 RC（以单点为主）、只练 LN（长条），也可以混练。混练按**曲数**分配，默认 LN 占 20%，即 60 首里安排 48 首 RC、12 首 LN。

RC 组内按**已打键数**平衡 Jack（叠）、Stream（切换）、Speed（高速）、Tech（技术）和 Stamina（耐力）。五种键型默认权重各为 20，额外增减段位均为 0。权重越高，分到的练习量越多。设为 0 可停用该键型。每种键型还可以单独调整难度倾向。

<details>
<summary>图解　混练和单独练习</summary>

**1. 把 LN 抽取比例调到 35%，60 局中安排 21 局 LN 和 39 局 RC。**

![把 LN 抽取比例调到 35%，60 局中安排 21 局 LN 和 39 局 RC。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/mix.png)

**2. 选择「只练 LN」后，60 局全部分给长条谱。点右侧「LN 细分」设置组别。**

![选择「只练 LN」后，60 局全部分给长条谱。点右侧「LN 细分」设置组别。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/only-ln.png)

</details>

### LN 细分

「LN 抽取比例」决定练多少首长条谱。「LN 细分」决定这些谱里的长条有多少。比如想专练纯长条，选择「只练 LN」，把 FLN 的抽取比例设为 100%，其余组设为 0。

| 默认分组 | 谱面长条占比 | 占 LN 曲数 |
| --- | --- | --- |
| 偏米 HB | 20% 至 40% | 20% |
| Hybrid | 40% 至 60% | 20% |
| 偏面 HB | 60% 至 80% | 20% |
| LN Heavy | 80% 至 98% | 20% |
| FLN | 98% 至 100% | 20% |

相邻区间的分界值归到长条占比更高的一组，例如 98% 归 FLN。

- 可添加、拆分、改名或删除分组，设置占比下限、上限、抽取比例和难度。每组都能看到当前可选曲数。
- 难度可以跟随阶段、在阶段基础上增减小段，或指定固定段位。固定段位优先于阶段范围。
- 各组区间要错开，抽取比例合计为 100%。可点「按比例调至 100%」，也可撤销或恢复默认。某组缺歌时优先从其他启用组补足。
- 先点「应用到计划」，再点「保存计划」。

<details>
<summary>图解　添加和拆分 LN 分组</summary>

**1. 先查看默认五组的占比范围、抽取比例和可选曲数。**

![先查看默认五组的占比范围、抽取比例和可选曲数。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/ln.png)

**2. 点「添加分组」后改名、设区间和难度。图中把 30% 至 40% 单独拆出并指定 LN 9。点「应用到计划」后保存。**

![点「添加分组」后改名、设区间和难度。图中把 30% 至 40% 单独拆出并指定 LN 9。点「应用到计划」后保存。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/ln-split.png)

</details>

### 自动升降档

「难度走向」控制一个阶段里先练什么、后练什么。「自动升降档」根据上一局成绩移动段位范围。两项可以分开设置。

| 默认条件，按顺序判断 | 调整 |
| --- | --- |
| 未通关、ACC 低于 92%，或 Miss 率超过 2.5% | 降一小段 |
| 通关、ACC 达到 97%，且 Miss 率不超过 2.5% | 升一小段 |
| 其他情况 | 保持当前范围 |

在「动态难度」里可改 ACC 和 Miss 阈值，设置每次移动 1 至 10 个小段，或关闭自动调档。混练时自动调整本局对应的 RC 或 LN 范围，手动升降档会一起调整两组。例如 RC 从 γ 至 δ 升一小段后变为 γ+ 至 δ+。

开启「参考历史成绩」后，选歌会参考各键型的近期表现和同谱练习次数。默认当天同曲只练一次，跨天冷却 7 天。冷却期内优先选别的歌，曲目不足时仍可能推荐。可修改冷却天数或开启「允许当天重复」。

<details>
<summary>图解　调整 RC 权重和自动升降档</summary>

**1. 左侧设置各键型的权重和增减小段，右侧设置 ACC、Miss 阈值、升降步长和冷却天数。**

![左侧设置各键型的权重和增减小段，右侧设置 ACC、Miss 阈值、升降步长和冷却天数。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/distribution.png)

</details>

## 曲库

### 收录范围

在「曲库 → 收录范围」选择「扫描全库」「只收录勾选」或「排除已勾选」。可以按关键词和状态筛选，跨页勾选或取消全部匹配结果。最后点「保存并应用范围」。

| 条件 | 可选范围 |
| --- | --- |
| 谱面状态 | Ranked、Loved、Approved、Qualified 和其他状态。默认排除 Ranked |
| 速度 | 默认启用 NM 原速和 DT 1.5 倍速，另可开启 HT 0.75 倍速。每种速度单独评级 |
| 长条占比 | 设置全库上下限和 RC 长条占比上限。默认以 20% 为界，优先匹配 LN 细分 |
| 星数 | 可设最低和最高星数。默认 0 至 20 星，包含缺少星数的谱面 |

<details>
<summary>图解　设置曲库范围并保存</summary>

**1. 切换到「收录范围」。**

![切换到「收录范围」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/library-menu.png)

**2. 先勾选状态和速度，再填长条占比及星数上下限。**

![先勾选状态和速度，再填长条占比及星数上下限。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/scope.png)

**3. 选「只收录勾选」并勾选想练的谱面。需要排除指定谱面时改选「排除已勾选」。**

![选「只收录勾选」并勾选想练的谱面。需要排除指定谱面时改选「排除已勾选」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/include.png)

**4. 点页面底部的「保存并应用范围」。**

![点页面底部的「保存并应用范围」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/apply-range.png)

</details>

### 评级与更新

插件用 Mixed 算法计算整张谱面的段位，结合音符排列和持续密度判断键型。RC 和 LN 分开显示，LN 从 5 段起显示。星数可用于筛选，训练难度按段位设置。

- **第一次扫描**　进度条显示读取和评级进度，按最近 5 秒的处理速度估算剩余时间。可以暂停、继续。打歌时自动暂停评级，回到选歌后继续。
- **新增谱面**　先在 osu! 里刷新曲库，再到「设置 → 更新曲库」重新选择 `osu!.db`，点「重新连接」。已有评级自动复用。
- **补算与重算**　「补算缺失」处理尚未完成的评级，「重新评级」重试失败项。旧版评级可以继续使用，想换成整图评级时点「设置 → 更新曲库 → 重新计算」。
- **扫描负载**　「评级并行数」默认按电脑可用线程数选择，最多 32 线程。「降低扫描负载」将自动档减半。也可手动选择 1、2、4、8、16、32 等本机可用的档位。

<details>
<summary>图解　查看评级进度、暂停和更新曲库</summary>

**1. 评级时查看完成比例和剩余时间。**

![评级时查看完成比例和剩余时间。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/scanning.png)

**2. 暂停后点「继续评级」接着计算。**

![暂停后点「继续评级」接着计算。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/scanpause.png)

**3. 在「设置 → 更新曲库」中调整并行数、更换数据库或重新计算。**

![在「设置 → 更新曲库」中调整并行数、更换数据库或重新计算。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/library-update.png)

</details>

### 搜索与排队

在「选下一首」输入歌名、曲师、谱师、难度名、文件夹名、ID 或 osu! 谱面链接。多个关键词用空格分开。输入 `#123456` 可精确查找谱面 ID。

- 按键型、速度、状态、RC 与 LN 段位筛选。勾选「适合当前阶段」或「今天没打过」缩小范围，点「清除筛选」重置。
- 按 RC 段位、长条占比、歌名、时长、物件数或密度升降序排列。
- 手选队列优先于自动推荐。曲目需符合当前阶段和重复设置。加入同曲的另一难度或速度时，队列保留新选择。

![在「选下一首」设定筛选和排序，点「下一首」插队或点「入队」加到队尾。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/library.png)

<details>
<summary>图解　筛选、按 ID 定位和手选排队</summary>

**1. 输入井号和谱面 ID 精确查找。已入队的歌曲可直接移出。**

![输入井号和谱面 ID 精确查找。已入队的歌曲可直接移出。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/search.png)

**2. 回到「今日训练」查看手选顺序。点「添加曲目」继续选歌。**

![回到「今日训练」查看手选顺序。点「添加曲目」继续选歌。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/queue.png)

</details>

### 去重与黑名单

插件结合曲名、谱包里的难度名、音频文件和音符排列识别同曲，减少不同谱包重复推荐同一首歌。

临时跳过用「换一首」。想长期排除，在推荐卡或曲库里点「拉黑」。已识别为同曲的难度和速度都会移出推荐、手选队列和导出歌单，原谱与成绩保留。到「曲库 → 黑名单」搜索并恢复，或在游戏里再次按拉黑快捷键。

<details>
<summary>图解　拉黑同曲和恢复</summary>

**1. 在选歌时或结算后 5 秒内按 Ctrl + Alt + L，游戏里会提示处理结果。**

![在选歌时或结算后 5 秒内按 Ctrl + Alt + L，游戏里会提示处理结果。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/hud-brief.png)

**2. 在「曲库 → 黑名单」搜索歌曲，点右侧「移出黑名单」。**

![在「曲库 → 黑名单」搜索歌曲，点右侧「移出黑名单」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/block.png)

</details>

### 导出歌单和收藏夹

- **导出歌单**　在「曲库 → 选下一首」点「导出歌单」下载 CSV，包含歌名、难度、ID、速度、键型、RC / LN 段位、物件数和时长。
- **导出今日收藏夹**　点「曲库 → 选下一首 → 导出今日收藏夹」，选择 osu! 目录里的 `collection.db`。插件生成一份副本，保留原收藏夹并追加 `Coach4K 年-月-日`。同名时自动编号。**退出 osu! 并备份原文件后**，再用下载的副本替换原文件。

两种导出都优先放入下一首和手选队列，再从所有已启用阶段补充符合条件的曲目，每首歌保留一个版本。在「训练计划 → 动态难度」设置「收藏夹上限」，填 0 取消数量限制。收藏夹只保存谱面，DT 和 HT 需在游戏里手动开启。

<details>
<summary>图解　导出歌单和今日收藏夹</summary>

**1. 点「导出歌单」得到 CSV，速度、RC 段位和 LN 段位分别列出。**

![点「导出歌单」得到 CSV，速度、RC 段位和 LN 段位分别列出。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/csv-list.png)

**2. 点「选择文件」并打开原 collection.db。下载副本后先退出游戏，备份原文件再替换。**

![点「选择文件」并打开原 collection.db。下载副本后先退出游戏，备份原文件再替换。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/collection.png)

</details>

## 成绩

| 入口 | 可以查看的内容 |
| --- | --- |
| 当日概览 | 完整局数、按键数、加权 ACC、平均偏移，以及各键型的局数、键数、ACC、彩率和偏移 |
| 训练趋势 | 最多 10 个训练日的 ACC、彩率、偏移、键数、Etterna 和段位分。点击日期切换当天记录，查看与上一个有数据的训练日相比的变化 |
| 逐局成绩 | 时间、歌曲、键型、段位、速度、ACC、Etterna、段位分、平均偏移、标准差和四指偏移 |
| 详情 | 同谱同 Mod 上次的 ACC 与本次变化、六种判定数量、分轨表现、时长、键数、Miss 率和峰值 KPS |
| 导出成绩 | 下载所选日期的逐局 CSV，包含各轨偏移、统计样本数和数据来源 |

![在「当日概览」选日期，或点图表下的日期切换训练日。右上角可导出所选日的成绩。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/report.png)

<details>
<summary>图解　按日期查看趋势、逐局详情和导出成绩</summary>

**1. 切到「偏移」，查看最近 10 个训练日的变化。**

![切到「偏移」，查看最近 10 个训练日的变化。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/trend-bias.png)

**2. 逐局表可以横向对比四指偏移。点右侧「详情」查看完整结果。**

![逐局表可以横向对比四指偏移。点右侧「详情」查看完整结果。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/plays.png)

**3. 单局详情显示同谱成绩变化、四指数据、判定分布和峰值 KPS。**

![单局详情显示同谱成绩变化、四指数据、判定分布和峰值 KPS。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/detail.png)

**4. 点「导出成绩」下载所选日期的 CSV。图中选取了部分列，原文件还包含四轨偏移和样本数。**

![点「导出成绩」下载所选日期的 CSV。图中选取了部分列，原文件还包含四轨偏移和样本数。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/csv-score.png)

</details>

### 怎么看这些数字

- **ACC 与彩率**　每日 ACC 按完整局的判定数加权。彩率是彩 300 占全部判定的比例。已记录的失败局会计入练习键数。
- **偏移**　单位为毫秒。蓝色负值代表偏早，红色正值代表偏晚。均值反映早晚倾向，标准差越小表示时机越稳定。四轨从左到右对应左外、左内、右内、右外。
- **谱面段位与成绩分**　选歌时的 RC / LN 段位描述谱面难度。结算时的段位分还会考虑本局判定，每 0.20 分对应一小段，例如 RC 14.21 对应 δ-。Etterna 分数由谱面、速度和本局判定计算。分数计算完成后自动补入成绩。

### 找回漏记与补齐偏移

1. 在「设置 → 回放与四指偏移」选择 osu! 的 `Data/r` 目录，或批量导入 `.osr` 文件。连接目录后，插件会自动匹配新成绩。
2. 在「成绩」选择对应日期。缺少整局时点「找回漏记」，勾选完整回放并补录。补录按自由练习记录，保留原有成绩。
3. 已有成绩但缺少四指数据时点「补齐偏移」。插件按玩家、谱面版本、时间、Mod、分数和判定数量匹配回放。

实时分轨偏移和 ACC 由按键与判定估算。回放会用能明确配对的单点校准偏移，并结合长条的按下和松开计算分轨 ACC。缺少可用数据时显示 `—`。

<details>
<summary>图解　导入回放、找回漏记和补齐偏移</summary>

**1. 在「设置」中选择 Data/r，或点「导入 .osr」批量选择回放。**

![在「设置」中选择 Data/r，或点「导入 .osr」批量选择回放。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/replay.png)

**2. 回到「成绩」选日期，点「找回漏记」。核对曲目和成绩后点「补录勾选」。**

![回到「成绩」选日期，点「找回漏记」。核对曲目和成绩后点「补录勾选」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/recover.png)

**3. 已补录的成绩标为自由练习。已有成绩缺四指数据时，直接点当日概览的「补齐偏移」。**

![已补录的成绩标为自由练习。已有成绩缺四指数据时，直接点当日概览的「补齐偏移」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/recovered.png)

</details>

## 设置

在「设置 → 打歌与结算」分别开关打歌面板、实时 KPS、实时平均偏移和曲后总结。「撤销编辑」会放弃未保存的改动。点击「保存设置」或按 `Ctrl + S` 保存。

### 叠加层样式

在「叠加层预览」切换选歌、打歌和结算，用模拟数据预览。编辑器提供 **12 套独立布局**。

| 场景 | 布局 | 显示内容 |
| --- | --- | --- |
| 选歌 | 选歌推荐 | 当前阶段、推荐曲目、键型、段位、速度和剩余目标 |
| 打歌 | 总 KPS | 近 1 秒四轨按下次数之和与近期平均偏移 |
| 打歌 | 分轨 KPS | 实际键位、按下高亮、各轨 KPS 和偏移 |
| 打歌 | 分轨 ACC | 各轨准确率和偏移，可选本局、近 10 秒或近 10 键 |
| 结算 | 综合成绩 | 准确率、平均偏移、标准差、早晚指示和四指数据 |
| 结算 | 四指对比 | 以 0 ms 为中心，对比每根手指偏早或偏晚的程度 |
| 结算 | 判定分布 | 彩 300、300、200、100、50 和 Miss 的数量与比例 |
| 结算 | 分轨平均 KPS | 每轨按键次数和整局平均速度 |
| 结算 | 分轨平均 ACC | 每轨判定数和准确率 |
| 结算 | 综合详情 | 同屏查看歌曲、分数、上次 ACC、彩率、Miss 率、平均与峰值 KPS、四指数据和判定分布 |
| 提示 | 快捷键提示 | 当前快捷键与训练状态 |
| 提示 | 操作提示 | 拉黑或恢复歌曲等操作的反馈 |

<details>
<summary>图解　开关打歌面板，切换三种打歌样式和六种结算样式</summary>

**1. 左侧调偏移取样次数、分轨 ACC 统计范围和开关。右侧切换当前场景和样式。**

![左侧调偏移取样次数、分轨 ACC 统计范围和开关。右侧切换当前场景和样式。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/overlay-controls.png)

**2. 打歌时可显示总 KPS、分轨 KPS 或分轨 ACC。**

![打歌时可显示总 KPS、分轨 KPS 或分轨 ACC。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/play.png)

**3. 结算时可选综合成绩、四指对比、判定分布、分轨平均 KPS、分轨平均 ACC 或综合详情。**

![结算时可选综合成绩、四指对比、判定分布、分轨平均 KPS、分轨平均 ACC 或综合详情。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/results.png)

</details>

### 实时按键与颜色

PulseKeys 读取 osu!stable 当前的 4K 键位。游戏在前台时，空白段的按键也计入 KPS，长按只计按下的一次。总 KPS 直接加总四轨。偏移默认取最近 4 次的平均值，可设为 1 至 64 次。

<details>
<summary>图解　KPS 颜色、ACC 渐变和满分边框</summary>

| 单轨 KPS | 1–6 | 7–8 | 9–10 | 11–12 | 13–14 | 15–16 | 17–18 | 19 | ≥20 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 颜色 | 白 | 绿 | 青 | 蓝 | 红 | 金 | 逐渐变彩 | 彩色 | 彩色发光 |

总 KPS 的颜色阈值为单轨的 3 倍。例如单轨 20 和总计 60 都会彩色发光。

ACC 会随数值连续渐变。100% 为青色，99% 为青绿，96% 为绿色，94% 为黄绿，90% 为黄色，80% 为橙色，70% 为红色，60% 及以下为黑色。100% 且全彩 300 显示彩色框，100% 且含普通 300 显示金色框。

![单轨和总 KPS 的颜色变化、ACC 满分边框和连续渐变](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/ink.png)

</details>

### 编辑布局

进入「设置 → 叠加层预览」，点击要改的元素，也可以点「编辑布局」再选页面和元素。

![切到冰川蓝和半透明底色。选中 PULSE 后，在「显示文字」里输入 4KEY。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/palette.png)

**全局外观**　顶部可切换离子绿、冰川蓝、霓虹粉，底色可选深色、半透明、透明。「保存并使用」将外观同步到 tosu，所有页面一起生效。在 tosu 里改主题后，面板预览和编辑器会跟随更新。

**单页排版**　12 套布局分别保存。可以调整、隐藏和恢复页面里的现有元素。单独指定颜色的元素保留自选色，点「自动」后跟随主题。

<details>
<summary>图解　打开编辑器并切换主题</summary>

**1. 在「叠加层预览」中选「结算 → 四指对比」，再点右上角「编辑布局」。**

![在「叠加层预览」中选「结算 → 四指对比」，再点右上角「编辑布局」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/preview.png)

**2. 切换到选歌页，试用霓虹粉和透明底色。上方的外观设置应用于所有场景。**

![切换到选歌页，试用霓虹粉和透明底色。上方的外观设置应用于所有场景。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/pink.png)

</details>

| 操作 | 用法 |
| --- | --- |
| 移动 | 拖动或输入 X、Y 坐标。方向键每次移动 1 像素，`Shift + 方向键` 移动 10 像素，按住 `Shift` 拖动时以 5 像素为步长 |
| 改字与外观 | 双击固定文字或按 `F2` 改字。可调大小、不透明度、颜色和图层，支持置顶和置底 |
| 卡片与动画 | 选「卡片底色」分别调整宽高或等比缩放。选中顶部滑动条可单独开关滑动动画 |
| 隐藏与恢复 | 按 `Delete` 或 `Backspace` 切换。隐藏项在编辑器里以 30% 不透明度显示为灰色，实际叠加层中隐藏 |
| 撤销与重做 | `Ctrl + Z` 撤销，`Ctrl + Y` 或 `Ctrl + Shift + Z` 重做。可重置单个元素或恢复本页默认 |
| 预览与保存 | 点「实际效果」检查排版，再点「保存并使用」或按 `Ctrl + S`，同时启用当前打歌或结算样式。按 `Esc` 取消本次编辑 |

<details>
<summary>图解　调整尺寸、位置和动画</summary>

**1. 选中「卡片底色」，右侧分别设置宽和高。拖动画布上的元素，或输入 X、Y 坐标定位。**

![选中「卡片底色」，右侧分别设置宽和高。拖动画布上的元素，或输入 X、Y 坐标定位。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/editor.png)

**2. 选中「顶部滑动条」，右侧可开关滑动动画。**

![选中「顶部滑动条」，右侧可开关滑动动画。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/motion.png)

</details>

<details>
<summary>图解　隐藏、预览、恢复和保存</summary>

**1. 分别选中 Etterna 标签和分数，按 Delete 隐藏。灰色元素仍然可以选中。**

![分别选中 Etterna 标签和分数，按 Delete 隐藏。灰色元素仍然可以选中。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/hide.png)

**2. 点「实际效果」，检查隐藏后的画面。**

![点「实际效果」，检查隐藏后的画面。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/actual.png)

**3. 退出实际效果，选中隐藏项再按 Delete 恢复。点「保存并使用」后，主面板会显示保存的布局。**

![退出实际效果，选中隐藏项再按 Delete 恢复。点「保存并使用」后，主面板会显示保存的布局。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/saved.png)

</details>

### tosu 和 OBS

- 在 **tosu → Coach4K Pulse → Settings** 里调整主题和底色，单独开关选歌推荐、打歌面板、分轨结算、曲后总结和动画。点「Update settings」应用。
- 在 **训练面板 → 设置 → tosu 叠加层** 点「复制网页源地址」。进入 OBS，点「来源 → ＋ → 浏览器」，将地址粘贴到 URL 栏。建议宽 480、高 282，使用时保持训练面板打开。
- 「玩家名」默认取自 osu!。多人共用电脑时，可切换玩家名查看对应的训练记录和黑名单。

<details>
<summary>图解　把叠加层接入 OBS</summary>

**1. 点「复制网页源地址」，在 OBS 浏览器来源中粘贴。**

![点「复制网页源地址」，在 OBS 浏览器来源中粘贴。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/obs.png)

**2. 出现这个提示后即可粘贴，地址结尾为 ?overlay=1。**

![出现这个提示后即可粘贴，地址结尾为 ?overlay=1。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/obs-link.png)

</details>

## 快捷键

**游戏内使用**　在「设置 → 训练快捷键」点击 **PulseKeys.exe**。开始训练后保持面板打开，把 osu! 切到前台。只用网页操作时，先点击面板空白处。

![进入「设置」，点绿色提示框内的 PulseKeys.exe，允许打开本地程序。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/keys.png)

以下按键都与 `Ctrl + Alt` 一起按。换歌、调档和指定键型在选歌页操作。

| 默认按键 | 功能 |
| --- | --- |
| `C` | 复制推荐谱面 ID。本地谱缺少 ID 时复制歌名 |
| `T` | 复制推荐歌名 |
| `N` / `B` | 换一首 / 撤销换歌 |
| `+` / `-` | 按设定的步长升档 / 降档。支持主键盘的 `=`、`-` 和小键盘加减号 |
| `1` 至 `6` | 指定下一首的键型。依次为 Jack、Stream、Speed、Tech、Stamina、LN |
| `R` | 在 RC 和 LN 混练、只练 RC、只练 LN 之间循环 |
| `F` | 进入自由练习，再按返回计划训练 |
| `L` | 拉黑游戏里选中的歌，再按恢复。结算后 5 秒内可对刚打完的歌操作 |
| `H` | 显示快捷键提示，12 秒后自动收起。再按可提前收起 |
| `X` | 结束训练并保存进度 |

「设置 → 训练快捷键」提供总开关、速查和恢复默认键位。九个字母键可换成单个字母或数字。选到已占用的键时，两项自动互换。数字 1 至 6 被占用后，可用对应的小键盘数字选键型。

右击 Windows 托盘中的 PulseKeys 图标，可以打开训练面板、暂停或恢复快捷键与计数，也可以退出 PulseKeys。暂停计数时，训练进度仍由面板记录。

<details>
<summary>图解　修改按键、查看速查表和管理托盘</summary>

**1. 点要修改的输入框，再按字母或数字。图中演示将复制谱面 ID 改为 K，默认键为 C。**

![点要修改的输入框，再按字母或数字。图中演示将复制谱面 ID 改为 K，默认键为 C。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/hotkey.png)

**2. 点「速查」查看当前绑定。点「恢复默认键位」后保存即可还原。**

![点「速查」查看当前绑定。点「恢复默认键位」后保存即可还原。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/key-help.png)

**3. 在游戏里按 Ctrl + Alt + H 查看当前快捷键。**

![在游戏里按 Ctrl + Alt + H 查看当前快捷键。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/hud-keys.png)

**4. 右击托盘图标可打开面板、暂停计数或退出。这里按随包菜单生成示意图。**

![右击托盘图标可打开面板、暂停计数或退出。这里按随包菜单生成示意图。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/tray.png)

</details>

## 更新与迁移

### 在原电脑更新

1. 保存当前设置，在「设置 → 数据迁移」点「导出备份」，保管好 `.pulse` 文件。
2. 退出托盘里的 PulseKeys。完整解压新版安装包，运行 `安装或更新 Coach.exe`，选择原来的 tosu 目录。
3. 点「更新并清理旧版」。安装器将识别出的旧版 Pulse 2.x 目录移到 `tosu/Coach4K备份`。安装后可点「打开插件目录」查看文件。
4. 刷新训练面板和叠加层，重新启动 PulseKeys。继续使用原来的浏览器、用户配置和面板网址，已有设置、成绩和评级会自动沿用。

![退出托盘里的 PulseKeys，选原 tosu 目录。确认检测到旧版后点「更新并清理旧版」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/update.png)

<details>
<summary>图解　导出更新前的训练备份</summary>

**1. 在「设置 → 数据迁移」点「导出备份」，保存 .pulse 文件。**

![在「设置 → 数据迁移」点「导出备份」，保存 .pulse 文件。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/backup.png)

**2. 导出完成会显示本次备份包含的评级份数和记录天数。**

![导出完成会显示本次备份包含的评级份数和记录天数。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/exported.png)

</details>

### 换电脑或浏览器

在新浏览器的首次引导里点「从 .pulse 备份恢复」，选择备份文件。恢复需要空白配置。若当前浏览器已有训练数据，可以新建一个浏览器用户配置来恢复。

备份保留玩家名、训练计划、布局、曲库索引、评级、收录范围、黑名单、队列和训练记录。谱面和回放文件需另行复制，恢复后重新授权本机目录。分享插件时请发送原始安装包，自己保留备份。

<details>
<summary>图解　在空白配置中恢复备份</summary>

**1. 首次引导点「从 .pulse 备份恢复」，选择文件。核对谱面、评级和训练天数，再点「恢复并打开」。**

![首次引导点「从 .pulse 备份恢复」，选择文件。核对谱面、评级和训练天数，再点「恢复并打开」。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/restore.png)

</details>

## 常见问题

| 遇到的情况 | 处理方法 |
| --- | --- |
| 无法选择整个游戏文件夹 | 选取 `osu!.db`，保持 osu!stable 和 tosu 运行，由 tosu 读取谱面。回放可以批量导入 `.osr` |
| 评级中断或缺少谱面 | 先确认 tosu 已连接游戏，检查 `Songs` 路径。重新连接曲库后点「补算缺失」或「重新评级」 |
| 当前阶段没有匹配曲目 | 在「曲库」勾选「适合当前阶段」，检查速度、时长、段位、长条占比和收录范围。也可采用「今日训练」给出的邻近段位 |
| 提示「训练面板已打开」 | 回到原标签页，或关闭原标签页让当前页自动接续训练。OBS 和游戏内叠加层可以同时使用 |
| 游戏内快捷键无响应 | 检查训练已开始、快捷键已启用、托盘计数已恢复。手动安装时先运行插件目录里的 `PulseKeys.exe` |
| 打歌中途 KPS 消失 | 在面板重新启动 PulseKeys，连接后继续统计实际按键。断开期间的按键无法补计 |
| 面板提示「tosu 已断开」 | 重开 tosu，在训练面板点「重新连接」。PulseKeys 会随 tosu 退出，需重新启动。tosu 使用本机端口 `24050`，PulseKeys 通过 `24058` 发送按键统计 |

<details>
<summary>图解　重新连接、处理评级中断和重复标签页</summary>

**1. 启动 tosu 后点「重新连接」，接着启动 PulseKeys。**

![启动 tosu 后点「重新连接」，接着启动 PulseKeys。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/disconnected.png)

**2. 检查谱面路径，按需选择 Songs，点「重新评级」重试。**

![检查谱面路径，按需选择 Songs，点「重新评级」重试。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/grade-retry.png)

**3. 已经有训练面板运行时，回到原标签页，或关闭原标签页让新页面接续。**

![已经有训练面板运行时，回到原标签页，或关闭原标签页让新页面接续。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/standby.png)

</details>

<details>
<summary>图解　当前段位没有合适的曲目</summary>

**1. 当前范围暂无歌曲时，可直接采用建议的邻近段位，也可点「调整计划」修改条件。**

![当前范围暂无歌曲时，可直接采用建议的邻近段位，也可点「调整计划」修改条件。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/empty.png)

**2. 接受建议后，在「阶段进度」核对新的段位范围和剩余目标。**

![接受建议后，在「阶段进度」核对新的段位范围和剩余目标。](https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/main/docs/near.png)

</details>

## 致谢与引用

### 随包代码与模型

| 出处 | 用途 |
| --- | --- |
| [ManiaMapAnalyser](https://github.com/LeoBlackMT/osumania_map_analyser) / Leo_Black | 解析谱面，提供 RC 和 LN 段位区间，以及 Mixed、Azusa、Roxy 等难度算法的实现 |
| [Star-Rating-Rebirth](https://github.com/sunnyxxy/Star-Rating-Rebirth) / sunnyxxy | Sunny Rework 星数算法。SST-03 和 AkutaZehy 改进了长条难度计算 |
| [Daniel](https://github.com/TheBagelOfMan/Daniel) / TheBagelOfMan | 根据 4K 单点排列估计手指负荷和段位 |
| [Etterna](https://github.com/etternagame/etterna) | MinaCalc 的 WebAssembly 版本计算 MSD 和分项难度。成绩计算使用 0.72.3，模型特征提取使用 0.74.0 |
| [Companella](https://github.com/leyna64/companella) / Leinadix | 4K 段位预测模型 `dan_model.onnx`，为 Mixed 评级提供补充估计 |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) / Microsoft | 在本机浏览器中运行段位预测模型 |
| [YAVSRG / Prelude](https://github.com/YAVSRG/YAVSRG/tree/main/prelude/Prelude/Calculator) | Interlude 难度和键型分析算法。随包提供 JavaScript 移植版 |
| [ManiaLiveDan](https://github.com/M1ra1Fx/ManiaLiveDan) / MiraiFx | 0.5.3 版的评级模块、配置和段位标签解析 |
| [Mania Tracker](https://github.com/aleju03/mania-tracker/tree/main/algorithms/player) / aleju03 | 结算中的段位分、Wife 校准、点按准确率和技能评分 |
| [Prism](https://github.com/aleju03/mania-tracker/tree/main/algorithms/prism) / aleju03 | 随包保留的 6K 和 7K 评级组件，4K 训练使用 Mixed |
| [LZMA-JS](https://github.com/LZMA-JS/LZMA-JS) / Nathan Rugg | 解压回放中的按键数据，适配了 ES 模块和输出大小限制 |

### 运行依赖与参考项目

- [tosu](https://github.com/tosuapp/tosu) 提供本地游戏状态、谱面读取和游戏内叠加层，需要单独安装。
- [DanielEtterna](https://github.com/JoseMGS3/DanielEtterna) 提供了读取 Etterna 难度数据的参考实现。

第三方版权及许可见插件目录下的 `dan/LICENSE`、`dan/NOTICE.md`、`ManiaTracker-LICENSE.txt`、`lib/LICENSE-lzma.txt`、`dan/js/lib/estimator/companella/ort/LICENSE.txt` 和 `THIRD-PARTY-NOTICES.txt`。

## 免责声明

允许使用、复制、修改和传播本项目的原创代码及发布包，也允许分发修改版。第三方组件保留各自的版权和许可条款，再分发时请一并保留相关声明。

本插件是独立的第三方训练工具。谱面评级、Etterna 分数、段位分和分轨统计仅供练习参考，实际成绩以游戏记录为准。使用前请确认所在平台及赛事的规则。

软件按现状提供，使用者自行承担使用、修改及传播风险。在适用法律允许的范围内，作者及发布者对由此引发的账号处置、数据丢失、软件冲突及其他问题或损失概不负责。

本项目代码由 ChatGPT 6.3 Astra 构建。

by homeaster
