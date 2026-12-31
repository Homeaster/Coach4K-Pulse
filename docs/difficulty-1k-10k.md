# 1K–10K 难度与分轨

4K 是默认模式。连接曲库后，左上角显示键数选择器。首次切换其他键数时确认开启多键数训练。也可以在「设置 → 训练键数」或首次连接的「键数设置」里开启。选歌时可跟随当前谱面切换。打歌、读取数据库或切换期间，选择器暂时锁定。

1K–3K、5K–10K 处于实验阶段。计划、评级、成绩、黑名单和变色阈值按键数保存。完整读取 osu!.db 后，暂无本机谱面的键数会显示原因。关闭多键数训练会切回 4K，其他键数的设置保留。

## 难度来源

| 键数 | 单点和整图 | 长条 | 结算成绩 |
| --- | --- | --- | --- |
| 1K、2K、3K、5K、8K、9K | Sunny Rework 星级 | Sunny Window 长条星级 | 游戏成绩与分轨统计 |
| 4K | Mixed 整图段位 | LN 5 段起 | Etterna、段位分 |
| 6K | Regular 0 至 Finish | LN 0 至 Finish | Etterna |
| 7K | Regular 0 至 Stellium | LN 3 至 Stellium | Etterna |
| 10K | Level 0 至 Level V，按原表次序 | Sunny Window 长条星级 | 游戏成绩与分轨统计 |

星级档位每档 0.2 ★，推荐卡显示计算值。收录范围的 osu! 星数取自本地数据库。原速、DT 和 HT 分别计算。长条算法按分段占比和覆盖时间筛选有效窗口，只有零星长条时，长条栏留空。多键训练按当前键数分别估计 RC 和 LN 的目标难度。

4K 的 Mixed 依据谱面类型调用估计器，部分谱面会使用 Companella 模型。4K 成绩保留 Wife 校准和段位分。6K、7K 的 Etterna 成绩根据各档判定窗内的平均 Wife 权重估算目标值，由随包 MinaCalc 计算。建议在相同键数内比较成绩。

4K 的分项计算优先使用 MinaCalc 0.72.3。引擎返回全零或缺项时，以同一谱面、速度、目标分数调用 0.68.0-Unofficial。两次都得不到完整分项时才报告失败。两种引擎的数值可能有差异。4K 的模型特征另用 0.74.0。

[计算入口](../Coach4K-Pulse/calculate.js)　[段位映射](../Coach4K-Pulse/levels.js)　[推荐规则](../Coach4K-Pulse/plan.js)　[结算换算](../Coach4K-Pulse/scores.js)

## 段位抽检记录

这是开发期的历史样本，供核查段位表映射及其局限。各组结果只对应当时的算法、样本和速度。

从 1K 至 10K 共抽取 119 张原生谱面，原速、DT、HT 共返回 357 份整图评级。18 份结果的长条窗口过少，保留整图评级，长条栏留空。3K 的本地样本均为单点，长条由模拟谱验证。

另用 61 张有标注的谱面做原速对照。计算时使用键数、OD、时间点和物件，计算完成后核对标注。下表按大段位统计，忽略加减号。相差一段以内包含一致的谱面。

| 样本 | 总张数 | 有可比较段位 | 一致 | 相差一段以内 |
| --- | ---: | ---: | ---: | ---: |
| 7K Regular 整合谱 | 14 | 14 | 14 | 14 |
| 7K LN 整合谱 | 14 | 11 | 10 | 11 |
| 7K Speed 练习单曲 | 15 | 15 | 6 | 15 |
| 7K Tech 练习单曲 | 15 | 14 | 5 | 14 |
| 6K Regular 本地整合谱 | 3 | 3 | 0 | 3 |

7K LN 表从 LN 3 起，LN 0 至 2 单列。标注 LN 7 的谱面得到 LN 6++。7K Tech 0 的结果低于 R0。练习单曲的标注对应所属段位，单曲难度可能与整套段位不同。这组对照用于检查段位表和计算流程，样本与原表的校准数据可能重合。

