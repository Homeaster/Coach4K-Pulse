# 键型判定与抽检

**细分键型处于实验阶段。** 首次评级选择「全部计算」或后续补算时确认启用。在「训练计划 → 细分键型」调整偏好、只练和排除条件。

以下是开发期 140 张谱面的历史抽检。对照表中的新旧版本指当次试验前后。整图主键型现用的方法见[难度与分轨](difficulty-1k-10k.md)。4K 有五类公开人工标注。5K 至 10K 检查了排列、判定条件和结果一致性，缺少独立的逐项人工标注。

## 4K 片段人工对照

72 张 4K 谱与 [beatmap-lens 人工标注](https://huggingface.co/datasets/sed-i/mania-pattern-annotations) 的原文件 SHA-256 一致。396 条记录合并一条同谱、同段、同标签的重复判断，得到 79 个片段、395 条判断。以谱面为单位分组。36 张用于调整规则，另 36 张的 41 个片段在规则固定后评估。

预留组的五类 F1 等权平均从 66.7% 降至 65.8%。切换多找回 3 段，同时多误报 2 段。交互少找回 1 段，其他三类持平。Tech 主标签漏掉了 16 段中的 12 段。

下表按预留组的片段计数。查准率表示报出的片段有多少符合人工标注，召回率表示人工标出的片段找回了多少。F1 是两者的调和平均数。

| 人工类别 | 人工标出 | 找回 | 误报 | 漏掉 | 查准率 | 召回率 | 旧 F1 | 新 F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 切换 | 34 | 32 | 4 | 2 | 88.9% | 94.1% | 89.2% | 91.4% |
| 叠键 | 22 | 13 | 1 | 9 | 92.9% | 59.1% | 72.2% | 72.2% |
| 交互 | 11 | 6 | 3 | 5 | 66.7% | 54.5% | 66.7% | 60.0% |
| 长条协调 | 6 | 6 | 5 | 0 | 54.5% | 100% | 70.6% | 70.6% |
| Tech 主标签 | 16 | 4 | 3 | 12 | 57.1% | 25.0% | 34.8% | 34.8% |

**判断范围**　按标注的起止毫秒截取原速片段，包含起点，截止于终点前。保留片段内长条头对应的尾部，片段之前开始的长条未带入。每段独立识别，以其中任一对应细分标签的覆盖率达到 5% 判为存在。人工标注允许同一段有多个类别，[标注方法](https://github.com/ensomi-labs/beatmap-lens/blob/main/docs/research/beatmap-reading-framework.md)还考虑段落整体组织。样本偏小，五类成绩只适用于上述对照，不能代表 61 个单项的识别率或整曲选歌质量。

| 对照项 | Coach 取值 |
| --- | --- |
| 叠键 | 小叠、三连叠、长叠、多押叠、四押叠、Glut、节奏叠、Vibro、长条叠 |
| 切换 | 单点切、JS、HS、QS、双押流、重切、楼梯、折返楼梯、爆发 |
| 交互 | 交互、短交互、单手交互、对拍、对切 |
| 长条协调 | 锁手、跨手锁、错尾、齐尾、交错面、反键、盾、反盾、米面混合 |
| Tech | 当时的基础分段逻辑输出的单一主标签。人工标注允许多标签 |

**其他判法**　对同一预留组，直接取[上游类别](https://github.com/M1ra1Fx/ManiaLiveDan/blob/e5422caba068f266bc0522612245ae23ddb47f12/js/lib/patterns/categorise.js)的 Tech 后缀找回 6 段、误报 7 段。把 [Etterna](https://github.com/etternagame/etterna/tree/master/src/Etterna/MinaCalc) 的 Technical 并列最高且非零视作 Tech，0.72.3 找回 10 段、误报 14 段，0.74.0 找回 9 段、误报 11 段。这个对照检查单一分项作为分类条件的效果。表内 F1 只对应五类片段，无法推算当前版本的整图识别率。

## 多键抽检

| 键数 | 5K | 6K | 7K | 8K | 9K | 10K |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 谱面数 | 9 | 10 | 22 | 9 | 9 | 9 |
| 含长条 | 9 | 9 | 16 | 8 | 8 | 7 |

68 张谱按单点轨序去重为 65 种。原速、DT、HT 共 204 份结果。倒序输入后重新按时间排序，结果一致。6 张 N+1 的独立轨固定在最左侧，其余 62 张还做了 186 次镜像检查。所有代表段起止点都能对应到真实的音符起手时刻。

- **衩**　6 张难度名含 Bracket 的 7K 谱都命中，去重后只有 3 种单点轨序。难度名只用于抽样。28 张报出衩的多键谱均能在谱内找到至少一组三轨交错，这项检查只确认存在性。
- **锁手**　旧版在 68 张中报出 19 张，新版报出 2 张。上游完整流程也报出 2 张，双方只重合 1 张。实查发现一组跨长条拼接的误判，以及一组长按开始 849 ms 后才进入的点按。新版按同一根长条滚动检查。
- **短段**　某张 6K 谱在 176135–176969 ms 内按住 3 轨、点按 2 轨四次。该段占全谱 0.38%。新版可通过「不打」的 0% 门槛排除这张谱。

## 来源与适用范围

以下时长和排列条件用于额外计算的细分标签。整曲 Jack、Stream、Speed、Tech 的判定入口为 [4K 整图分析](../Coach4K-Pulse/skillProfile.js)和[其他键数](../Coach4K-Pulse/chartPatterns.js)。

[Prelude 的 RC 实现](https://github.com/YAVSRG/YAVSRG/blob/54cb7f0f5c38b0bd3fbef4edede218666a4b35d4/prelude/Prelude/Calculator/Patterns/Patterns.fs)经 [ManiaMapAnalyser](https://github.com/LeoBlackMT/osumania_map_analyser/blob/ecd544f29d4d2eab2ea951b7fbf7ed8122fed751/docs/features/pattern-analysis.md) 移植，后者扩展了长条识别。[ManiaMapAnalyser 的匹配文件](https://github.com/LeoBlackMT/osumania_map_analyser/blob/ecd544f29d4d2eab2ea951b7fbf7ed8122fed751/ManiaMapAnalyser%20by%20Leo_Black/js/patterns/patternsDef.js)与 [ManiaLiveDan 同名文件](https://github.com/M1ra1Fx/ManiaLiveDan/blob/e5422caba068f266bc0522612245ae23ddb47f12/js/lib/patterns/patternsDef.js)具有相同的 Git 文件对象。两者属于同一套代码来源。

Coach 在[匹配适配层](../Coach4K-Pulse/patternMatchers.js)直接调用[随包实现](../Coach4K-Pulse/dan/js/lib/patterns/patternsDef.js)的 21 个匹配函数。分组、速度限制、覆盖率与额外几何条件由 [Coach](../Coach4K-Pulse/patternAnalysis.js) 处理。以下 26 项在适用键数下使用了匹配结果，包含由多押叠再细分出的四个标签。

| 标签 | 公开判定与本地处理 |
| --- | --- |
| Mini Jack、Vibro | 调用 Minijacks、Longjacks。小叠限定同轨两连与 155 ms 间隔。Vibro 检查同轨六连，并使用[配置](https://github.com/M1ra1Fx/ManiaLiveDan/blob/e5422caba068f266bc0522612245ae23ddb47f12/js/lib/patterns/config.js)中的 180 BPM 下限 |
| Chord Jack、Full Jack、轻叠、中叠、密叠 | Chordjacks 参与多押叠判断。四档参考 [Jack House Cup 2025](https://osu.ppy.sh/community/forums/topics/2086772) 的定性描述，五时点窗口与分档阈值由 Coach 设定 |
| 单点切、JS、HS、双连 JS、三连 JS | 调用 Stream、Chordstream 及相应子类。将长条头计作起手，前四个时点中至少两次有单点。混合间隔限制为 20–375 ms，最长与最短的比值至多 2.1。规则另保留连续等距的纯单点切 |
| QS、Glut、双押流、重切 | 使用 Quadstream、4K Gluts、Dense Chordstream。多键下的四押切沿用四押结构。非 4K 的 Glut 使用本地规则 |
| 交互、短交互、对拍、对切 | 调用 Trill、Minitrill、4K Jumptrill 和 Split Trill。其他键数的对拍、对切按左右手分区判断 |
| 衩、多押楼梯 | 7K 补充使用 Brackets，多押楼梯结合 Chord Roll 与相邻平移。三轨交错由本地几何条件识别 |
| 锁手、盾、反盾、反键 | 调用 Column Lock、Shield 和 Inverse。锁手检查同手相邻轨，盾和反盾按该处红线的四分之一拍判定。4K 至 10K 的反键结合长条尾和同轨重按间隔。2K、3K 使用本地规则 |

**其余 34 项采用本地规则**　包括三连叠、Long Jack、四押叠、轴叠、节奏叠、单手交互、楼梯、折返楼梯、爆发、滑键、跳拍、大衩、胶囊、中轴、单手楼梯、多押交互、跨手交互、中键交互、中键长按、中间双押、镜像双押、双手楼梯、单手三押、单手四押、单手五押、全押、面海、跨手锁、米面混合、短面密度、错尾放手、齐尾放手、交错面、长条叠。N+1 单独读取谱面字段。完整键数范围见[键型表](../Coach4K-Pulse/patterns.js)。

**构造验证**　枚举 33,750 组首拍双押或三押、间隔 110 ms 的 4K 四时点排列。JS、HS 输出与直接调用公开匹配函数一致。另验证了 66 组符合上游 Brackets 条件的 7K 往返排列。这些测试验证代码接入，人工对照结果见上表。
