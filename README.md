# <img src="docs/style/coach-pulse.svg" alt="Coach Pulse 2.5 Beta" width="596">

**简体中文**　[English](README.en.md)

Coach Pulse 是一款基于 [tosu](https://github.com/tosuapp/tosu/releases) 的 osu!mania 训练插件。它根据训练计划和每局成绩推荐下一首谱面，在游戏内显示键型、段位、分轨 KPS 和打击偏移。

**[下载 2.5 Beta](https://github.com/Homeaster/Coach4K-Pulse/releases/download/v2.5.0-beta.1/Coach-Pulse-2.5-Beta.zip)**　[安装与升级](#开始训练)　[打开训练面板](http://127.0.0.1:24050/Coach4K-Pulse/control.html)　[快捷键](#快捷键)　[常见问题](#常见问题)　[2.4 稳定版](https://github.com/Homeaster/Coach4K-Pulse/releases/tag/v2.4.0)

<p align="center">
  <a href="docs/2.5/sample-4k-lanes.png"><img src="docs/2.5/sample-4k-lanes.png" width="480" alt="每轨打击偏移和 KPS"></a><br><br><strong>每轨打击偏移和 KPS</strong>
</p>

**Windows**　osu!stable　tosu　默认 **4K**

## Coach Pulse 可以做什么

| 入口 | 功能 |
| :--- | :--- |
| [切换键数](#切换键数) | 在 1K 到 10K 间切换，每种键数单独保存计划和成绩 |
| [训练计划](#训练计划) | 安排热手与冲刺，调整键型权重、Stamina 占比和 LN 分组 |
| [今日训练](#今日训练) | 继续上次训练，复制下一首 ID，练完再加三首 |
| [曲库](#曲库) | 按星数、BPM 和谱面状态筛选，补算缺失评级和六维 |
| [曲包](#曲包) | 浏览段位包和专项练习包，批量安装 |
| [倍速练习](#倍速练习) | 制作整曲、分档或片段练习谱 |
| [成绩](#成绩) | 对比逐曲表现，查看单曲历史、长条头尾和段位分曲成绩 |
| [快捷键](#快捷键) | 在游戏中换歌、升降档或打开训练面板 |
| [设置](#设置) | 调整叠加层，备份和还原训练数据 |

## 开始训练

### 安装与升级

1. 准备 Windows、osu!stable 和 [tosu](https://github.com/tosuapp/tosu/releases)。先运行一次游戏，让它建立 `osu!.db`。
2. 升级前在旧面板导出备份。退出 tosu 和旧版助手，完整解压 `Coach-Pulse-2.5-Beta.zip`。
3. 双击 **安装或更新 Coach.exe**，选择含 `tosu.exe` 的文件夹。首次点<img src="docs/style/action-40e4beaa9787.svg" alt="「安装」" width="62" height="23" align="absmiddle">。升级时点<img src="docs/style/action-583be4ebcd68.svg" alt="「更新并清理旧版」" width="137" height="23" align="absmiddle">，安装器将识别到的旧插件移到 `tosu/Coach4K备份`。
4. 安装和更新时默认勾选在 tosu 目录生成启动 CMD。双击 `tosu.exe` 旁的 `Coach Pulse 启动训练.cmd`，启动游戏、tosu、PulseBridge 和训练面板。
5. 也可手动打开 osu! 和 tosu，进入 [训练面板](http://127.0.0.1:24050/Coach4K-Pulse/control.html)，也可从 [tosu](http://127.0.0.1:24050/) 的 Coach Pulse → Settings → 训练面板打开。

本机助手为 **PulseBridge**。指向同一插件目录的旧 `PulseKeys.exe` 快捷方式会自动启动它。

沿用原浏览器、用户配置和面板地址就能接着用旧数据。换浏览器或从 `localhost` 换到 `127.0.0.1` 时，先在原页面做备份，再到新页面还原。

<p align="center">
  <a href="docs/2.5/installer-fresh.png"><img src="docs/2.5/installer-fresh.png" width="698" alt="首次安装 Coach"></a><br><br><strong>首次安装 Coach</strong>
</p>

<details>
<summary><img src="docs/style/expand-8e5dd2129a9b.svg" alt="安装位置和升级提示" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/installer-choose.png"><img src="docs/2.5/installer-choose.png" width="684" alt="确认 tosu 安装位置"></a><br><br><strong>确认 tosu 安装位置</strong>
</p>

<p align="center">
  <a href="docs/2.5/installer-upgrade.png"><img src="docs/2.5/installer-upgrade.png" width="684" alt="从旧版升级"></a><br><br><strong>从旧版升级</strong>
</p>

</details>

### 连接曲库

- **使用 PulseBridge**　运行 `tosu/static/Coach4K-Pulse/PulseBridge.exe`，再点<img src="docs/style/action-e6362b92d476.svg" alt="「读取本机曲库」" width="122" height="23" align="absmiddle">。如果页面已有<img src="docs/style/action-b518ae0c9797.svg" alt="「打开 PulseBridge.exe」" width="183" height="23" align="absmiddle">链接，可直接点击启动。
- **只用 tosu**　点<img src="docs/style/action-0f788ec2fb82.svg" alt="「选择 osu!.db」" width="119" height="23" align="absmiddle">，选中游戏根目录里的数据库。保持 osu! 和 tosu 连接，面板按需读取谱面。选曲、评级和训练记录可独立使用。

点<img src="docs/style/action-6a2a3acd400e.svg" alt="「下一步」" width="77" height="23" align="absmiddle">，选择强度、训练类型、扫描方式和计算内容，点<img src="docs/style/action-3cafa10222e5.svg" alt="「连接曲库」" width="92" height="23" align="absmiddle">。初次使用选<img src="docs/style/action-d4775c115d76.svg" alt="「段位和主键型」" width="122" height="23" align="absmiddle">即可开始训练。想同时看六维或按细分排列选歌，可改选更完整的计算内容。

<p align="center">
  <a href="docs/2.5/welcome.png"><img src="docs/2.5/welcome.png" width="604" alt="选择曲库来源"></a><br><br><strong>选择曲库来源</strong>
</p>

<details>
<summary><img src="docs/style/expand-a7a400f85c47.svg" alt="读取本机曲库或选择数据库" width="160" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/bridge-found.png"><img src="docs/2.5/bridge-found.png" width="604" alt="在引导中识别 PulseBridge"></a><br><br><strong>在引导中识别 PulseBridge</strong>
</p>

<p align="center">
  <a href="docs/2.5/bridge-linked.png"><img src="docs/2.5/bridge-linked.png" width="604" alt="读取本机曲库后的状态"></a><br><br><strong>读取本机曲库后的状态</strong>
</p>

<p align="center">
  <a href="docs/2.5/db-selected.png"><img src="docs/2.5/db-selected.png" width="604" alt="核对已读取的 osu!.db"></a><br><br><strong>核对已读取的 osu!.db</strong>
</p>

<p align="center">
  <a href="docs/2.5/connect-library.png"><img src="docs/2.5/connect-library.png" width="456" alt="选择要收录的谱面和计算范围"></a><br><br><strong>选择要收录的谱面和计算范围</strong>
</p>

<p align="center">
  <a href="docs/2.5/connect-keys.png"><img src="docs/2.5/connect-keys.png" width="456" alt="展开首轮键数设置"></a><br><br><strong>展开首轮键数设置</strong>
</p>

</details>

<img src="docs/style/action-2719349c390b.svg" alt="「自己勾选谱面」" width="122" height="23" align="absmiddle">适合只练指定谱包。完成引导后进入<img src="docs/style/action-a7b35ce319b5.svg" alt="「曲库 → 更新与收录」" width="163" height="23" align="absmiddle">，搜索谱包，勾选结果，选<img src="docs/style/action-cdda39180c9a.svg" alt="「只收录勾选」" width="107" height="23" align="absmiddle">，应用筛选。要排除某些谱面，改选<img src="docs/style/action-9bab1bcb6594.svg" alt="「排除已勾选」" width="107" height="23" align="absmiddle">。

<details>
<summary><img src="docs/style/expand-9ba32b0fd7e7.svg" alt="手动选择谱面和确认计算内容" width="173" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/entry-manual.png"><img src="docs/2.5/entry-manual.png" width="456" alt="首次使用时手选收录范围"></a><br><br><strong>首次使用时手选收录范围</strong>
</p>

<p align="center">
  <a href="docs/2.5/entry-confirm.png"><img src="docs/2.5/entry-confirm.png" width="580" alt="首次确认额外计算"></a><br><br><strong>首次确认额外计算</strong>
</p>

<p align="center">
  <a href="docs/2.5/manual-matches.png"><img src="docs/2.5/manual-matches.png" width="657" alt="查看指定范围内的谱面"></a><br><br><strong>查看指定范围内的谱面</strong>
</p>

<p align="center">
  <a href="docs/2.5/manual-exclude.png"><img src="docs/2.5/manual-exclude.png" width="620" alt="改动筛选条件后检查余量"></a><br><br><strong>改动筛选条件后检查余量</strong>
</p>

</details>

### 第一局

1. 在引导里试按 `Ctrl + Alt + N` 或点示例按钮。右上角<img src="docs/style/action-14ef17b03c39.svg" alt="「使用引导」" width="92" height="23" align="absmiddle">可以重看操作。
2. 在 tosu 的游戏内布局添加 **Coach Pulse**，建议从 **480 × 282** 开始。需要用鼠标换歌时，按[快捷菜单](#快捷键)里的步骤打开交互窗口。
3. 首张符合条件的谱面完成评级后，点<img src="docs/style/action-a7e256ebe3d2.svg" alt="「今日训练 → 开始训练」" width="178" height="23" align="absmiddle">。
4. 点<img src="docs/style/action-fcc96efa99ae.svg" alt="「复制谱面 ID」" width="112" height="23" align="absmiddle">，回到 osu! 选歌页按 `Ctrl + V`。核对难度和 Mod 后开打。训练期间保留面板标签页。

<details>
<summary><img src="docs/style/expand-07497ace3df7.svg" alt="首次练习快捷键并添加叠加层" width="173" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/keys-walk.png"><img src="docs/2.5/keys-walk.png" width="456" alt="试用复制谱面 ID"></a><br><br><strong>试用复制谱面 ID</strong>
</p>

<p align="center">
  <a href="docs/2.5/overlay-walk.png"><img src="docs/2.5/overlay-walk.png" width="604" alt="认识游戏内叠加层"></a><br><br><strong>认识游戏内叠加层</strong>
</p>

</details>

<p align="center">
  <a href="docs/2.5/training.png"><img src="docs/2.5/training.png" width="820" alt="开始后查看下一首"></a><br><br><strong>开始后查看下一首</strong>
</p>

<details>
<summary><img src="docs/style/expand-98c2ce3a496d.svg" alt="从第一次进入到拿到推荐" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/start-panel.png"><img src="docs/2.5/start-panel.png" width="732" alt="进入今日训练"></a><br><br><strong>进入今日训练</strong>
</p>

</details>

### 一键启动与续练

<img src="docs/style/action-af7f2bf6bb79.svg" alt="「设置 → 一键训练 → 生成启动 CMD」" width="274" height="23" align="absmiddle">会下载沿用当前浏览器和面板地址的启动文件。安装器生成的 CMD 使用系统默认浏览器，移动时请与 tosu 目录一起复制。需要调出面板时按 `Ctrl + Alt + P`。

也可直接运行插件目录里的 `启动训练.exe`。首次找不到游戏时选择与 `osu!.db` 同目录的 `osu!.exe`。

退出游戏时，启动器会关闭本次由它启动的 tosu 和助手。已在运行的 tosu 保持开启。单独退出 tosu 后，助手也会在确认断开后退出。

当天中断后点<img src="docs/style/action-a0c916fcaefc.svg" alt="「继续今日训练」" width="122" height="23" align="absmiddle">。跨天续练时点上次训练的日期，接着完成上次的阶段。点<img src="docs/style/action-c7aba53816e0.svg" alt="「返回今日进度」" width="122" height="23" align="absmiddle">切回当天。

<details>
<summary><img src="docs/style/expand-ab178d9ba5e4.svg" alt="启动训练和恢复未完进度" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/startup.png"><img src="docs/2.5/startup.png" width="582" alt="生成一键启动文件"></a><br><br><strong>生成一键启动文件</strong>
</p>

<p align="center">
  <a href="docs/2.5/resume-run.png"><img src="docs/2.5/resume-run.png" width="732" alt="从已停止的训练继续"></a><br><br><strong>从已停止的训练继续</strong>
</p>

</details>

### <a name="切换键数" id="切换键数"></a><img src="docs/style/section-keys.svg" alt="切换键数  实验性" width="138" height="29">


<img src="docs/style/section-keys-1.svg" alt="默认使用 4K。连接曲库后，在选歌时点左上角键数菜单，选择目标键数。首次切换时点「开启并切换」。有未保存修改时，先保存原键数的计划或返回继续编辑。" width="844" height="52">

<img src="docs/style/section-keys-2.svg" alt="1K–3K、5K–10K 各自保存训练范围、评级和分轨记录。点击 ! 查看支持范围和局限。菜单提示「读取 osu!.db」时重新读取索引，显示「暂无谱面」时先添加对应键数的谱面。" width="861" height="52">

<details>
<summary><img src="docs/style/expand-9479ccbe9698.svg" alt="在选歌时切换键数" width="108" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/use-multikey.png"><img src="docs/2.5/use-multikey.png" width="582" alt="开启多键数训练"></a><br><br><strong>开启多键数训练</strong>
</p>

<p align="center">
  <a href="docs/2.5/first-key-switch.png"><img src="docs/2.5/first-key-switch.png" width="580" alt="确认首次切换键数"></a><br><br><strong>确认首次切换键数</strong>
</p>

<p align="center">
  <a href="docs/2.5/key-switch-info.png"><img src="docs/2.5/key-switch-info.png" width="460" alt="了解多键数计算的适用范围"></a><br><br><strong>了解多键数计算的适用范围</strong>
</p>

<p align="center">
  <a href="docs/2.5/key-proposal.png"><img src="docs/2.5/key-proposal.png" width="756" alt="跟随游戏切换键数"></a><br><br><strong>跟随游戏切换键数</strong>
</p>

</details>

## 训练计划

### 训练强度与今日侧重

4K 预设都从 **3 局热手** 开始，接着练 **57 局**。首次默认<img src="docs/style/action-85fb2dc67d99.svg" alt="「极限」" width="62" height="23" align="absmiddle">。预设会重设阶段与键型分配，点<img src="docs/style/action-927286f0fa77.svg" alt="「撤回上一步」" width="107" height="23" align="absmiddle">可撤销本次修改。

| 预设 | 主练 RC | 主练 LN | 单曲最长 |
| :--- | :---: | :---: | :---: |
| 入门 | Intro 1-- 至 3 | 5 至 6++ | 4 分钟 |
| 均衡 | 4 至 7 | 6 至 7 | 4 分 30 秒 |
| 进阶 | 8 至 β | 7 至 8 | 6 分钟 |
| 极限 | γ 至 δ | 9 至 10 | 7 分钟 |

**今日侧重** 只影响当天选曲。选<img src="docs/style/action-5c16101dd381.svg" alt="「按计划」" width="77" height="23" align="absmiddle">沿用原分配。<img src="docs/style/action-7833e6ee4236.svg" alt="「冲极限」" width="77" height="23" align="absmiddle">优先近期发挥稳定的键型，<img src="docs/style/action-35d08b31b7ed.svg" alt="「练准度」" width="77" height="23" align="absmiddle">顾及近期 ACC，<img src="docs/style/action-0b64c5ab586c.svg" alt="「Stamina」" width="91" height="23" align="absmiddle">优先长曲，<img src="docs/style/action-7479b47976ab.svg" alt="「冲段位」" width="77" height="23" align="absmiddle">参考所选段位的分曲失分。<img src="docs/style/action-416478198aaa.svg" alt="「轻松打歌」" width="92" height="23" align="absmiddle">偏向简单短曲，<img src="docs/style/action-d41f7f46ea31.svg" alt="「探索曲库」" width="92" height="23" align="absmiddle">优先未练曲目。

选好后点<img src="docs/style/action-53b25dd596ba.svg" alt="「保存更改」" width="92" height="23" align="absmiddle">或按 `Ctrl + S`。保存后留在当前页面。<img src="docs/style/action-c24e32826423.svg" alt="「撤销编辑」" width="92" height="23" align="absmiddle">放弃未保存的修改。

<p align="center">
  <a href="docs/2.5/plan-full.png"><img src="docs/2.5/plan-full.png" width="820" alt="选择训练预设"></a><br><br><strong>选择训练预设</strong>
</p>

<details>
<summary><img src="docs/style/expand-1c0cf1c0d28c.svg" alt="选择预设与今日侧重" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/goal.png"><img src="docs/2.5/goal.png" width="756" alt="在训练计划里选准度目标"></a><br><br><strong>在训练计划里选准度目标</strong>
</p>

<p align="center">
  <a href="docs/2.5/intent-course.png"><img src="docs/2.5/intent-course.png" width="756" alt="选择要准备的段位"></a><br><br><strong>选择要准备的段位</strong>
</p>

</details>

### 编排阶段

点<img src="docs/style/action-ca254b7d95b3.svg" alt="「添加阶段」" width="92" height="23" align="absmiddle">，填写名称和目标。每段可设置启用状态、上移、下移、复制或删除。至少启用一段。

- **目标** 可选局数、键数或分钟。按局数训练时，<img src="docs/style/action-8823a87c5fa8.svg" alt="「参考键数」" width="92" height="23" align="absmiddle">影响每首推荐的长度。极限预设主练的参考值是 20 万键，阶段按局数完成。
- **难度** 分别设置 RC、LN 的上下限，再填每首歌的最短和最长秒数。
- **走向** 可选原速优先、逐步升档、保持平稳或逐步降档。逐步升档时，开头约五分之一偏向区间下半段，结尾约五分之一偏向上半段。候选充足时仍会间隔抽取另一侧的谱面。

<p align="center">
  <a href="docs/2.5/plan-stages.png"><img src="docs/2.5/plan-stages.png" width="820" alt="添加训练阶段"></a><br><br><strong>添加训练阶段</strong>
</p>

<details>
<summary><img src="docs/style/expand-fc1374c1a3d4.svg" alt="新增阶段并修改目标" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/routine-stage.png"><img src="docs/2.5/routine-stage.png" width="756" alt="设置阶段顺序和时长"></a><br><br><strong>设置阶段顺序和时长</strong>
</p>

</details>

点<img src="docs/style/action-a9822fd87b20.svg" alt="「导出计划」" width="92" height="23" align="absmiddle">分享 `.training.json`。对方切到相同键数，点<img src="docs/style/action-d722259bcbe6.svg" alt="「导入计划」" width="92" height="23" align="absmiddle">，检查阶段和筛选参数，保存后生效。迁移成绩和评级请用[训练备份](#设置)。

<details>
<summary><img src="docs/style/expand-19691eac60dc.svg" alt="导入计划并检查阶段" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/routine-warning.png"><img src="docs/2.5/routine-warning.png" width="580" alt="核对导入计划"></a><br><br><strong>核对导入计划</strong>
</p>

<p align="center">
  <a href="docs/2.5/routine-reopened.png"><img src="docs/2.5/routine-reopened.png" width="756" alt="查看已恢复的训练计划"></a><br><br><strong>查看已恢复的训练计划</strong>
</p>

</details>

### RC 与动态难度

选<img src="docs/style/action-32cc23cf2dc5.svg" alt="「只练 RC」" width="87" height="23" align="absmiddle">后，按 **Jack、Stream、Speed、Tech** 分配训练量。默认权重各 25，调成 0 即停用。权重按训练键数平衡，单曲较长时，实际局数会有差异。

**Stamina** 表示持续负荷，标在主键型旁。设为 0% 排除带标记的 RC 谱，设为 100% 时，混合训练也只抽带标记的 RC 谱。默认目标为 RC 局数的 20%。中间值会根据可选曲目调整。

<img src="docs/style/action-8d5fb4dccc35.svg" alt="「调整档数」" width="92" height="23" align="absmiddle">平移该键型的整个难度区间。如果阶段为 γ 至 δ，Jack 加 6 个小段，就会从 **δ+ 至 ε+** 抽取。切换阶段可查看各自的生效范围。

默认 ACC 达到 97% 升一档，低于 92% 降一档。失败或 Miss 超过 2.5% 时优先降档。可以修改门槛、每次调整档数和难度上限。关闭<img src="docs/style/action-26bc2ab35d73.svg" alt="「自动升降档」" width="107" height="23" align="absmiddle">后仍可手动调档。混合训练中，自动调档只改变本局对应的 RC 或 LN 范围。

默认当天避开已练过的同曲，跨谱包按歌曲合并。打开<img src="docs/style/action-6f84f1896789.svg" alt="「允许当天重复」" width="122" height="23" align="absmiddle">可当天再练。<img src="docs/style/action-1ec57bb0081b.svg" alt="「同曲冷却天数」" width="122" height="23" align="absmiddle">默认 7 天，近期打过的歌会降低推荐优先级。要长期屏蔽一首歌，请加入黑名单。

<p align="center">
  <a href="docs/2.5/plan-types.png"><img src="docs/2.5/plan-types.png" width="597" alt="分配 RC 键型"></a><br><br><strong>分配 RC 键型</strong>
</p>

<details>
<summary><img src="docs/style/expand-f99d7869b2f7.svg" alt="分配训练量和自动升降档" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/plan-auto.png"><img src="docs/2.5/plan-auto.png" width="471" alt="调整动态难度"></a><br><br><strong>调整动态难度</strong>
</p>

</details>

### LN 分组

<img src="docs/style/action-f7987b9b059f.svg" alt="「只练 LN」" width="87" height="23" align="absmiddle">直接选长条谱。<img src="docs/style/action-4d911c286319.svg" alt="「RC 和 LN」" width="98" height="23" align="absmiddle">用 **LN 抽取比例** 分配两类训练，默认每 5 局中安排 1 局 LN。<img src="docs/style/action-a7b35ce319b5.svg" alt="「曲库 → 更新与收录」" width="163" height="23" align="absmiddle">中的 **LN 占比** 用来筛选每张谱内长条的数量比例。

打开<img src="docs/style/action-c197b2e1aa75.svg" alt="「LN 细分」" width="87" height="23" align="absmiddle">或<img src="docs/style/action-36de3bd517db.svg" alt="「编辑分组」" width="92" height="23" align="absmiddle">。默认有偏米 HB、Hybrid、偏面 HB、LN Heavy 和 FLN 五组。FLN 覆盖 98% 至 100%。

1. 添加或删除组，设置长条占比下限、上限、抽取比例和难度。相邻两组共用的分界值归入高占比组。
2. 难度可以跟随阶段、上下调档或指定固定档。检查每组<img src="docs/style/action-2e1469e3950e.svg" alt="「可选曲目」" width="92" height="23" align="absmiddle">，空组可放宽范围。
3. 抽取比例合计为 100%。点<img src="docs/style/action-aeb0a2f22860.svg" alt="「按比例调至 100%」" width="146" height="23" align="absmiddle">可自动分配余数。点<img src="docs/style/action-13ab3dc256dc.svg" alt="「应用到计划」" width="107" height="23" align="absmiddle">，再保存。

<p align="center">
  <a href="docs/2.5/ln-divide.png"><img src="docs/2.5/ln-divide.png" width="820" alt="细分长条占比"></a><br><br><strong>细分长条占比</strong>
</p>

<details>
<summary><img src="docs/style/expand-98e0184b452e.svg" alt="调整长条比例和难度" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/plan-split.png"><img src="docs/2.5/plan-split.png" width="756" alt="调整 LN 抽取比例"></a><br><br><strong>调整 LN 抽取比例</strong>
</p>

<p align="center">
  <a href="docs/2.5/ln-added.png"><img src="docs/2.5/ln-added.png" width="756" alt="新增长条区间"></a><br><br><strong>新增长条区间</strong>
</p>

<p align="center">
  <a href="docs/2.5/ln-unbalanced.png"><img src="docs/2.5/ln-unbalanced.png" width="756" alt="查看长条比例校验"></a><br><br><strong>查看长条比例校验</strong>
</p>

<p align="center">
  <a href="docs/2.5/ln-fixed.png"><img src="docs/2.5/ln-fixed.png" width="756" alt="调整长条分配并核对合计"></a><br><br><strong>调整长条分配并核对合计</strong>
</p>

</details>

### <a name="细分键型" id="细分键型"></a><img src="docs/style/section-patterns.svg" alt="细分键型  实验性" width="138" height="29">


<img src="docs/style/section-patterns-1.svg" alt="展开「细分键型」，未计算时点「计算详细键型」。点标签可设置「偏好」「只练」或「不打」，再填最低覆盖率。「只练」命中任一所选键型即可。「不打」优先排除，覆盖率为 0% 时识别到就排除。「偏好」可选 25%、50% 或 75% 的优先机会。用「已识别 / 可抽取」区分曲库里有多少谱和当前计划能选多少谱。" width="864" height="78">

<img src="docs/style/section-patterns-2.svg" alt="细分识别可能漏掉短段或混合排列。覆盖率表示排列占比。识别反键需要把 LN 纳入收录和训练范围。" width="721" height="26">

<details>
<summary><img src="docs/style/expand-ef410cf7eae1.svg" alt="设置细分偏好和排除条件" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/plan-patterns.png"><img src="docs/2.5/plan-patterns.png" width="617" alt="展开详细键型偏好"></a><br><br><strong>展开详细键型偏好</strong>
</p>

<p align="center">
  <a href="docs/2.5/pattern-picks.png"><img src="docs/2.5/pattern-picks.png" width="617" alt="设置偏好和排除"></a><br><br><strong>设置偏好和排除</strong>
</p>

</details>

### <a name="教练选项" id="教练选项"></a><img src="docs/style/section-coach.svg" alt="教练选项  实验性" width="138" height="29">


<img src="docs/style/section-coach-1.svg" alt="默认关闭。「训练建议」提供单局复盘，「专项练习」安排同类谱或失分片段。" width="564" height="26">

<img src="docs/style/section-coach-2.svg" alt="本局复盘 按可用数据指出偏早、偏晚、异常轨道或失分位置。点「练这段」进入片段练习。 练同类 安排两局相似练习，再回原谱复测。复测完成后对比整曲 ACC。可随时结束专项。 周期计划 可选 7、14 或 30 天，以突破、巩固或恢复为目标。选择专项和目标难度，在「今日训练」看当天安排。可重设或结束周期。" width="854" height="104">

<img src="docs/style/section-coach-3.svg" alt="可比成绩少时建议波动较大。片段定位需要逐键记录。" width="388" height="26">

<details>
<summary><img src="docs/style/expand-c1231936c1e5.svg" alt="开启教练功能和周期计划" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/coach-settings.png"><img src="docs/2.5/coach-settings.png" width="756" alt="查看教练选项"></a><br><br><strong>查看教练选项</strong>
</p>

<p align="center">
  <a href="docs/2.5/coach-modal.png"><img src="docs/2.5/coach-modal.png" width="460" alt="了解教练建议的适用范围"></a><br><br><strong>了解教练建议的适用范围</strong>
</p>

<p align="center">
  <a href="docs/2.5/coach-cycle.png"><img src="docs/2.5/coach-cycle.png" width="756" alt="设定专项周期"></a><br><br><strong>设定专项周期</strong>
</p>

<p align="center">
  <a href="docs/2.5/coach-stop.png"><img src="docs/2.5/coach-stop.png" width="756" alt="在计划中结束周期"></a><br><br><strong>在计划中结束周期</strong>
</p>

</details>

<details>
<summary><img src="docs/style/expand-1dd6b8b2c03c.svg" alt="从建议进入针对性练习" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/coach-answer.png"><img src="docs/2.5/coach-answer.png" width="582" alt="查看本局建议"></a><br><br><strong>查看本局建议</strong>
</p>

<p align="center">
  <a href="docs/2.5/coach-focus.png"><img src="docs/2.5/coach-focus.png" width="667" alt="查看推荐复练区间"></a><br><br><strong>查看推荐复练区间</strong>
</p>

<p align="center">
  <a href="docs/2.5/coach-clip.png"><img src="docs/2.5/coach-clip.png" width="693" alt="将区间带入倍速练习"></a><br><br><strong>将区间带入倍速练习</strong>
</p>

<p align="center">
  <a href="docs/2.5/coach-retry.png"><img src="docs/2.5/coach-retry.png" width="540" alt="从历史成绩中选择失分段"></a><br><br><strong>从历史成绩中选择失分段</strong>
</p>

</details>

## 今日训练

### 选下一首

<img src="docs/style/action-68132b92464a.svg" alt="「下一首」" width="77" height="23" align="absmiddle">显示谱面、难度、键型、段位和速度。旁边可以查看阶段进度、今日剩余和上一局表现。按分钟或键数训练时，剩余首数随可选谱面的长度变化。

| 选歌操作 | 用法 |
| :--- | :--- |
| 换一张，或找回刚才那张 | 点<img src="docs/style/action-f826e0413dbf.svg" alt="「换一首」" width="77" height="23" align="absmiddle">或<img src="docs/style/action-3870c87341c5.svg" alt="「撤销换歌」" width="92" height="23" align="absmiddle">。要恢复所有跳过的歌，点<img src="docs/style/action-7b84a7bbaef4.svg" alt="「重置跳过歌曲」" width="122" height="23" align="absmiddle"> |
| 整体太难或太简单 | 在<img src="docs/style/action-6bdd94272f00.svg" alt="「当前段位」" width="92" height="23" align="absmiddle">点减号或加号，按计划的调整档数移动当前范围 |
| 接下来想打指定谱 | 点<img src="docs/style/action-4f0f5962cc36.svg" alt="「自己选曲」" width="92" height="23" align="absmiddle">。选<img src="docs/style/action-68132b92464a.svg" alt="「下一首」" width="77" height="23" align="absmiddle">立即替换推荐，选<img src="docs/style/action-6ff53fbb6582.svg" alt="「入队」" width="62" height="23" align="absmiddle">按顺序练习 |
| 把喜欢的谱留到以后 | 点星标加入收藏。在<img src="docs/style/action-7fab68f98073.svg" alt="「曲库 → 收藏」" width="118" height="23" align="absmiddle">选难度和速度 |
| 以后都跳过这首歌 | 点<img src="docs/style/action-9c3d6325d597.svg" alt="「拉黑」" width="62" height="23" align="absmiddle">。到<img src="docs/style/action-3c8c72114f5e.svg" alt="「曲库 → 黑名单」" width="133" height="23" align="absmiddle">按歌名找回 |

<p align="center">
  <a href="docs/2.5/hand-picked.png"><img src="docs/2.5/hand-picked.png" width="658" alt="调整自选队列"></a><br><br><strong>调整自选队列</strong>
</p>

<details>
<summary><img src="docs/style/expand-468ceaf74c0c.svg" alt="换歌、调档和手选队列" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/skip.png"><img src="docs/2.5/skip.png" width="658" alt="换一首后检查推荐"></a><br><br><strong>换一首后检查推荐</strong>
</p>

<p align="center">
  <a href="docs/2.5/higher.png"><img src="docs/2.5/higher.png" width="582" alt="上移当前段位区间"></a><br><br><strong>上移当前段位区间</strong>
</p>

<p align="center">
  <a href="docs/2.5/lower-stage.png"><img src="docs/2.5/lower-stage.png" width="582" alt="下移当前段位区间"></a><br><br><strong>下移当前段位区间</strong>
</p>

</details>

### 核对难度和速度

<p align="center">
  <a href="docs/2.5/sample-select.png"><img src="docs/2.5/sample-select.png" width="480" alt="选歌推荐"></a><br><br><strong>选歌推荐</strong>
</p>

选到同曲其他难度时会提示<img src="docs/style/action-3edad78c1cb1.svg" alt="「核对难度」" width="92" height="23" align="absmiddle">。推荐 DT 而游戏仍是 NM 时会显示<img src="docs/style/action-4979fa4c2cd9.svg" alt="「未开启 DT」" width="102" height="23" align="absmiddle">。NC 采用 DT 的 1.5× 速度。推荐 HT 或原速时同样会核对。

同一推荐难度改用其他支持的速度打完，成绩按实际速度记录。开启<img src="docs/style/action-c4d0bd58e558.svg" alt="「参考历史成绩」" width="122" height="23" align="absmiddle">后，后续选曲会在可用版本里优先考虑上次打过的速度。

<details>
<summary><img src="docs/style/expand-d08635edd27a.svg" alt="核对当前难度和速度" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/mod-need.png"><img src="docs/2.5/mod-need.png" width="480" alt="选歌时核对推荐 Mod"></a><br><br><strong>选歌时核对推荐 Mod</strong>
</p>

<p align="center">
  <a href="docs/2.5/mod-wrong.png"><img src="docs/2.5/mod-wrong.png" width="480" alt="检查选中的难度"></a><br><br><strong>检查选中的难度</strong>
</p>

<p align="center">
  <a href="docs/2.5/mod-early.png"><img src="docs/2.5/mod-early.png" width="480" alt="开曲时提醒开启 DT"></a><br><br><strong>开曲时提醒开启 DT</strong>
</p>

<p align="center">
  <a href="docs/2.5/mod-ready.png"><img src="docs/2.5/mod-ready.png" width="480" alt="正确开启 DT 后提示消失"></a><br><br><strong>正确开启 DT 后提示消失</strong>
</p>

<p align="center">
  <a href="docs/2.5/mod-quick.png"><img src="docs/2.5/mod-quick.png" width="480" alt="在游戏中展开快捷菜单"></a><br><br><strong>在游戏中展开快捷菜单</strong>
</p>

</details>

### 自由练习和结束训练

- **自由练习** 保留范围内的成绩，暂时停用推荐和调档。<img src="docs/style/action-c76a40e45bda.svg" alt="「自由练习计入目标」" width="152" height="23" align="absmiddle">决定是否推进阶段。点<img src="docs/style/action-b75f53e7cf38.svg" alt="「返回计划」" width="92" height="23" align="absmiddle">恢复推荐。
- **暂停记录** 暂停记成绩。点<img src="docs/style/action-4512b7b614ee.svg" alt="「恢复记录」" width="92" height="23" align="absmiddle">接续。**结束训练** 结束本次运行，已完成的记录保留。
- **跳过当前阶段** 提前进入下一阶段。误点后可用<img src="docs/style/action-e0be2152f02e.svg" alt="「撤回跳过」" width="92" height="23" align="absmiddle">。
- 完成目标时，点<img src="docs/style/action-dd619a8af567.svg" alt="「继续三首」" width="92" height="23" align="absmiddle">加练，也可点<img src="docs/style/action-4baf7f3fa2c0.svg" alt="「今天收工」" width="92" height="23" align="absmiddle">。

<details>
<summary><img src="docs/style/expand-bb8737e6a366.svg" alt="自由练习、跳过阶段与完成训练" width="186" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/open-session.png"><img src="docs/2.5/open-session.png" width="756" alt="临时改为自由练习"></a><br><br><strong>临时改为自由练习</strong>
</p>

<p align="center">
  <a href="docs/2.5/move-stage.png"><img src="docs/2.5/move-stage.png" width="582" alt="手动切换训练阶段"></a><br><br><strong>手动切换训练阶段</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-finish.png"><img src="docs/2.5/sample-4k-finish.png" width="480" alt="完成后追加三首"></a><br><br><strong>完成后追加三首</strong>
</p>

</details>

## 曲库

### 收录范围

在<img src="docs/style/action-a7b35ce319b5.svg" alt="「曲库 → 更新与收录」" width="163" height="23" align="absmiddle">设置长期训练范围。<img src="docs/style/action-9b54915c5003.svg" alt="「选下一首」" width="92" height="23" align="absmiddle">的搜索框只改变当前列表。

1. **更新索引**　新增谱面后，先让 osu! 识别新曲，再用 PulseBridge 读取本机曲库，或重新选择 `osu!.db`。确认后点<img src="docs/style/action-f226ebe44531.svg" alt="「读取新曲库」" width="107" height="23" align="absmiddle">。
2. **筛选条件**　选 Ranked、Loved、Approved、Qualified 或其他状态。选择 NM、DT（1.5×）、HT（0.75×），按需限制谱面 ID、星数和长条比例。默认排除 Ranked，启用 NM 和 DT。
3. **检查数量**　<img src="docs/style/action-839dcf6e3994.svg" alt="「筛选后谱面」" width="107" height="23" align="absmiddle">按难度去重。<img src="docs/style/action-55bb440b189c.svg" alt="「倍速版本」" width="92" height="23" align="absmiddle">分开计算 NM、DT 和 HT。<img src="docs/style/action-a5dbc8457b8f.svg" alt="「待算版本」" width="92" height="23" align="absmiddle">表示还要处理的份数。比如一张谱选 NM 和 DT，会得到两份评级。
4. **应用筛选**　手选模式还可按列表勾选、取消全部结果或切换<img src="docs/style/action-c32b4be882ca.svg" alt="「查看全库」" width="92" height="23" align="absmiddle">。检查<img src="docs/style/action-e5e108b997f9.svg" alt="「筛选内勾选」" width="107" height="23" align="absmiddle">后再保存。

默认跳过不足 100 个音符的难度和低于 Intro 1-- 的轻量 4K 谱。符合 LN 评级的低 RC 难度可保留。需要入门谱时打开轻量谱收录选项。

默认开启<img src="docs/style/action-2a2b6b88c096.svg" alt="「跳过 SV 单曲」" width="123" height="23" align="absmiddle">，按变速段占全曲的时长判断，门槛为 1%。同音频的 Ranked 多难度谱需所有难度都达到门槛才跳过。整包练习谱保留。

<p align="center">
  <a href="docs/2.5/scope-filter.png"><img src="docs/2.5/scope-filter.png" width="820" alt="设置收录条件"></a><br><br><strong>设置收录条件</strong>
</p>

<details>
<summary><img src="docs/style/expand-6b2919decbe1.svg" alt="应用筛选和查看命中数" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/grade-conflict.png"><img src="docs/2.5/grade-conflict.png" width="620" alt="定位互相冲突的 LN 条件"></a><br><br><strong>定位互相冲突的 LN 条件</strong>
</p>

<p align="center">
  <a href="docs/2.5/grade-applied.png"><img src="docs/2.5/grade-applied.png" width="620" alt="保存后检查命中数量"></a><br><br><strong>保存后检查命中数量</strong>
</p>

</details>

### 评级与缓存

初次计算后，评级保存在当前浏览器的本机数据库中。点<img src="docs/style/action-d2944e868d79.svg" alt="「查看评级大小」" width="122" height="23" align="absmiddle">查看已存版本数和 JSON 数据量。浏览器实际磁盘占用还受索引、压缩和其他记录影响。

评级自动选择并行数，最多 32 线程。勾选<img src="docs/style/action-42cdcfbcdfa1.svg" alt="「降低扫描负载」" width="122" height="23" align="absmiddle">将自动档减半，也可直接指定线程数。开始计算后按最近的处理速度显示剩余时间。可以点<img src="docs/style/action-b3a00eb4e820.svg" alt="「暂停评级」" width="92" height="23" align="absmiddle">，空闲时点<img src="docs/style/action-2c7ce083cdfa.svg" alt="「继续评级」" width="92" height="23" align="absmiddle">。进入打歌时暂停评级，返回选歌后接续。

<details>
<summary><img src="docs/style/expand-37851e79dfd9.svg" alt="查看进度、并行数和占用" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/library-update.png"><img src="docs/2.5/library-update.png" width="582" alt="连接与更新曲库"></a><br><br><strong>连接与更新曲库</strong>
</p>

<p align="center">
  <a href="docs/2.5/scan-progress.png"><img src="docs/2.5/scan-progress.png" width="756" alt="查看评级进度和剩余时间"></a><br><br><strong>查看评级进度和剩余时间</strong>
</p>

<p align="center">
  <a href="docs/2.5/scan-paused.png"><img src="docs/2.5/scan-paused.png" width="756" alt="暂停并继续评级"></a><br><br><strong>暂停并继续评级</strong>
</p>

<p align="center">
  <a href="docs/2.5/scope-sizes.png"><img src="docs/2.5/scope-sizes.png" width="620" alt="查看评级占用"></a><br><br><strong>查看评级占用</strong>
</p>

</details>

| 操作 | 计算范围 |
| :--- | :--- |
| 应用筛选 | 修改收录范围，查看匹配数 |
| 按筛选补算 | 只补当前范围缺少的评级 |
| 更新旧评级 | 重新处理仍沿用旧规则的版本 |
| 全库计算 | 选择按筛选条件、当前键数全部谱面，或已载入的全部键数 |
| 强制重算所选范围 | 覆盖所选范围内已有的计算结果 |

<img src="docs/style/action-9d2a8f6c4cde.svg" alt="「新谱计算」" width="92" height="23" align="absmiddle">决定之后新增谱面的处理内容。给旧曲库补资料时，用<img src="docs/style/action-bc3ede4dab49.svg" alt="「全库计算」" width="92" height="23" align="absmiddle">选要补的项目。默认复用有效结果，确认前会显示待算张数。

- **段位和主键型** 用于训练选曲。主键型参考整曲排列，局部难段另用于专项分析。
- **六维** 适用于 4K，显示 Stream、Jumpstream、Handstream、JackSpeed、Chordjack、Technical。
- **详细键型** 用于细分偏好和成长分析。选<img src="docs/style/action-04fd2f921d8e.svg" alt="「全部计算」" width="92" height="23" align="absmiddle">时会一并处理当前键数支持的项目。

<details>
<summary><img src="docs/style/expand-b76a37d1ca59.svg" alt="补算、复用和强制重算" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/scope-all.png"><img src="docs/2.5/scope-all.png" width="580" alt="选择全库计算的范围和内容"></a><br><br><strong>选择全库计算的范围和内容</strong>
</p>

<p align="center">
  <a href="docs/2.5/grade-count.png"><img src="docs/2.5/grade-count.png" width="580" alt="核对本次计算范围"></a><br><br><strong>核对本次计算范围</strong>
</p>

<p align="center">
  <a href="docs/2.5/grade-reuse.png"><img src="docs/2.5/grade-reuse.png" width="580" alt="复用已完成的评级"></a><br><br><strong>复用已完成的评级</strong>
</p>

<p align="center">
  <a href="docs/2.5/grade-forced.png"><img src="docs/2.5/grade-forced.png" width="580" alt="确认强制重算"></a><br><br><strong>确认强制重算</strong>
</p>

<p align="center">
  <a href="docs/2.5/kinds-paused.png"><img src="docs/2.5/kinds-paused.png" width="620" alt="暂停详细键型计算"></a><br><br><strong>暂停详细键型计算</strong>
</p>

</details>

出现<img src="docs/style/action-9cf354f20496.svg" alt="「未完成的评级」" width="122" height="23" align="absmiddle">时点<img src="docs/style/action-6d0dfcad9935.svg" alt="「查看原因」" width="92" height="23" align="absmiddle">，按曲名、难度和速度定位问题。修复谱面文件或恢复连接后，点<img src="docs/style/action-d124d2f23169.svg" alt="「重试失败项」" width="107" height="23" align="absmiddle">。已完成的谱面仍可训练。

<details>
<summary><img src="docs/style/expand-3e083fdd27df.svg" alt="旧评级和失败项分别处理" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/grade-old.png"><img src="docs/2.5/grade-old.png" width="620" alt="查看待更新评级"></a><br><br><strong>查看待更新评级</strong>
</p>

<p align="center">
  <a href="docs/2.5/grade-incomplete.png"><img src="docs/2.5/grade-incomplete.png" width="756" alt="检查未完成项"></a><br><br><strong>检查未完成项</strong>
</p>

<p align="center">
  <a href="docs/2.5/grade-reason.png"><img src="docs/2.5/grade-reason.png" width="720" alt="按难度和速度定位失败项"></a><br><br><strong>按难度和速度定位失败项</strong>
</p>

<p align="center">
  <a href="docs/2.5/grade-retry.png"><img src="docs/2.5/grade-retry.png" width="620" alt="重试后检查评级状态"></a><br><br><strong>重试后检查评级状态</strong>
</p>

</details>

### 搜索与排序

到<img src="docs/style/action-999545678b4c.svg" alt="「曲库 → 选下一首」" width="148" height="23" align="absmiddle">。卡片左侧颜色表示键型，右侧表示难度。浏览到对应卡片时，面板从本机谱面目录读取背景，临时缩略图随页面关闭释放。

切换卡片或列表，按 RC、LN、星数、标题、作曲家、谱师、难度名、BPM、时长、长条占比、键型占比、物件数、密度、OD、状态或 ID 排序。底部可选每页 20、40、80、200 张，也可输入页码跳转。

<p align="center">
  <a href="docs/2.5/local-cards.png"><img src="docs/2.5/local-cards.png" width="820" alt="浏览带封面的本地谱面"></a><br><br><strong>浏览带封面的本地谱面</strong>
</p>

<details>
<summary><img src="docs/style/expand-72ce6c3b32c9.svg" alt="浏览曲库和翻页" width="95" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/catalogue.png"><img src="docs/2.5/catalogue.png" width="756" alt="浏览可选谱面"></a><br><br><strong>浏览可选谱面</strong>
</p>

<p align="center">
  <a href="docs/2.5/local-list.png"><img src="docs/2.5/local-list.png" width="748" alt="切换至列表"></a><br><br><strong>切换至列表</strong>
</p>

<p align="center">
  <a href="docs/2.5/page-jump.png"><img src="docs/2.5/page-jump.png" width="756" alt="输入页码跳转"></a><br><br><strong>输入页码跳转</strong>
</p>

</details>

搜索框支持歌名、谱面 ID、谱面链接和组合条件。输入后按回车或点<img src="docs/style/action-f3a2c84e81b2.svg" alt="「搜索」" width="62" height="23" align="absmiddle">。精确查 ID 时在数字前加 `#`。多个条件用空格分隔，带空格的文字用双引号包住。数值可用 `>`、`>=`、`<`、`<=`、`=` 或 `!=` 比较。

| 搜索条件 | 匹配结果 |
| :--- | :--- |
| `mode=mania status=ranked bpm>180` | 超过 180 BPM 的 Ranked 谱 |
| `stars>=5 stars<7 length<3:00` | 5 星到不足 7 星，原曲少于 3 分钟 |
| `cs=4 od>=8 ln<20%` | 4K、OD 至少 8、长条占比低于 20% |
| `mod=DT ratebpm>240` | 加速后超过 240 BPM 的 DT 谱 |
| `artist="Camellia" status=loved ln>=50%` | Camellia 的 Loved 谱，长条占比至少 50% |
| `kind=tech kind=stamina` | 持续负荷较高的 Tech 谱 |
| `diff=="Another"` | 精确匹配难度名 |

多个状态用逗号连接，例如 `status=ranked,loved`。还可用 `mapper`、`source`、`tags`、`id`、`sid`、`notes`、`holds`、`circles`、`hp`、`ar`。

搜标题、状态或 BPM 时，列表也能显示训练范围外的谱，并标出原因。要让 Ranked 参与推荐，先在<img src="docs/style/action-15f9ee474b44.svg" alt="「更新与收录」" width="107" height="23" align="absmiddle">勾选 Ranked，应用筛选并补算。按键型、段位或 Mod 搜索需要对应的评级。找不到目标时，先清除筛选，再查谱面 ID。旧曲库缺 BPM 时点<img src="docs/style/action-0d2550a5e9de.svg" alt="「从 osu!.db 补齐 BPM」" width="178" height="23" align="absmiddle">。

<details>
<summary><img src="docs/style/expand-6d6c81e263e8.svg" alt="搜索谱面和筛选难度" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/search-id.png"><img src="docs/2.5/search-id.png" width="756" alt="用谱面 ID 搜索"></a><br><br><strong>用谱面 ID 搜索</strong>
</p>

<p align="center">
  <a href="docs/2.5/search-example.png"><img src="docs/2.5/search-example.png" width="456" alt="展开可用搜索示例"></a><br><br><strong>展开可用搜索示例</strong>
</p>

<p align="center">
  <a href="docs/2.5/search-syntax.png"><img src="docs/2.5/search-syntax.png" width="748" alt="组合搜索条件"></a><br><br><strong>组合搜索条件</strong>
</p>

</details>

### 收藏、黑名单和导出

收藏保留具体难度，可从<img src="docs/style/action-a57f563a9c34.svg" alt="「收藏」" width="62" height="23" align="absmiddle">重新加入队列。黑名单按歌曲屏蔽全部难度和速度，保留原谱与已有成绩。在<img src="docs/style/action-3c8c72114f5e.svg" alt="「曲库 → 黑名单」" width="133" height="23" align="absmiddle">搜索歌名，点<img src="docs/style/action-48d511c74d54.svg" alt="「移出黑名单」" width="107" height="23" align="absmiddle">即可再次推荐。

<details>
<summary><img src="docs/style/expand-2dd8a7f69f61.svg" alt="收藏、拉黑和恢复" width="108" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/starred.png"><img src="docs/2.5/starred.png" width="756" alt="打开已收藏谱面"></a><br><br><strong>打开已收藏谱面</strong>
</p>

<p align="center">
  <a href="docs/2.5/blocklist.png"><img src="docs/2.5/blocklist.png" width="756" alt="管理黑名单"></a><br><br><strong>管理黑名单</strong>
</p>

<p align="center">
  <a href="docs/2.5/blocked-search.png"><img src="docs/2.5/blocked-search.png" width="756" alt="搜索并恢复已拉黑的谱面"></a><br><br><strong>搜索并恢复已拉黑的谱面</strong>
</p>

</details>

<img src="docs/style/action-7effcd462dcb.svg" alt="「导出歌单」" width="92" height="23" align="absmiddle">保存 CSV。歌单优先列出下一首和队列，再补入符合阶段条件的其他曲目，同曲合并。<img src="docs/style/action-bbd83b4b092d.svg" alt="「更新与收录 → 导出歌单上限」" width="223" height="23" align="absmiddle">设为 0 时保留全部符合条件的曲目。

<img src="docs/style/action-b75a79e08dc2.svg" alt="「导出今日收藏夹」" width="137" height="23" align="absmiddle">和收藏页的<img src="docs/style/action-758c023f0739.svg" alt="「导出收藏夹」" width="107" height="23" align="absmiddle">会读取 `collection.db`，把新列表追加到下载的副本。先退出游戏并备份原文件，再将副本放回游戏目录，文件名保持为 `collection.db`。

<details>
<summary><img src="docs/style/expand-0223f7f28fdd.svg" alt="导出为游戏收藏夹" width="108" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/star-export.png"><img src="docs/2.5/star-export.png" width="580" alt="导出收藏"></a><br><br><strong>导出收藏</strong>
</p>

<p align="center">
  <a href="docs/2.5/save-collection.png"><img src="docs/2.5/save-collection.png" width="580" alt="导出今日收藏夹"></a><br><br><strong>导出今日收藏夹</strong>
</p>

</details>

## 曲包

### 推荐与分类

**联网封面** 默认开启。进入<img src="docs/style/action-4dee64a90dad.svg" alt="「曲库」" width="62" height="23" align="absmiddle">后，面板优先加载当前画面，随后分批补齐所有推荐封面。GitHub 请求失败或超过 5 秒，自动切换到 osu!。

<img src="docs/style/action-fc70ef02f073.svg" alt="「曲库 → 下载曲包」" width="148" height="23" align="absmiddle">和<img src="docs/style/action-731d310219bb.svg" alt="「设置 → 界面与提示」" width="163" height="23" align="absmiddle">共用这个开关。面板会记住选择。关闭后停止下载，再次开启只补缺图。

先选键数和分类，点系列看各卷。展开系列后，按段位、Jack、Tech、Speed、Stream、LN、Stamina 和其他分组。组内按当前键数的最高星数从高到低排列。比如练 Chordjack 可以打开 Flashnia，练高难度 Jack 可看 Impossible Jack。

本版目录按谱集 ID 去重后有 **6,604 个谱集**，共 **77,993 个难度**。各键数的目录可能收录同一谱集。下载内容以来源站当前提供的版本为准。

<p align="center">
  <a href="docs/2.5/collections.png"><img src="docs/2.5/collections.png" width="820" alt="预设曲包列表和联网封面开关"></a><br><br><strong>预设曲包列表和联网封面开关</strong>
</p>

<details>
<summary><img src="docs/style/expand-f468044235f0.svg" alt="从预设曲包中找到专项练习" width="160" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/series-list.png"><img src="docs/2.5/series-list.png" width="756" alt="按类别展开精选系列"></a><br><br><strong>按类别展开精选系列</strong>
</p>

<p align="center">
  <a href="docs/2.5/flashnia.png"><img src="docs/2.5/flashnia.png" width="756" alt="查看 Flashnia 各卷"></a><br><br><strong>查看 Flashnia 各卷</strong>
</p>

<p align="center">
  <a href="docs/2.5/seven-course.png"><img src="docs/2.5/seven-course.png" width="756" alt="浏览 7K 段位练习"></a><br><br><strong>浏览 7K 段位练习</strong>
</p>

<p align="center">
  <a href="docs/2.5/seven-jack.png"><img src="docs/2.5/seven-jack.png" width="756" alt="浏览 7K Jack 专项"></a><br><br><strong>浏览 7K Jack 专项</strong>
</p>

</details>

- **练习包目录** 可按标题、作者、状态和键型查找，按最高星数、游玩量、收藏量、难度数或 ID 排序。勾选<img src="docs/style/action-c071f7eb5a79.svg" alt="「仅看缺少」" width="92" height="23" align="absmiddle">便于补齐曲库。
- **官方编号包** 选期号后，可只加入当前键数缺少的谱集。官网整包包含该期全部键数。
- **Loved 和作者推荐** 可查看精选、原帖及作者发布的整包。需要最新列表时用<img src="docs/style/action-8ba7b9dd20f0.svg" alt="「更新官网目录」" width="122" height="23" align="absmiddle">或<img src="docs/style/action-ef2a19b6649f.svg" alt="「联网搜索」" width="92" height="23" align="absmiddle">。部分官网榜单需要 API 授权。
- **试听** 选择本机曲库中的音频，也可手动打开音频文件。

<details>
<summary><img src="docs/style/expand-3d0307310393.svg" alt="从推荐帖、Loved和整包进入" width="171" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/pack-threads.png"><img src="docs/2.5/pack-threads.png" width="756" alt="打开练习包来源"></a><br><br><strong>打开练习包来源</strong>
</p>

<p align="center">
  <a href="docs/2.5/loved-list.png"><img src="docs/2.5/loved-list.png" width="756" alt="按键数寻找 Loved 谱"></a><br><br><strong>按键数寻找 Loved 谱</strong>
</p>

<p align="center">
  <a href="docs/2.5/whole-pack.png"><img src="docs/2.5/whole-pack.png" width="756" alt="查看官方整包"></a><br><br><strong>查看官方整包</strong>
</p>

<p align="center">
  <a href="docs/2.5/local-audition.png"><img src="docs/2.5/local-audition.png" width="756" alt="查看当前试听项"></a><br><br><strong>查看当前试听项</strong>
</p>

<p align="center">
  <a href="docs/2.5/pack-experimental.png"><img src="docs/2.5/pack-experimental.png" width="460" alt="多键数曲包的适用范围"></a><br><br><strong>多键数曲包的适用范围</strong>
</p>

</details>

### 连续安装

1. 打开 **PulseBridge.exe**。检查它关联的游戏目录，尤其是装有多份 osu! 时。
2. 勾选单卷、加入缺少的卷，或点<img src="docs/style/action-8e29dceb309a.svg" alt="「加入全部缺包」" width="122" height="23" align="absmiddle">。打开<img src="docs/style/action-0af476229880.svg" alt="「待下载」" width="77" height="23" align="absmiddle">确认清单，再点<img src="docs/style/action-edad453413bf.svg" alt="「连续下载并安装」" width="137" height="23" align="absmiddle">。
3. PulseBridge 依次下载、校验谱集 ID 与键数，安装到游戏的 `Songs`。在队列查看当前进度、完成数和失败原因。
4. 回到 osu! 选歌页刷新曲库，等游戏识别新谱。然后在 Coach 的<img src="docs/style/action-15f9ee474b44.svg" alt="「更新与收录」" width="107" height="23" align="absmiddle">读取新索引，补算新增难度。

默认从 Sayobot 下载。确认镜像缺少来源时才转到官网。官网要求登录时按提示进入官网。网络中断可重试当前包或只重试失败项。

<p align="center">
  <a href="docs/2.5/install-progress.png"><img src="docs/2.5/install-progress.png" width="820" alt="查看逐包下载进度"></a><br><br><strong>查看逐包下载进度</strong>
</p>

<details>
<summary><img src="docs/style/expand-801074ee9fa9.svg" alt="选择分卷并查看进度" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/pack-queue.png"><img src="docs/2.5/pack-queue.png" width="756" alt="核对待下载项目"></a><br><br><strong>核对待下载项目</strong>
</p>

<p align="center">
  <a href="docs/2.5/install-select.png"><img src="docs/2.5/install-select.png" width="756" alt="展开曲包批量操作"></a><br><br><strong>展开曲包批量操作</strong>
</p>

<p align="center">
  <a href="docs/2.5/install-save.png"><img src="docs/2.5/install-save.png" width="756" alt="选择待安装曲包"></a><br><br><strong>选择待安装曲包</strong>
</p>

</details>

<img src="docs/style/action-2522e34caf83.svg" alt="「本包后暂停」" width="107" height="23" align="absmiddle">让当前任务先完成。也可以取消单包、停止队列或继续。关闭网页后让 PulseBridge 保持运行，重新打开面板查看进度。

分享列表时可复制已选链接，或保存 JSON 清单。要统计缺谱时导出 CSV。

**补充清单**　[1K Dan Course 分曲](docs/practice/1K-Dan-Course.json)　[1K World Cup 赛事包](docs/practice/1K-World-Cup.json)　[2K 分档与综合练习](docs/practice/2K-Practice.json)

三份清单共 30 个谱集、119 个难度，含 [1K Dan Course 原曲](https://osu.ppy.sh/beatmapsets/2239699)、[One Key World Cup](https://osu.ppy.sh/beatmapsets/2573337) 和 [2K Extra~Zeta](https://osu.ppy.sh/beatmapsets/2019420)。保存所需的 JSON 文件即可导入。

在<img src="docs/style/action-a99ec699e738.svg" alt="「下载曲包 → 目录管理 → 导入清单」" width="264" height="23" align="absmiddle">选择 JSON 文件。核对键数和谱集后点<img src="docs/style/action-8e29dceb309a.svg" alt="「加入全部缺包」" width="122" height="23" align="absmiddle">。待下载列表按键数保存，浏览其他键数的曲包会保留原计划。

<details>
<summary><img src="docs/style/expand-a664ad669a08.svg" alt="暂停、关页和恢复队列" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/install-paused-before-close.png"><img src="docs/2.5/install-paused-before-close.png" width="756" alt="暂停安装队列"></a><br><br><strong>暂停安装队列</strong>
</p>

<p align="center">
  <a href="docs/2.5/install-paused-after-close.png"><img src="docs/2.5/install-paused-after-close.png" width="756" alt="重开页面核对暂停项"></a><br><br><strong>重开页面核对暂停项</strong>
</p>

<p align="center">
  <a href="docs/2.5/install-continued.png"><img src="docs/2.5/install-continued.png" width="756" alt="继续未完成的任务"></a><br><br><strong>继续未完成的任务</strong>
</p>

<p align="center">
  <a href="docs/2.5/install-finished-after-reload.png"><img src="docs/2.5/install-finished-after-reload.png" width="756" alt="检查已安装项目和剩余队列"></a><br><br><strong>检查已安装项目和剩余队列</strong>
</p>

</details>

## 倍速练习

### 整曲

<img src="docs/style/action-d0da87052d8a.svg" alt="「曲库 → 倍速练习」" width="148" height="23" align="absmiddle">集中管理默认倍速、保持音高和谱面选择。首次默认制作整曲，倍速为 1.10×，可勾选<img src="docs/style/action-5d0938e871f4.svg" alt="「保持音高」" width="92" height="23" align="absmiddle">。打开 PulseBridge，选中谱面，点预设倍速或输入目标 BPM，再点<img src="docs/style/action-dde236f5b70a.svg" alt="「生成并安装」" width="107" height="23" align="absmiddle">。用本机已有且有权使用的音频制作练习谱，原谱保留。

- 倍速范围为 0.50× 至 2.00×，加减按钮每次调整 0.05×。变 BPM 谱按主 BPM 换算。
- 设置默认倍速后，在 osu! 选歌页按 `Ctrl + Alt + G` 或点快捷菜单的<img src="docs/style/action-b380754503ce.svg" alt="「生成倍速谱」" width="107" height="23" align="absmiddle">，对当前难度应用已保存的参数。

<p align="center">
  <a href="docs/2.5/rate-open.png"><img src="docs/2.5/rate-open.png" width="700" alt="选定原谱和倍速"></a><br><br><strong>选定原谱和倍速</strong>
</p>

<details>
<summary><img src="docs/style/expand-1fa1eb6ae3c9.svg" alt="从当前选曲生成练习谱" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/rate-main.png"><img src="docs/2.5/rate-main.png" width="456" alt="进入倍速练习"></a><br><br><strong>进入倍速练习</strong>
</p>

<p align="center">
  <a href="docs/2.5/install-whole.png"><img src="docs/2.5/install-whole.png" width="700" alt="通过 PulseBridge 生成整曲"></a><br><br><strong>通过 PulseBridge 生成整曲</strong>
</p>

<p align="center">
  <a href="docs/2.5/install-rate-saved.png"><img src="docs/2.5/install-rate-saved.png" width="700" alt="检查练习谱安装结果"></a><br><br><strong>检查练习谱安装结果</strong>
</p>

</details>

### 片段和分档

| 练习目标 | 操作 |
| :--- | :--- |
| 重复一段难点 | 勾选<img src="docs/style/action-7d109e8d0a78.svg" alt="「片段练习」" width="92" height="23" align="absmiddle">，填起止秒数，长度 1 至 120 秒，重复 1 至 5 次 |
| 从慢速逐渐加速 | 勾选<img src="docs/style/action-d7bea0fc348a.svg" alt="「分档练习」" width="92" height="23" align="absmiddle">，设起始和结束倍速及每档变化。单次最多 16 档 |
| 反复练同一段并逐档提速 | 同时勾选两项，核对片段和倍速列表再生成 |

<details>
<summary><img src="docs/style/expand-0c217aa6ba0e.svg" alt="片段、循环和分档" width="108" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/rate-section.png"><img src="docs/2.5/rate-section.png" width="635" alt="设定片段起止和循环次数"></a><br><br><strong>设定片段起止和循环次数</strong>
</p>

<p align="center">
  <a href="docs/2.5/rate-ladder.png"><img src="docs/2.5/rate-ladder.png" width="519" alt="设定分档练习"></a><br><br><strong>设定分档练习</strong>
</p>

</details>

读取失败时先核对助手连接，再点<img src="docs/style/action-8363310ac5bd.svg" alt="「重新读取」" width="92" height="23" align="absmiddle">。手动选音频时，文件名要与原谱记录一致。处理过程中可以取消生成。页面显示<img src="docs/style/action-0ee6d5fee156.svg" alt="「已另存为」" width="92" height="23" align="absmiddle">时，将生成的 `.osz` 导入 osu!。

<details>
<summary><img src="docs/style/expand-59080d87ddbe.svg" alt="取消、重试和保存练习包" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/rate-read-error.png"><img src="docs/2.5/rate-read-error.png" width="700" alt="查看练习谱读取错误"></a><br><br><strong>查看练习谱读取错误</strong>
</p>

<p align="center">
  <a href="docs/2.5/rate-recovered.png"><img src="docs/2.5/rate-recovered.png" width="700" alt="重新读取后继续生成"></a><br><br><strong>重新读取后继续生成</strong>
</p>

<p align="center">
  <a href="docs/2.5/rate-cancelled.png"><img src="docs/2.5/rate-cancelled.png" width="700" alt="取消生成任务"></a><br><br><strong>取消生成任务</strong>
</p>

<p align="center">
  <a href="docs/2.5/rate-osz.png"><img src="docs/2.5/rate-osz.png" width="700" alt="生成 1.25× 练习包"></a><br><br><strong>生成 1.25× 练习包</strong>
</p>

</details>

## 成绩

### 当日成绩

在<img src="docs/style/action-400174171d55.svg" alt="「当日概览」" width="92" height="23" align="absmiddle">选择日期。点逐局记录打开详情，点<img src="docs/style/action-e18344d7dc5d.svg" alt="「趋势」" width="62" height="23" align="absmiddle">进入同一谱面版本的历史。曲内与结算按相同计分模式处理 Miss 和长条。在 osu!stable 中，普通计分每根长条计一次，MAX 和 300 对 ACC 的贡献相同。Score V2 分开计长条头尾，MAX 按 305 分计，普通 300 按 300 分计。分轨归属要结合实际按键、谱面与判定推算。

| 指标 | 读数含义 |
| :--- | :--- |
| 段位分 | 衡量本局表现。右侧是分数对应档位，例如 14.21 对应 δ- |
| Etterna | 比较不同谱面的表现。4K 可看段位分和 Etterna，6K、7K 可看 Etterna |
| 偏移 | 负数为早，正数为晚。对比各轨均值，定位偏早或偏晚的轨道 |
| 标准差 | 偏移的分散程度。同类谱面中，数值越小表示时机越稳定 |
| 彩率 | MAX 判定占比。普通计分下，ACC 同为 100% 的两局仍可能有不同的彩率 |

只有符合训练范围的成绩才会加入当天记录。范围外的谱面也可能显示曲后总结。中途主动退出会回到选歌。开启<img src="docs/style/action-408f9fb61364.svg" alt="「记录失败局」" width="107" height="23" align="absmiddle">后，游戏判定失败且已产生至少 30 个判定的局可以入表。失败局不推进阶段，启用自动升降档时会降低正式训练的难度。

<p align="center">
  <a href="docs/2.5/one-result.png"><img src="docs/2.5/one-result.png" width="542" alt="查看单局详情"></a><br><br><strong>查看单局详情</strong>
</p>

<details>
<summary><img src="docs/style/expand-57221544d657.svg" alt="从当日概览查看一局" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/daily-trends.png"><img src="docs/2.5/daily-trends.png" width="483" alt="选择训练日期"></a><br><br><strong>选择训练日期</strong>
</p>

<p align="center">
  <a href="docs/2.5/session-list.png"><img src="docs/2.5/session-list.png" width="699" alt="查看当天逐局记录"></a><br><br><strong>查看当天逐局记录</strong>
</p>

</details>

当天曲线选<img src="docs/style/action-f816f75d0110.svg" alt="「逐曲」" width="62" height="23" align="absmiddle">时，每局一个点。选键型看对应折线，点单个点看详情。切到<img src="docs/style/action-f8ae07ce6afa.svg" alt="「整体」" width="62" height="23" align="absmiddle">或用加减按钮调整每组局数，点组内数据展开。可对比谱面难度、段位分、Etterna、ACC、彩率和偏移。

<details>
<summary><img src="docs/style/expand-c9c12403fcfc.svg" alt="按曲和按日查看变化" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/one-day.png"><img src="docs/2.5/one-day.png" width="756" alt="逐曲查看当日变化"></a><br><br><strong>逐曲查看当日变化</strong>
</p>

<p align="center">
  <a href="docs/2.5/score-compare.png"><img src="docs/2.5/score-compare.png" width="756" alt="对比不同日期的 Etterna 成绩"></a><br><br><strong>对比不同日期的 Etterna 成绩</strong>
</p>

</details>

### 进步与训练状态

- **能力档案**　用雷达图对照各键型，点表格任意一行切换成长曲线。段位分纵轴默认 0 至 19，<img src="docs/style/action-4d4214fac369.svg" alt="「放大」" width="62" height="23" align="absmiddle">查看局部变化，<img src="docs/style/action-1d1ce6195787.svg" alt="「还原」" width="62" height="23" align="absmiddle">恢复固定范围。可按天、逐曲查看，也可按已识别的细分键型和覆盖率筛选。
- **状态**　将当天表现与此前 30 天比较。优先看同键型下的跨谱成绩，样本不足时参考同档 ACC。前后半程对比可查看 Miss、偏移、标准差和峰值 KPS 的变化。可比较的成绩足够时，面板自动标出相对弱项和近期回落。
- **报告**　查看训练天数、总键数、时长、加权 ACC 和每日趋势。调节目标 ACC 查看各键型达标局数、最高档位和个人突破，支持与上期比较。

选择当天、近 7 天、近 30 天、近 90 天或全部历史。导出按钮按当前视图保存 CSV，已存成绩可在游戏关闭后查看和导出。

<p align="center">
  <a href="docs/2.5/log-skills.png"><img src="docs/2.5/log-skills.png" width="820" alt="选择键型查看成长"></a><br><br><strong>选择键型查看成长</strong>
</p>

<details>
<summary><img src="docs/style/expand-7d5e60eaad6a.svg" alt="键型成长、状态和阶段报告" width="160" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/log-form.png"><img src="docs/2.5/log-form.png" width="456" alt="查看近期状态"></a><br><br><strong>查看近期状态</strong>
</p>

<p align="center">
  <a href="docs/2.5/log-report.png"><img src="docs/2.5/log-report.png" width="456" alt="汇总最近七天"></a><br><br><strong>汇总最近七天</strong>
</p>

</details>

### 单曲和长条

<img src="docs/style/action-48d28b343bb2.svg" alt="「单曲」" width="62" height="23" align="absmiddle">按谱面版本和速度拆开记录。切换分数、准确率、Miss、峰值 KPS、平均偏移或标准差，对比最佳、最近和上次结果。

<img src="docs/style/action-1ca4276967c4.svg" alt="「长条」" width="62" height="23" align="absmiddle">包含带长条的完整 RC 混合谱。先看长条总数和有头尾记录的局数，再按轨道、长度和歌曲查看起按、松开、早晚分布与重按。长条数量来自谱面，具体按下和松开时机来自逐键记录。旧成绩缺少时机数据时，可连接本机回放补齐。

<details>
<summary><img src="docs/style/expand-6f6805c09e2e.svg" alt="单曲和长条头尾" width="95" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/log-song.png"><img src="docs/2.5/log-song.png" width="683" alt="查看同一难度的 DT 历史"></a><br><br><strong>查看同一难度的 DT 历史</strong>
</p>

<p align="center">
  <a href="docs/2.5/log-holds.png"><img src="docs/2.5/log-holds.png" width="456" alt="对比长条起按和松开"></a><br><br><strong>对比长条起按和松开</strong>
</p>

<p align="center">
  <a href="docs/2.5/ln-samples.png"><img src="docs/2.5/ln-samples.png" width="756" alt="混合谱的有效头尾样本"></a><br><br><strong>混合谱的有效头尾样本</strong>
</p>

</details>

### 段位分曲

在<img src="docs/style/action-6a63b1a5cc32.svg" alt="「成绩 → 单曲」" width="118" height="23" align="absmiddle">展开<img src="docs/style/action-b9b8fc65ace9.svg" alt="「段位分曲」" width="92" height="23" align="absmiddle">。当前识别 **4K Dan ~ REFORM ~** 和 **4K LN Dan Courses v2** 的 Marathon 难度。

1. 选择本机已收录的段位，自动分曲或指定 2 至 12 首，点<img src="docs/style/action-0e6ee82b79ef.svg" alt="「读取分曲」" width="92" height="23" align="absmiddle">。
2. 核对曲名、分界和键型，设定目标 ACC，点<img src="docs/style/action-54a7e8fee07d.svg" alt="「保存挑战」" width="92" height="23" align="absmiddle">。
3. 选择 Mod 和挑战记录，查看单曲 ACC、累计 ACC、剩余所需 ACC、优先练习项和历史走势。也能输入分界处的累计 ACC，按各曲判定数反算单曲 ACC。
4. 预测取最近 10 次挑战，每首至少有 3 次可用结果。点<img src="docs/style/action-35e398393f6f.svg" alt="「设为今日目标」" width="122" height="23" align="absmiddle">把分曲表现用于训练。

<details>
<summary><img src="docs/style/expand-d6eb6d6de2a1.svg" alt="查看段位挑战并补录分曲" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/course-log.png"><img src="docs/2.5/course-log.png" width="456" alt="查看段位挑战记录"></a><br><br><strong>查看段位挑战记录</strong>
</p>

<p align="center">
  <a href="docs/2.5/course-acc.png"><img src="docs/2.5/course-acc.png" width="756" alt="展开分曲 ACC"></a><br><br><strong>展开分曲 ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5/course-edit.png"><img src="docs/2.5/course-edit.png" width="456" alt="用累计 ACC 补录分曲成绩"></a><br><br><strong>用累计 ACC 补录分曲成绩</strong>
</p>

</details>

### 游戏回放与补录

回放、观战和 Auto 不计入本人训练。在 osu! 里播放回放。匹配到当前播放的 `.osr` 后，叠加层按回放时间显示分轨 ACC、偏移和 KPS。快进、回退时根据新位置取数。匹配不到文件时只显示 tosu 能提供的汇总数据，观看者的按键和训练记录保持独立。

<img src="docs/style/action-d8eb4c800491.svg" alt="「成绩 → 成绩补录」" width="148" height="23" align="absmiddle">可以用 PulseBridge 读取本机记录，也可选择 `Data/r` 或导入单个 `.osr`。点<img src="docs/style/action-269afafb870f.svg" alt="「找回漏记」" width="92" height="23" align="absmiddle">核对并勾选缺少的成绩，点<img src="docs/style/action-a3ce0885f94a.svg" alt="「补录勾选」" width="92" height="23" align="absmiddle">后计入自由练习。已有记录需要分轨数据时点<img src="docs/style/action-9ddacc505eb2.svg" alt="「补齐偏移」" width="92" height="23" align="absmiddle">。

<details>
<summary><img src="docs/style/expand-b912a3f0dc70.svg" alt="在游戏里查看回放并补录成绩" width="173" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/sample-4k-replay.png"><img src="docs/2.5/sample-4k-replay.png" width="480" alt="回放时的分轨数据"></a><br><br><strong>回放时的分轨数据</strong>
</p>

<p align="center">
  <a href="docs/2.5/replay-import.png"><img src="docs/2.5/replay-import.png" width="756" alt="导入本地回放数据"></a><br><br><strong>导入本地回放数据</strong>
</p>

<p align="center">
  <a href="docs/2.5/imported.png"><img src="docs/2.5/imported.png" width="756" alt="核对已匹配的回放"></a><br><br><strong>核对已匹配的回放</strong>
</p>

<p align="center">
  <a href="docs/2.5/recover-check.png"><img src="docs/2.5/recover-check.png" width="580" alt="勾选要补回的成绩"></a><br><br><strong>勾选要补回的成绩</strong>
</p>

<p align="center">
  <a href="docs/2.5/restored-row.png"><img src="docs/2.5/restored-row.png" width="756" alt="在逐局记录中检查补回结果"></a><br><br><strong>在逐局记录中检查补回结果</strong>
</p>

</details>

## 快捷键

所有默认组合都按住 **Ctrl + Alt**。游戏全局快捷键需要启动 **PulseBridge.exe** 并保留面板标签页。只用网页时，先点击面板空白处，让焦点离开输入框。

| Ctrl + Alt + 键 | 操作 | 使用时机 |
| :--- | :--- | :--- |
| <kbd>C</kbd> / <kbd>T</kbd> | 复制推荐谱面 ID / 复制歌名 | 在游戏里粘贴搜索。缺少 ID 时用歌名 |
| <kbd>N</kbd> / <kbd>B</kbd> | 换一首 / 撤销换歌 | 结束目标后 N 可加练三首 |
| <kbd>+</kbd> / <kbd>-</kbd> | 升档 / 降档 | 主键盘和小键盘都支持 |
| <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> | 选 Jack / Stream / Speed | 从当前范围换一张 |
| <kbd>4</kbd> / <kbd>5</kbd> / <kbd>6</kbd> | 选 Tech / Stamina / LN | 单次指定下一首 |
| <kbd>R</kbd> | 切换训练类型 | RC 和 LN → 只练 RC → 只练 LN |
| <kbd>F</kbd> | 自由练习 / 返回计划 | 保留成绩，暂停调档 |
| <kbd>D</kbd> | 收藏或取消 | 对当前选中的难度操作 |
| <kbd>L</kbd> | 拉黑或恢复歌曲 | 选歌时操作当前歌曲，完曲后 5 秒内操作刚打完的歌 |
| <kbd>G</kbd> | 生成整曲倍速练习谱 | 采用<img src="docs/style/action-d0da87052d8a.svg" alt="「曲库 → 倍速练习」" width="148" height="23" align="absmiddle">保存的参数 |
| <kbd>J</kbd> | 练上局同类 / 结束专项 | 先打开教练选项中的专项练习 |
| <kbd>H</kbd> | 展开或收起快捷菜单 | 选歌时切换菜单显示 |
| <kbd>P</kbd> | 打开训练面板 | 快速回到设置和曲库 |
| <kbd>X</kbd> | 结束训练 | 当天记录保留 |

在<img src="docs/style/action-3aa98440c895.svg" alt="「设置 → 训练快捷键」" width="163" height="23" align="absmiddle">打开<img src="docs/style/action-92f75c628800.svg" alt="「启用训练快捷键」" width="137" height="23" align="absmiddle">，选中可编辑的键位，直接按新字母或数字。可以恢复默认键位。打开<img src="docs/style/action-69aabc81c843.svg" alt="「完曲后自动复制下一首 ID」" width="202" height="23" align="absmiddle">，正式训练完成一局并选出有 ID 的新谱后，助手会更新剪贴板。

<p align="center">
  <a href="docs/2.5/menu-window.png"><img src="docs/2.5/menu-window.png" width="600" alt="在独立窗口操作菜单"></a><br><br><strong>在独立窗口操作菜单</strong>
</p>

<details>
<summary><img src="docs/style/expand-50fed81d569f.svg" alt="打开快捷键和独立菜单" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/key-config.png"><img src="docs/2.5/key-config.png" width="456" alt="配置游戏内快捷键"></a><br><br><strong>配置游戏内快捷键</strong>
</p>

<p align="center">
  <a href="docs/2.5/keys-in-panel.png"><img src="docs/2.5/keys-in-panel.png" width="456" alt="查看面板快捷键"></a><br><br><strong>查看面板快捷键</strong>
</p>

<p align="center">
  <a href="docs/2.5/bridge-tray.png"><img src="docs/2.5/bridge-tray.png" width="221" alt="PulseBridge 托盘菜单"></a><br><br><strong>PulseBridge 托盘菜单</strong>
</p>

</details>

### 可点击的 tosu 菜单

1. 在 tosu 的游戏内布局中添加 **Coach Pulse Menu**。
2. 在 osu! 选歌页按 `Ctrl + Shift + Space` 进入布局编辑。如果改过按键，使用自己设置的快捷键。
3. 在原版 tosu 4.27 中右击菜单卡片，选择 **interact**。在打开的交互窗口中点操作名称即可换歌、调档或进入自由练习。点收起按钮可缩成把手。

菜单操作直接连接训练面板。系统快捷键和本机文件操作由 PulseBridge 提供。

<img src="docs/style/action-fa5dd2004183.svg" alt="「设置 → 训练快捷键 → 打开独立菜单」" width="279" height="23" align="absmiddle">可以把菜单留在另一个窗口。也可复制独立菜单网址，在同一台电脑上打开。

<details>
<summary><img src="docs/style/expand-86a41265f831.svg" alt="从布局编辑器打开交互窗口，收起菜单和调整位置" width="290" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/menu-tosu.png"><img src="docs/2.5/menu-tosu.png" width="756" alt="右击原版 tosu 菜单，选择 interact"></a><br><br><strong>右击原版 tosu 菜单，选择 interact</strong>
</p>

<p align="center">
  <a href="docs/2.5/menu-handle.png"><img src="docs/2.5/menu-handle.png" width="172" alt="点击收起后的菜单把手"></a><br><br><strong>点击收起后的菜单把手</strong>
</p>

<p align="center">
  <a href="docs/2.5/menu-adjusted.png"><img src="docs/2.5/menu-adjusted.png" width="756" alt="调整菜单位置和大小"></a><br><br><strong>调整菜单位置和大小</strong>
</p>

</details>

## 设置

### 打歌与结算

轨道从左到右依次编号。4K 使用 K1、K2、K3、K4，多键数沿用到 K10。旁边的字母表示实际键位。

<img src="docs/style/action-7734dae27463.svg" alt="「打歌时显示面板」" width="137" height="23" align="absmiddle">和<img src="docs/style/action-88fcc0d7114d.svg" alt="「曲后总结」" width="92" height="23" align="absmiddle">可分别开关。关闭打歌面板时停用实时分轨计算。只关闭曲后总结时，曲内照常显示，结算记录和下一首推荐延后 5 秒处理。

| 打歌样式 | 显示内容 |
| :--- | :--- |
| 总 KPS | 上方为最近几次有效偏移的均值，默认 4 次，可设 1 至 64 次。下方为最近一秒按键次数 |
| 分轨 KPS | 每轨单列偏移和按键次数。总 KPS 等于各轨 KPS 之和，空白段连按也计数 |
| 分轨 ACC | 选择本局、近 10 秒或近 10 键。用<img src="docs/style/action-6f3fcb334362.svg" alt="「本局」" width="62" height="23" align="absmiddle">对照整曲结算，其他两项适合看局部变化 |

<img src="docs/style/action-0fcc8d10dfc4.svg" alt="「实时 KPS」" width="98" height="23" align="absmiddle">和<img src="docs/style/action-ee81a99eeb94.svg" alt="「实时平均偏移」" width="122" height="23" align="absmiddle">可分别开关。开启<img src="docs/style/action-0fcc8d10dfc4.svg" alt="「实时 KPS」" width="98" height="23" align="absmiddle">并连接 PulseBridge 后，面板读取实际按下次数。按住一个长条只计一次按下。负偏移表示打<img src="docs/style/early.svg" alt="早" width="35" height="24" align="absmiddle">，正偏移表示打<img src="docs/style/late.svg" alt="晚" width="35" height="24" align="absmiddle">。

**ACC 配色**　准确率在下列色标之间连续渐变。

![60% 黑 / 70% 红 / 80% 橙 / 90% 黄 / 94% 黄绿 / 96% 绿 / 99% 青绿 / 99.99% 青](docs/style/acc.svg)

**100%**　全 MAX 显示 <img src="docs/style/prism.svg" alt="彩色块" width="64" height="24" align="absmiddle">，含普通 300 显示 <img src="docs/style/gold.svg" alt="金色块" width="64" height="24" align="absmiddle">。<img src="docs/style/almost-perfect.svg" alt="99.99%" width="71" height="24" align="absmiddle"> 仍显示数值。

在<img src="docs/style/action-cd6c44d08039.svg" alt="「设置 → 打歌与结算 → ACC 配色」" width="255" height="23" align="absmiddle">调整 8 个百分比的颜色，相邻颜色连续渐变。100% 的普通 300 色块和全 MAX 渐变可分别设置。保存后，打歌、结算和回放同步使用新配色。

<p align="center">
  <a href="docs/2.5/acc-settings.png"><img src="docs/2.5/acc-settings.png" width="534" alt="ACC 渐变与两种满分色块"></a><br><br><strong>ACC 渐变与两种满分色块</strong>
</p>

**KPS 配色**　4K 单轨超过 <img src="docs/style/to-rainbow.svg" alt="16 CPS" width="68" height="24" align="absmiddle"> 开始转彩，<img src="docs/style/spectrum.svg" alt="18 CPS" width="68" height="24" align="absmiddle"> 全彩，<img src="docs/style/glow.svg" alt="20 CPS" width="68" height="24" align="absmiddle"> 发光。总 KPS 对应 48、54、60。调整<img src="docs/style/action-041149351022.svg" alt="「单键发光阈值」" width="122" height="23" align="absmiddle">会按比例移动全部色阶。

![1–6 白 / 7–8 绿 / 9–10 青 / 11–12 蓝 / 13–14 红 / 15–16 金 / 17 转彩 / 18–19 全彩 / 20+ 发光](docs/style/kps.svg)

**键型配色**　<img src="docs/style/Jack.svg" alt="Jack" width="52" height="24" align="absmiddle"> <img src="docs/style/Stream.svg" alt="Stream" width="72" height="24" align="absmiddle"> <img src="docs/style/Speed.svg" alt="Speed" width="67" height="24" align="absmiddle"> <img src="docs/style/Tech.svg" alt="Tech" width="55" height="24" align="absmiddle"> <img src="docs/style/Stamina.svg" alt="Stamina" width="82" height="24" align="absmiddle"> <img src="docs/style/LN.svg" alt="LN" width="40" height="24" align="absmiddle">

<img src="docs/style/action-b368201fced4.svg" alt="「键型配色」" width="92" height="23" align="absmiddle">可修改每种键型的颜色。<img src="docs/style/action-2f56a56c9696.svg" alt="「KPS 配色」" width="98" height="23" align="absmiddle">可调整常规色阶和彩虹渐变。每组都能单独恢复默认。

<details>
<summary><img src="docs/style/expand-e83f53286b6a.svg" alt="打歌开关和数值配色" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/display.png"><img src="docs/2.5/display.png" width="756" alt="调整游戏内显示"></a><br><br><strong>调整游戏内显示</strong>
</p>

<p align="center">
  <a href="docs/2.5/kind-colors.png"><img src="docs/2.5/kind-colors.png" width="534" alt="自定义键型颜色"></a><br><br><strong>自定义键型颜色</strong>
</p>

<p align="center">
  <a href="docs/2.5/cps-adjust.png"><img src="docs/2.5/cps-adjust.png" width="756" alt="设定变色上限"></a><br><br><strong>设定变色上限</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-total.png"><img src="docs/2.5/sample-total.png" width="480" alt="总偏移与总 KPS"></a><br><br><strong>总偏移与总 KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-acc.png"><img src="docs/2.5/sample-4k-acc.png" width="480" alt="4K 分轨 ACC"></a><br><br><strong>4K 分轨 ACC</strong>
</p>

</details>

### 结算样式

<p align="center">
  <a href="docs/2.5/sample-4k-compare.png"><img src="docs/2.5/sample-4k-compare.png" width="480" alt="分轨打击偏移"></a><br><br><strong>分轨打击偏移</strong>
</p>

| 结算样式 | 显示内容 |
| :--- | :--- |
| 综合成绩 | 平均偏移、标准差、ACC 和评分 |
| 分轨对比 | 各轨打击偏早或偏晚 |
| 判定分布 | MAX、300、200、100、50 和 Miss |
| 分轨平均 KPS | 整曲各轨的平均速度 |
| 分轨平均 ACC | 各轨整曲准确率 |
| 综合详情 | 总体表现、分轨明细和判定统计 |

<details>
<summary><img src="docs/style/expand-f4740cc8f71e.svg" alt="六种结算样式" width="82" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/results-picker.png"><img src="docs/2.5/results-picker.png" width="513" alt="切换结算样式"></a><br><br><strong>切换结算样式</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-summary.png"><img src="docs/2.5/sample-4k-summary.png" width="480" alt="结算概览"></a><br><br><strong>结算概览</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-judges.png"><img src="docs/2.5/sample-4k-judges.png" width="480" alt="各判定次数"></a><br><br><strong>各判定次数</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-fingerkps.png"><img src="docs/2.5/sample-4k-fingerkps.png" width="480" alt="分轨平均 KPS"></a><br><br><strong>分轨平均 KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-fingeracc.png"><img src="docs/2.5/sample-4k-fingeracc.png" width="480" alt="分轨平均 ACC"></a><br><br><strong>分轨平均 ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-all.png"><img src="docs/2.5/sample-4k-all.png" width="480" alt="完整数据卡"></a><br><br><strong>完整数据卡</strong>
</p>

</details>

### 多键数布局

5K 起可选单排或上下交错。7K 默认单排，交错时上排为 K2、K4、K6，下排为 K1、K3、K5、K7。8K 至 10K 默认交错。不同排列可以保存各自的分轨布局。

| 键数 | 1K–4K | 5K | 6K | 7K | 8K | 9K | 10K |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 单键发光阈值（CPS） | 20 | 19 | 18 | 16 | 14 | 12 | 10 |

<details>
<summary><img src="docs/style/expand-223fd849e51c.svg" alt="多键数排列和分轨数据" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/sample-7k-lanes.png"><img src="docs/2.5/sample-7k-lanes.png" width="480" alt="7K 单排"></a><br><br><strong>7K 单排</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-7k-stagger.png"><img src="docs/2.5/sample-7k-stagger.png" width="480" alt="7K 上下错排"></a><br><br><strong>7K 上下错排</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-7k-acc.png"><img src="docs/2.5/sample-7k-acc.png" width="480" alt="7K 即时准确率"></a><br><br><strong>7K 即时准确率</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-7k-all.png"><img src="docs/2.5/sample-7k-all.png" width="480" alt="7K 完整结算"></a><br><br><strong>7K 完整结算</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-7k-replay.png"><img src="docs/2.5/sample-7k-replay.png" width="480" alt="7K 回放"></a><br><br><strong>7K 回放</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-10k-lanes.png"><img src="docs/2.5/sample-10k-lanes.png" width="480" alt="10K 单排"></a><br><br><strong>10K 单排</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-10k-stagger.png"><img src="docs/2.5/sample-10k-stagger.png" width="480" alt="10K 上下错排"></a><br><br><strong>10K 上下错排</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-10k-acc.png"><img src="docs/2.5/sample-10k-acc.png" width="480" alt="10K 即时准确率"></a><br><br><strong>10K 即时准确率</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-10k-all.png"><img src="docs/2.5/sample-10k-all.png" width="480" alt="10K 完整结算"></a><br><br><strong>10K 完整结算</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-10k-replay.png"><img src="docs/2.5/sample-10k-replay.png" width="480" alt="10K 回放"></a><br><br><strong>10K 回放</strong>
</p>

</details>

### 编辑叠加层

在<img src="docs/style/action-23609e03cdd7.svg" alt="「叠加层预览」" width="107" height="23" align="absmiddle">切换选歌、打歌、结算或更多，点预览或<img src="docs/style/action-ffc1152463a0.svg" alt="「编辑布局」" width="92" height="23" align="absmiddle">。

**全局主题**　<img src="docs/style/lime.svg" alt="离子绿" width="64" height="24" align="absmiddle"> <img src="docs/style/ice.svg" alt="冰川蓝" width="64" height="24" align="absmiddle"> <img src="docs/style/rose.svg" alt="霓虹粉" width="64" height="24" align="absmiddle">

底色可选深色、半透明或透明。顶部滑动条可单独设置动画，整体流光与动画可在 tosu 的插件设置里开关。

<details>
<summary><img src="docs/style/expand-4b75fe665237.svg" alt="切换主题、底色和动画" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/theme-green.png"><img src="docs/2.5/theme-green.png" width="756" alt="绿色主题"></a><br><br><strong>绿色主题</strong>
</p>

<p align="center">
  <a href="docs/2.5/theme-blue.png"><img src="docs/2.5/theme-blue.png" width="756" alt="蓝色主题"></a><br><br><strong>蓝色主题</strong>
</p>

<p align="center">
  <a href="docs/2.5/theme-pink.png"><img src="docs/2.5/theme-pink.png" width="756" alt="粉色主题"></a><br><br><strong>粉色主题</strong>
</p>

<p align="center">
  <a href="docs/2.5/theme-panel.png"><img src="docs/2.5/theme-panel.png" width="756" alt="更换卡片表面样式"></a><br><br><strong>更换卡片表面样式</strong>
</p>

<p align="center">
  <a href="docs/2.5/edit-color.png"><img src="docs/2.5/edit-color.png" width="756" alt="切换主题和底色"></a><br><br><strong>切换主题和底色</strong>
</p>

<p align="center">
  <a href="docs/2.5/edit-motion.png"><img src="docs/2.5/edit-motion.png" width="756" alt="关闭顶部滑动条动画"></a><br><br><strong>关闭顶部滑动条动画</strong>
</p>

</details>

| 编辑动作 | 方法 |
| :--- | :--- |
| 移动 | 拖动元素或填写 X、Y。方向键每次移动 1 像素，按住 Shift 每次移动 10 像素 |
| 调整底色 | 选<img src="docs/style/action-c7dbe4b2830f.svg" alt="「卡片底色」" width="92" height="23" align="absmiddle">分别设置宽、高、缩放和不透明度 |
| 调整内容 | 选中元素调整大小、颜色、透明度和图层。选定另一个元素可交换位置 |
| 隐藏或恢复 | 点<img src="docs/style/action-661300a826ef.svg" alt="「隐藏元素」" width="92" height="23" align="absmiddle">，或按 Delete、Backspace 切换。编辑时隐藏项呈灰色，保留 30% 不透明度，实际画面中隐藏 |
| 还原 | 可重置当前元素、恢复本页默认，或用 `Ctrl + Z` 撤销、`Ctrl + Y` 或 `Ctrl + Shift + Z` 重做 |
| 预览和应用 | <img src="docs/style/action-2196b571dff0.svg" alt="「实际效果」" width="92" height="23" align="absmiddle">查看成品。<img src="docs/style/action-a31331247e04.svg" alt="「继续编辑」" width="92" height="23" align="absmiddle">返回。点<img src="docs/style/action-ea4b023f6a21.svg" alt="「保存并使用」" width="107" height="23" align="absmiddle">或按 `Ctrl + S` 保存。Esc 退出编辑 |

<details>
<summary><img src="docs/style/expand-7e97ae9a871d.svg" alt="移动、缩放和隐藏元素" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/edit-view.png"><img src="docs/2.5/edit-view.png" width="756" alt="选中卡片底色"></a><br><br><strong>选中卡片底色</strong>
</p>

<p align="center">
  <a href="docs/2.5/edit-dimensions.png"><img src="docs/2.5/edit-dimensions.png" width="756" alt="单独调整卡片宽高"></a><br><br><strong>单独调整卡片宽高</strong>
</p>

<p align="center">
  <a href="docs/2.5/edit-layers.png"><img src="docs/2.5/edit-layers.png" width="756" alt="调整元素前后顺序"></a><br><br><strong>调整元素前后顺序</strong>
</p>

<p align="center">
  <a href="docs/2.5/hide-item.png"><img src="docs/2.5/hide-item.png" width="756" alt="隐藏选中元素"></a><br><br><strong>隐藏选中元素</strong>
</p>

<p align="center">
  <a href="docs/2.5/edit-preview.png"><img src="docs/2.5/edit-preview.png" width="756" alt="检查实际显示效果"></a><br><br><strong>检查实际显示效果</strong>
</p>

</details>

双击固定文字或按 F2 修改文案，字体可选预设或填写本机字体名。点<img src="docs/style/action-04d0790338ae.svg" alt="「替换为图片」" width="107" height="23" align="absmiddle">选择 12 MB 以内的 PNG、JPG 或 WebP。点<img src="docs/style/action-38f1699db11e.svg" alt="「还原元素」" width="92" height="23" align="absmiddle">恢复原内容。

<details>
<summary><img src="docs/style/expand-320ac7ac992d.svg" alt="改文字、改字体、交换位置和使用图片" width="225" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/rename-item.png"><img src="docs/2.5/rename-item.png" width="756" alt="修改固定文字"></a><br><br><strong>修改固定文字</strong>
</p>

<p align="center">
  <a href="docs/2.5/change-font.png"><img src="docs/2.5/change-font.png" width="746" alt="更改固定文字字体"></a><br><br><strong>更改固定文字字体</strong>
</p>

<p align="center">
  <a href="docs/2.5/swap-elements.png"><img src="docs/2.5/swap-elements.png" width="746" alt="交换现有元素的位置"></a><br><br><strong>交换现有元素的位置</strong>
</p>

<p align="center">
  <a href="docs/2.5/image-part.png"><img src="docs/2.5/image-part.png" width="756" alt="选择自定义图片"></a><br><br><strong>选择自定义图片</strong>
</p>

<p align="center">
  <a href="docs/2.5/image-applied.png"><img src="docs/2.5/image-applied.png" width="480" alt="在叠加层预览中查看图片"></a><br><br><strong>在叠加层预览中查看图片</strong>
</p>

</details>

各个场景独立编辑。切换预览后，可分别调整曲中读数、回放、六种结算、训练完成页、快捷菜单、操作提示和 Mod 警告。

<details>
<summary><img src="docs/style/expand-f8ad2c562b35.svg" alt="编辑选歌、打歌和回放" width="134" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/layout-select.png"><img src="docs/2.5/layout-select.png" width="756" alt="编辑选歌卡"></a><br><br><strong>编辑选歌卡</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-total.png"><img src="docs/2.5/layout-total.png" width="756" alt="编辑总 KPS"></a><br><br><strong>编辑总 KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-lanes.png"><img src="docs/2.5/layout-lanes.png" width="756" alt="编辑分轨 KPS"></a><br><br><strong>编辑分轨 KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-accuracy.png"><img src="docs/2.5/layout-accuracy.png" width="756" alt="编辑分轨 ACC"></a><br><br><strong>编辑分轨 ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-replay.png"><img src="docs/2.5/layout-replay.png" width="756" alt="编辑游戏回放卡"></a><br><br><strong>编辑游戏回放卡</strong>
</p>

</details>

<details>
<summary><img src="docs/style/expand-619e8bd3adc7.svg" alt="编辑各个结算页面" width="108" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/layout-summary.png"><img src="docs/2.5/layout-summary.png" width="756" alt="编辑结算概览"></a><br><br><strong>编辑结算概览</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-compare.png"><img src="docs/2.5/layout-compare.png" width="756" alt="编辑分轨偏移"></a><br><br><strong>编辑分轨偏移</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-judges.png"><img src="docs/2.5/layout-judges.png" width="756" alt="编辑判定分布"></a><br><br><strong>编辑判定分布</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-fingerkps.png"><img src="docs/2.5/layout-fingerkps.png" width="756" alt="编辑分轨平均 KPS"></a><br><br><strong>编辑分轨平均 KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-fingeracc.png"><img src="docs/2.5/layout-fingeracc.png" width="756" alt="编辑分轨平均 ACC"></a><br><br><strong>编辑分轨平均 ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-all.png"><img src="docs/2.5/layout-all.png" width="756" alt="编辑完整结算"></a><br><br><strong>编辑完整结算</strong>
</p>

</details>

<details>
<summary><img src="docs/style/expand-3e48cde5274a.svg" alt="编辑完成页、快捷键、提示和警告" width="199" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/layout-finish.png"><img src="docs/2.5/layout-finish.png" width="756" alt="编辑训练完成页"></a><br><br><strong>编辑训练完成页</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-keys.png"><img src="docs/2.5/layout-keys.png" width="756" alt="调整菜单元素"></a><br><br><strong>调整菜单元素</strong>
</p>

<p align="center">
  <a href="docs/2.5/keyboard-hud.png"><img src="docs/2.5/keyboard-hud.png" width="756" alt="把菜单里的换一首改为换图"></a><br><br><strong>把菜单里的换一首改为换图</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-brief.png"><img src="docs/2.5/layout-brief.png" width="756" alt="编辑操作提示"></a><br><br><strong>编辑操作提示</strong>
</p>

<p align="center">
  <a href="docs/2.5/brief-hud.png"><img src="docs/2.5/brief-hud.png" width="756" alt="调整操作消息的颜色"></a><br><br><strong>调整操作消息的颜色</strong>
</p>

<p align="center">
  <a href="docs/2.5/layout-warning.png"><img src="docs/2.5/layout-warning.png" width="756" alt="编辑警告提示"></a><br><br><strong>编辑警告提示</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-keys.png"><img src="docs/2.5/sample-4k-keys.png" width="480" alt="快捷菜单样式"></a><br><br><strong>快捷菜单样式</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-brief.png"><img src="docs/2.5/sample-4k-brief.png" width="480" alt="操作提示样式"></a><br><br><strong>操作提示样式</strong>
</p>

<p align="center">
  <a href="docs/2.5/sample-4k-warning.png"><img src="docs/2.5/sample-4k-warning.png" width="480" alt="Mod 警告样式"></a><br><br><strong>Mod 警告样式</strong>
</p>

</details>

### 语言、提示和详细设置

在设置页切换简体中文或 English。<img src="docs/style/action-00223d508b46.svg" alt="「界面与提示」" width="107" height="23" align="absmiddle">分别控制首次访问引导和问题提醒。左下角一次显示一条提示，引导优先。点 × 关闭本次，点<img src="docs/style/action-e8da5b7340b6.svg" alt="「不再提醒」" width="92" height="23" align="absmiddle">停用这一类。<img src="docs/style/action-179b53df5478.svg" alt="「恢复提示」" width="92" height="23" align="absmiddle">可以重新开启。

<details>
<summary><img src="docs/style/expand-162308a2fd63.svg" alt="切换语言和调整引导" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/language-en.png"><img src="docs/2.5/language-en.png" width="756" alt="切换英文界面"></a><br><br><strong>切换英文界面</strong>
</p>

<p align="center">
  <a href="docs/2.5/shortcuts-en.png"><img src="docs/2.5/shortcuts-en.png" width="545" alt="英文快捷菜单预览"></a><br><br><strong>英文快捷菜单预览</strong>
</p>

<p align="center">
  <a href="docs/2.5/editor-en.png"><img src="docs/2.5/editor-en.png" width="746" alt="英文布局编辑"></a><br><br><strong>英文布局编辑</strong>
</p>

<p align="center">
  <a href="docs/2.5/tips.png"><img src="docs/2.5/tips.png" width="582" alt="调整页面引导和提示"></a><br><br><strong>调整页面引导和提示</strong>
</p>

</details>

展开<img src="docs/style/action-43a1dfdfa2fb.svg" alt="「显示详细设置」" width="122" height="23" align="absmiddle">，集中查看曲库与计算、训练计划、倍速与曲包、打歌与结算、训练快捷键和通用设置。这里与各页面共用配置。

<details>
<summary><img src="docs/style/expand-467572fdeda4.svg" alt="从详细设置直达同一组配置" width="160" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/detail-library.png"><img src="docs/2.5/detail-library.png" width="729" alt="详细设置中的曲库选项"></a><br><br><strong>详细设置中的曲库选项</strong>
</p>

<p align="center">
  <a href="docs/2.5/detail-plan.png"><img src="docs/2.5/detail-plan.png" width="456" alt="详细设置中的训练选项"></a><br><br><strong>详细设置中的训练选项</strong>
</p>

<p align="center">
  <a href="docs/2.5/detail-rate.png"><img src="docs/2.5/detail-rate.png" width="756" alt="详细设置中的倍速选项"></a><br><br><strong>详细设置中的倍速选项</strong>
</p>

<p align="center">
  <a href="docs/2.5/detail-overlay.png"><img src="docs/2.5/detail-overlay.png" width="643" alt="详细设置中的叠加层选项"></a><br><br><strong>详细设置中的叠加层选项</strong>
</p>

<p align="center">
  <a href="docs/2.5/detail-shortcuts.png"><img src="docs/2.5/detail-shortcuts.png" width="672" alt="详细设置中的快捷键"></a><br><br><strong>详细设置中的快捷键</strong>
</p>

<p align="center">
  <a href="docs/2.5/detail-general.png"><img src="docs/2.5/detail-general.png" width="756" alt="详细设置中的通用选项"></a><br><br><strong>详细设置中的通用选项</strong>
</p>

</details>

### OBS 与运行状态

点<img src="docs/style/action-3910035f4959.svg" alt="「复制网页源地址」" width="137" height="23" align="absmiddle">，在 OBS 添加浏览器源，粘贴地址。建议从 480 × 282 开始，按直播布局缩放。保持 tosu 和训练面板运行。要调整直播内容，先在叠加层预览里切换场景。

<img src="docs/style/action-bf4d3a150fe0.svg" alt="「运行状态 → 检测」" width="148" height="23" align="absmiddle">可检查连接。需要反馈时点<img src="docs/style/action-4067b70a6538.svg" alt="「复制状态」" width="92" height="23" align="absmiddle">，先核对复制内容再分享。

<details>
<summary><img src="docs/style/expand-469fac25ca37.svg" alt="直播源和运行状态" width="108" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/obs-source.png"><img src="docs/2.5/obs-source.png" width="534" alt="复制叠加层地址"></a><br><br><strong>复制叠加层地址</strong>
</p>

<p align="center">
  <a href="docs/2.5/check.png"><img src="docs/2.5/check.png" width="582" alt="查看连接检测结果"></a><br><br><strong>查看连接检测结果</strong>
</p>

</details>

### 备份与还原

1. 停止打歌，等当前评级和成绩写入完成。点<img src="docs/style/action-43e9bc9b025f.svg" alt="「训练备份 → 导出备份」" width="178" height="23" align="absmiddle">，保存 `.pulse` 文件。它包含曲库索引、评级、各键数配置、训练历史、名单、曲包清单和布局图片。谱面、音频与回放原件留在游戏目录。
2. 新环境在首次引导点<img src="docs/style/action-e5991cf233a1.svg" alt="「从备份还原」" width="107" height="23" align="absmiddle">。已有训练记录的设备先导出当前备份，再到<img src="docs/style/action-7820f9f498d0.svg" alt="「设置 → 训练备份 → 从备份还原」" width="249" height="23" align="absmiddle">。
3. 核对文件和摘要，确认还原。设置、曲库和名单以备份为准，本机新增成绩合并保留。换电脑后重新关联本机游戏目录。

<p align="center">
  <a href="docs/2.5/restore-confirm.png"><img src="docs/2.5/restore-confirm.png" width="580" alt="检查备份内容再还原"></a><br><br><strong>检查备份内容再还原</strong>
</p>

<details>
<summary><img src="docs/style/expand-03b2d8a82be2.svg" alt="备份和还原" width="69" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/backup-export.png"><img src="docs/2.5/backup-export.png" width="582" alt="导出训练数据备份"></a><br><br><strong>导出训练数据备份</strong>
</p>

</details>

### 更新

<img src="docs/style/action-21b56939f2ba.svg" alt="「版本更新」" width="92" height="23" align="absmiddle">支持自动检查和手动检查。发现新版后可查看更新说明、跳过该版本、下载 ZIP 或打开更新助手。保存编辑并完成本局后，再确认安装。

<details>
<summary><img src="docs/style/expand-2487fd7717f5.svg" alt="发现更新和选用安装方式" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/versions.png"><img src="docs/2.5/versions.png" width="582" alt="手动检查版本"></a><br><br><strong>手动检查版本</strong>
</p>

<p align="center">
  <a href="docs/2.5/update-available.png"><img src="docs/2.5/update-available.png" width="582" alt="找到新版本"></a><br><br><strong>找到新版本</strong>
</p>

</details>

## 常见问题

| 情况 | 处理方法 |
| :--- | :--- |
| 看得到总张数，推荐却很少 | 先在<img src="docs/style/action-15f9ee474b44.svg" alt="「更新与收录」" width="107" height="23" align="absmiddle">看筛选后谱面数，再看训练阶段的时长、RC 和 LN 范围、权重与冷却。最后核对<img src="docs/style/action-d4b984897a8c.svg" alt="「适合当前阶段」" width="122" height="23" align="absmiddle"> |
| 评级完成后还提示更新 | 点<img src="docs/style/action-cd35f80d546e.svg" alt="「更新旧评级」" width="107" height="23" align="absmiddle">处理旧规则。只有部分速度失败时，展开<img src="docs/style/action-6d0dfcad9935.svg" alt="「查看原因」" width="92" height="23" align="absmiddle">，检查显示的是哪个难度和 Mod，再重试失败项 |
| 想重新练一首刚打过的歌 | 核对当天重复开关、同曲冷却和黑名单。误换歌可以撤销，跳过的歌可以重置 |
| 曲库卡片只有首字母 | 启动 PulseBridge，右击托盘图标，选<img src="docs/style/action-b9a73bb5b024.svg" alt="「关联本机曲库」" width="122" height="23" align="absmiddle">，指定游戏根目录里的 `osu!.db`。回到原页点<img src="docs/style/action-56aaa9ccea2b.svg" alt="「重新加载背景」" width="122" height="23" align="absmiddle">。缺少背景原件的谱面仍显示占位图 |
| 游戏内快捷键没反应 | 在<img src="docs/style/action-3aa98440c895.svg" alt="「设置 → 训练快捷键」" width="163" height="23" align="absmiddle">启用热键并打开助手。检查托盘是否暂停、本机组合键是否冲突。也可通过 tosu 的 interact 打开[快捷菜单](#快捷键) |
| 共用电脑，想只记录自己的对局 | 在设置中填写游戏内玩家名。更换账号后同步修改，留空时使用 osu! 玩家名 |
| 打歌时某轨一直没数据 | 在 osu! 保存当前键数的绑定，检查左上角键数和<img src="docs/style/action-f61bee01abc4.svg" alt="「打歌与结算」" width="107" height="23" align="absmiddle">开关。回放时需匹配谱面、玩家、键数和 Mod |
| 和结算页的 ACC 差很多 | 将曲内统计范围切到<img src="docs/style/action-6f3fcb334362.svg" alt="「本局」" width="62" height="23" align="absmiddle">，核对 V2，再检查逐键记录是否完整。设备断开期间的明细可尝试用回放补齐 |
| 刚打完却找不到本局 | 核对日期、玩家名、键数、记录开关和收录范围。主动退出和游戏判定失败分开处理。按<img src="docs/style/action-8214f30fd71d.svg" alt="「成绩补录」" width="92" height="23" align="absmiddle">中的流程找回漏记 |
| 关闭了游戏还想看成绩 | 保留或重新启动 tosu，使用原浏览器打开训练面板。换设备时使用 `.pulse` 备份 |
| 评级数据存在哪里 | 当前面板地址对应的浏览器 IndexedDB，库名 `Coach4K.Pulse.2`，表名 `grades`。清理站点数据或换浏览器前先备份 |
| 提示训练面板已打开 | 回到原标签页操作。关闭原标签页后，新页面会接续训练 |

<details>
<summary><img src="docs/style/expand-c05ff3ea9e5f.svg" alt="恢复连接和处理缺图" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5/tosu-dropped.png"><img src="docs/2.5/tosu-dropped.png" width="756" alt="重新连接 tosu"></a><br><br><strong>重新连接 tosu</strong>
</p>

<p align="center">
  <a href="docs/2.5/bridge-read-issue.png"><img src="docs/2.5/bridge-read-issue.png" width="756" alt="处理本地曲库读取失败"></a><br><br><strong>处理本地曲库读取失败</strong>
</p>

<p align="center">
  <a href="docs/2.5/missing-db-fields.png"><img src="docs/2.5/missing-db-fields.png" width="756" alt="补齐旧曲库的缺失字段"></a><br><br><strong>补齐旧曲库的缺失字段</strong>
</p>

<p align="center">
  <a href="docs/2.5/tip-tour.png"><img src="docs/2.5/tip-tour.png" width="326" alt="关闭本页引导"></a><br><br><strong>关闭本页引导</strong>
</p>

<p align="center">
  <a href="docs/2.5/tip-missing-image.png"><img src="docs/2.5/tip-missing-image.png" width="382" alt="封面缺失时连接曲库"></a><br><br><strong>封面缺失时连接曲库</strong>
</p>

<p align="center">
  <a href="docs/2.5/tip-assistant.png"><img src="docs/2.5/tip-assistant.png" width="347" alt="处理助手连接提示"></a><br><br><strong>处理助手连接提示</strong>
</p>

</details>

计算方法和适用范围见[各键数难度](docs/difficulty-1k-10k.md)与[细分键型对照](docs/pattern-audit.md)。

## 致谢与引用

| 来源 | 在 Coach Pulse 中的用途 |
| :--- | :--- |
| [tosu](https://github.com/tosuapp/tosu#readme) 和 [interact](https://github.com/tosuapp/tosu/commit/47203ae291a877b6f239ecafcd1a35f41d9d02cd) | 本机游戏状态、谱面访问、布局编辑和交互窗口 |
| [ManiaMapAnalyser / Leo_Black](https://github.com/LeoBlackMT/osumania_map_analyser) | 解析谱面，提供 RC 和 LN 段位区间，以及 Mixed、Azusa、Roxy 等难度算法的实现 |
| [Star-Rating-Rebirth / sunnyxxy](https://github.com/sunnyxxy/Star-Rating-Rebirth) | Sunny Rework 星数算法。SST-03 和 AkutaZehy 改进了长条难度计算 |
| [Daniel / TheBagelOfMan](https://github.com/TheBagelOfMan/Daniel) | 根据 4K 单点排列估计手指负荷和段位 |
| [Etterna](https://github.com/etternagame/etterna) | MinaCalc 的 WebAssembly 版本计算 MSD 和分项难度。主计算使用 0.72.3，4K 分项缺失时尝试 0.68.0-Unofficial，模型特征使用 0.74.0 |
| [Companella / Leinadix](https://github.com/leyna64/companella) | 4K 段位预测模型 dan_model.onnx，为 Mixed 评级提供补充估计 |
| [ONNX Runtime Web / Microsoft](https://github.com/microsoft/onnxruntime) | 在本机浏览器中运行段位预测模型 |
| [YAVSRG / Prelude](https://github.com/YAVSRG/YAVSRG/tree/main/prelude/Prelude/Calculator) | Interlude 难度和键型分析算法。随包提供 JavaScript 移植版 |
| [ManiaLiveDan / MiraiFx](https://github.com/M1ra1Fx/ManiaLiveDan) | 0.5.3 版的评级模块、配置和段位标签解析 |
| [Mania Tracker / aleju03](https://github.com/aleju03/mania-tracker/tree/main/algorithms/player) | 段位分、Wife 校准和技能评分。4K 整图分组与六维展示另参考[分组算法](https://github.com/aleju03/mania-tracker/tree/3be1060c26b3d7e9441f0efbf7489bc93a99a961/algorithms)和[谱面卡片](https://github.com/aleju03/mania-tracker/blob/3be1060c26b3d7e9441f0efbf7489bc93a99a961/src/components/maps/SearchCard.tsx) |
| [Prism / aleju03](https://github.com/aleju03/mania-tracker/tree/main/algorithms/prism) | 随评级组件附带。当前 6K、7K 采用 Sunny 段位表 |
| [SPMTagClassifier 1.2.4](https://github.com/Ist1na07/SPMTagClassifier/tree/v1.2.4) | 6K、7K 主键型识别、4K 多押流复核、专项片段分类 |
| [osu! / ppy](https://github.com/ppy/osu/blob/master/osu.Game/Graphics/OsuColour.cs) | 星数配色取值参考 |
| [LZMA-JS / Nathan Rugg](https://github.com/LZMA-JS/LZMA-JS) | 解压回放中的按键数据，适配了 ES 模块和输出大小限制 |
| [wasm-media-encoders 0.7.0 / arseneyr](https://github.com/arseneyr/wasm-media-encoders) | 使用 libogg 和 libvorbis 将本地练习音频编码为 OGG Vorbis |
| [Ethan（原 DanielEtterna）](https://github.com/JoseMGS3/Ethan) | Etterna 难度读取方式参考 |
| [libogg](https://github.com/xiph/ogg) 与 [libvorbis](https://github.com/xiph/vorbis) | OGG 封装与 Vorbis 编码 |

Coach 将整图结果归入四种 RC 主类，单独计算 Stamina。偏好筛选、持续负荷、整图复核、训练推荐和部分细分标签使用本项目的规则。

计分规则参考 osu! 的[准确率权重](https://osu.ppy.sh/wiki/en/Gameplay/Accuracy)、[判定系统](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania)和[长条判定](https://osu.ppy.sh/wiki/en/Gameplay/Hit_object/Hold_note)。细分键型的人工对照使用 [beatmap-lens 标注集](https://huggingface.co/datasets/sed-i/mania-pattern-annotations)。

曲包目录参考 [osu! Beatmap Packs](https://osu.ppy.sh/beatmaps/packs)、[Beatmapsets](https://osu.ppy.sh/beatmapsets)、[Project Loved](https://loved.sh/)、[osu! API v1 元数据快照](https://huggingface.co/datasets/project-riz/osu-beatmap-tags) 与 [Mirria](https://mirror.lisek.cc/docs)。[Sayobot](https://osu.sayobot.cn/) 提供镜像检索和安装来源。<img src="docs/style/action-9dc4fcc15fe5.svg" alt="「玩家推荐与作者整包」" width="167" height="23" align="absmiddle">保留原帖和曲单入口。

曲包封面、谱面及其素材归原作者所有。点击谱集的官网链接可查看出处。

许可文件包括 [第三方声明](Coach4K-Pulse/THIRD-PARTY-NOTICES.txt)、[评级模块许可](Coach4K-Pulse/dan/LICENSE)、[组件说明](Coach4K-Pulse/dan/NOTICE.md)、[Mania Tracker](Coach4K-Pulse/ManiaTracker-LICENSE.txt)、[SPMTagClassifier](Coach4K-Pulse/lib/SPMTagClassifier-LICENSE.txt)、[LZMA-JS](Coach4K-Pulse/lib/LICENSE-lzma.txt) 和 [ONNX Runtime](Coach4K-Pulse/dan/js/lib/estimator/companella/ort/LICENSE.txt)。

## 免责声明

允许使用、复制、修改和传播本项目的原创代码及发布包，也允许分发修改版。第三方组件保留各自的版权和许可条款，再分发时请一并保留相关声明。

本插件是独立的第三方训练工具。谱面评级、Etterna 分数、段位分和分轨统计仅供练习参考，实际成绩以游戏记录为准。使用前请确认所在平台及赛事的规则。

软件按现状提供，使用者自行承担使用、修改及传播风险。在适用法律允许的范围内，作者及发布者对由此引发的账号处置、数据丢失、软件冲突及其他问题或损失概不负责。

本项目代码由 ChatGPT 6.3 Astra 构建。

by homeaster