6K 本地前三段分别有 5,727、7,721、7,778 个物件，得到 R2、R3、R4。公开的 DP Group [一段](https://ryoon.moe/dans/6k/regular/1st/)、[二段](https://ryoon.moe/dans/6k/regular/2nd/)、[三段](https://ryoon.moe/dans/6k/regular/3rd/) 的物件数分别是 6,205、6,527、7,358，属于不同版本。当前保留原表。10K 仅验证计算流程和区间边界，段位吻合度待验证。

## 细分键型（实验性功能）

[键型来源与真实谱面抽检](pattern-audit.md)列出 4K 人工对照结果、5K 至 10K 的检查范围和每个标签的判定来源。

### 主键型与 Stamina

- 4K 的[主键型](../Coach4K-Pulse/skillProfile.js)使用原速整图上的 Mania Tracker 分组、MinaCalc 分项和 Prelude 排列。遇到 Stamina 主组时，重新用六个基础分项确定训练类别。持续多押流结合 Prelude 和 SPM 复核。局部高速段明显偏离整曲常见间隔且占比较低时，会用移除这些时点的临时副本复核，原谱保持原样。NM、DT 和 HT 共享整图主类，分项难度按实际速度分别计算。
- 6K、7K 的[主类](../Coach4K-Pulse/chartPatterns.js)优先使用 SPMTagClassifier。结果不足时依次尝试 Prelude 和 Mania Tracker 的排列分析。2K、3K、5K、8K、9K、10K 从 Prelude 开始，1K 归为 Jack。
- [Stamina](../Coach4K-Pulse/skillData.js)是附加属性。4K 的 MinaCalc 耐力项占优，或[持续负荷](../Coach4K-Pulse/chart.js)达到条件，都能触发。7 秒密度窗口用于持续负荷。段位、主键型、Stamina 和细分标签各自有独立用途。

### 计算与选歌

首次连接可选择「段位和主键型」、含六维的 4K 方案或「全部计算」。完整方案包含细分键型，需要确认。之后在「曲库 → 更新与收录 → 全库计算」中选择按筛选条件、当前键数全部谱面或全部键数，再选择计算内容。默认复用当前规则的完整结果。只有勾选「强制重算所选范围」才会重算已经完成的项目。

也可从「曲库 → 选下一首」发起「计算详细键型」。这条路径按当前键数和收录范围补算。一次读取的谱面按所选速度分别分析。混合排列和短段可能误判或漏判。

打歌时暂停分配新谱，返回选歌后继续。同一轮手动停止或断线后，已完成的结果会保留。下次补算需要重新确认。切换键数、更新评级和恢复备份均保留适用的结果。旧版缓存继续用于规则未变的标签。点击「更新详细键型」并确认后，才会补算旧版结果。更新前，涉及新规则的标签暂缺，设置了相关「不打」条件的谱面会等到补算完成才进入候选。

进入「训练计划 → 细分键型」，选中一种操作，再点击键型。三种操作各自设置最低覆盖率。应用并保存后按键数分别生效。

| 操作 | 选歌规则 |
| --- | --- |
| 偏好 | 同档候选中优先抽取指定键型，可选 25%、50% 或 75%。默认 50%。其余机会在所有合格候选中正常抽取。 |
| 只练 | 保留符合任一指定键型的谱面。 |
| 不打 | 从推荐、训练队列和导出歌单中排除命中的谱面。默认 0%，识别到即可排除。 |

「不打」优先级最高。只设偏好时，普通谱仍可入选。启用「只练」或「不打」后，推荐池使用已完成细分分析的谱面。曲库可按覆盖率排序，点击键型查看连续命中次数最多的片段，时间按原速显示。

5K 至 10K 支持跨手交互、镜像双押和全押。奇数键另有中轴、中键交互和中键长按，偶数键另有中间双押。单手三押、四押、五押分别从 6K、8K、10K 开放。左右手按常规分区推断，奇数键的中间轨独立计算。采用 [N+1 布局](https://osu.ppy.sh/wiki/en/Ranking_criteria/osu%21mania) 的谱面按 [.osu 的 SpecialStyle 字段](https://osu.ppy.sh/wiki/en/Client/File_formats/osu_%28file_format%29) 识别，最左轨单列。

覆盖率按命中的音符起始时刻数计算。同一时刻的多押计一次，长条尾单独参与放手分析。一个时刻可以命中多种键型。通常至少命中 5 个时刻、覆盖 0.5%。短谱的时刻门槛按总时刻数的 20% 向上取整，最多 5 个。JS、HS、双连 JS 和三连 JS 覆盖达到 5% 时，完整的四时点片段即可计入。锁手保留同一根长条内的单次完整命中。

[细分分析](../Coach4K-Pulse/patternAnalysis.js)通过[适配层](../Coach4K-Pulse/patternMatchers.js)调用公开匹配函数。额外的手型、时序与覆盖率条件详见[识别方法](pattern-audit.md)。术语参考 [osu!mania 谱面标准](https://osu.ppy.sh/wiki/zh/Ranking_criteria/osu%21mania)、[Jack](https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu%21mania/Jack)、[Stream](https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu%21mania/Stream)、[Hold note](https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu%21mania/Hold_note) 和 [Jack House Cup 2025](https://osu.ppy.sh/community/forums/topics/2086772)。各键数的显示范围与解释见[键型表](../Coach4K-Pulse/patterns.js)。

## KPS 配色

「设置 → 打歌与结算 → KPS 配色」可修改当前键数的单键发光阈值，也可恢复默认。颜色和进度条按阈值同比例缩放。数字始终显示实际按键次数。

| 键数 | 1K | 2K | 3K | 4K | 5K | 6K | 7K | 8K | 9K | 10K |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 单键发光 CPS | 20 | 20 | 20 | 20 | 19 | 18 | 16 | 14 | 12 | 10 |
| 合计发光 KPS | 20 | 30 | 45 | 60 | 72 | 81 | 84 | 84 | 81 | 75 |

合计发光阈值按单键阈值乘以键数的 75% 向上取整，倍率至少为 1。4K 单键设为 15 CPS 时，合计 45 KPS 开始发光。

其他键数的成绩详情显示各轨连续一秒内的按键峰值。优先使用 PulseBridge 实按数据，缺失时用回放按键和播放倍率计算。

## 分轨和按键

1K 至 7K 默认单排。5K 至 10K 可在「设置 → 叠加层预览」选择单排或上下交错。8K 至 10K 默认交错。7K 的两种排列如下。

```text
1 2 3 4 5 6 7

  2   4   6
1   3   5   7
```

单排与交错排分别保存卡片位置。轨号始终对应屏幕从左到右的列。镜像回放按实际按键归轨，明细表按轨号递增。

PulseBridge 读取 stable 中该键数已选的键位。缺少 1K 至 3K 自定义键位时，依照 [osu!mania 对称布局](https://github.com/ppy/osu-wiki/blob/master/wiki/Game_mode/osu%21mania/en.md) 使用空格、F J、F 空格 J。训练预览使用模拟键帽。游戏中仅在 stable 前台、正常打歌且聊天框关闭时采样游戏键位。按下计一次，持续按住和抬起均计零次。

## 代码和数据出处

| 来源 | 2.5 使用的部分 |
| --- | --- |
| [Prelude](https://github.com/YAVSRG/YAVSRG/tree/main/prelude/Prelude/Calculator/Patterns)、[ManiaMapAnalyser](https://github.com/LeoBlackMT/osumania_map_analyser/blob/main/docs/features/pattern-analysis.md) | RC 和 LN 匹配逻辑随包提供，调用范围见[键型抽检](pattern-audit.md) |
| [Star-Rating-Rebirth](https://github.com/sunnyxxy/Star-Rating-Rebirth)、[ManiaMapAnalyser](https://github.com/LeoBlackMT/osumania_map_analyser) | Sunny 星级的原算法、谱面解析、长条窗口和段位表。长条改进来自 SST-03、AkutaZehy |
| [ManiaLiveDan](https://github.com/M1ra1Fx/ManiaLiveDan)、[本地段位表](../Coach4K-Pulse/dan/js/lib/estimator/intervals/index.js) | 随 2.4 提供的解析和计算模块。6K、7K 分用 RC 和 LN 表。10K 使用随包的 [RC 区间](https://github.com/M1ra1Fx/ManiaLiveDan/blob/main/js/lib/estimator/intervals/10k-rc.js)，上游 README 的展示范围与源码有差异 |
| [Daniel](https://github.com/TheBagelOfMan/Daniel)、[Interlude / Prelude](https://github.com/YAVSRG/YAVSRG/tree/main/prelude/Prelude/Calculator)、[Companella](https://github.com/leyna64/companella)、[ONNX Runtime](https://github.com/microsoft/onnxruntime) | 4K 难度特征、整图估计与模型推理 |
| [Etterna](https://github.com/etternagame/etterna)、[随包支持列表](../Coach4K-Pulse/dan/js/lib/ett/constants.js)、[Mania Tracker](https://github.com/aleju03/mania-tracker/tree/main/algorithms/player) | MinaCalc 0.72.3 成绩计算，4K 的模型特征另用 0.74.0，4K 成绩校准和段位分 |
| [SPMTagClassifier](https://github.com/Ist1na07/SPMTagClassifier/tree/v1.2.4) | 6K、7K 主类，4K 多押流复核及专项片段分析 |
| [tosu](https://github.com/tosuapp/tosu) | 游戏状态、时钟、判定和谱面访问 |

第三方组件沿用随包的[许可清单](../Coach4K-Pulse/THIRD-PARTY-NOTICES.txt)、[模块说明](../Coach4K-Pulse/dan/NOTICE.md)及各组件原许可。

## 方法与对照资料

下列资料用于核对适用范围和测试方法。

- [ppy 的 osu!mania 难度实现](https://github.com/ppy/osu/blob/master/osu.Game.Rulesets.Mania/Difficulty/ManiaDifficultyCalculator.cs) 提供游戏星级的参照。
- [proj7k](https://github.com/ka1z07/proj7k) 以手指负荷和 Jinjin 段位研究 7K。[Polaris](https://github.com/LeoBlackMT/osumania_map_analyser/blob/main/docs/polaris_algorithm.md) 分析 7K 的 RC 和 LN 映射误差。
- [Prism](https://mania-tracker.com/news/prism) 提供 6K、7K、8K 难度对照。[VSRG-DanEstimation-Benchmark](https://github.com/LeoBlackMT/VSRG-DanEstimation-Benchmark) 提供社区谱面标注和评估方式。
- Franks、Dinkelmann、Fellenz 和 Kloft（2023）在 [Ordinal Regression for Difficulty Estimation of StepMania Levels](https://arxiv.org/abs/2301.09485) 中研究有序等级预测。论文数据来自 StepMania，此处只参考评级方法。
