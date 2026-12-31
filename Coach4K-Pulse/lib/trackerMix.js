/*! Mania Tracker | MIT | Copyright (c) 2026 aleju03
 * https://github.com/aleju03/mania-tracker/tree/3be1060c26b3d7e9441f0efbf7489bc93a99a961
 * src/components/maps/SearchCard.tsx 106-141, 160-167, 315-350
 * src/lib/pattern-labels.ts 12-37, 68-93 and src/lib/skill-axes.ts 78-86
 * TypeScript and localization descriptors removed. Local keymode switch.
 * Full license: ../ManiaTracker-LICENSE.txt
 */
export const PATTERN_LABEL = {
    jack: "Jack",
    stream: "Stream",
    jumpstream: "Jumpstream",
    handstream: "Handstream",
    stamina: "Stamina",
    chordjack: "Chordjack",
    tech: "Tech",
    ln: "LN",
    speedjack: "Speedjack",
    handjack: "Handjack",
    dumpstream: "Dumpstream",
    quadstream: "Quadstream",
    chordstream: "Chordstream",
    delay: "Delay",
    bracket: "Bracket",
    lngeneral: "LN General",
    lnrelease: "LN Release",
    lninverse: "LN Inverse",
    lntech: "LN Tech",
    lnhybrid: "LN All-round",
    lntechnical: "LN Technical",
    lnwalls: "LN Walls",
    lnspeed: "LN Speed"
};
export const PATTERN_COLOR = {
    jack: "#ec6a9c",
    stream: "#5ab2f2",
    jumpstream: "#46c7b8",
    handstream: "#f3c24a",
    stamina: "#ef9a4d",
    chordjack: "#b483f0",
    tech: "#83cf6b",
    ln: "#f07474",
    speedjack: "#ec6a9c",
    handjack: "#ec6a9c",
    quadstream: "#ec6a9c",
    dumpstream: "#5ab2f2",
    chordstream: "#5ab2f2",
    delay: "#5ab2f2",
    bracket: "#5ab2f2",
    lngeneral: "#f07474",
    lnrelease: "#f07474",
    lninverse: "#f07474",
    lntech: "#f07474",
    lnhybrid: "#f07474",
    lntechnical: "#83cf6b",
    lnwalls: "#c59a5c",
    lnspeed: "#5ab2f2"
};
export const PATTERN_RATING_META = [
    {
        key: "chordstream",
        label: "Chordstream",
        color: "#5ab2f2"
    },
    {
        key: "bracket",
        label: "Bracket",
        color: "#f3c24a"
    },
    {
        key: "delay",
        label: "Delay",
        color: "#46c7b8"
    },
    {
        key: "stream",
        label: "Stream",
        color: "#8f6bd8"
    },
    {
        key: "jack",
        label: "Jack",
        color: "#ec6a9c"
    },
    {
        key: "tech",
        label: "Tech",
        color: "#83cf6b"
    },
    {
        key: "ln",
        label: "LN",
        color: "#f07474"
    }
];
const usesPrism = (keyCount)=>[
        6,
        7,
        8
    ].includes(keyCount);
const PRISM_MIX_SKILLSETS = [
    [
        "Jumpstream",
        "chordstream"
    ],
    [
        "Handstream",
        "bracket"
    ],
    [
        "Chordjack",
        "jack"
    ],
    [
        "Speed",
        "delay"
    ],
    [
        "Technical",
        "tech"
    ]
];
const FOUR_KEY_ONLY_FAMILIES = new Set([
    "jumpstream",
    "handstream",
    "stamina",
    "chordjack"
]);
const PRISM_PATTERN_COLOR = Object.fromEntries(PATTERN_RATING_META.map((meta)=>[
        meta.key,
        meta.color
    ]));
function prismWeights(entry) {
    const weights = new Map();
    const values = PRISM_MIX_SKILLSETS.map(([slot, pattern])=>[
            pattern,
            Number(entry.msd?.[slot] ?? 0)
        ]);
    const top = Math.max(0, ...values.map(([, value])=>value));
    if (!(top > 0)) return weights;
    for (const [pattern, value] of values){
        const weight = Math.max(0, (value / top - 0.6) / 0.4) ** 2.2;
        if (weight > 0.03) weights.set(pattern, weight);
    }
    return weights;
}
export function chartFamily(entry) {
    if (!usesPrism(entry.keyCount)) return entry.primaryPattern;
    if (entry.primaryPattern === "ln" || entry.dan?.family === "ln") return "ln";
    let best = "";
    let bestWeight = 0;
    for (const [pattern, weight] of prismWeights(entry))if (weight > bestWeight) [best, bestWeight] = [
        pattern,
        weight
    ];
    return best || (FOUR_KEY_ONLY_FAMILIES.has(entry.primaryPattern) ? "" : entry.primaryPattern);
}
function secondaryPatterns(entry) {
    if (usesPrism(entry.keyCount)) return [];
    return Object.entries(entry.patterns).filter(([key, value])=>key !== entry.primaryPattern && value >= 0.5).sort((a, b)=>b[1] - a[1]).slice(0, 2).map(([key])=>key);
}
const MIX_FAMILIES = [
    "stream",
    "jumpstream",
    "handstream",
    "stamina",
    "jack",
    "chordjack",
    "tech"
];
export function patternMix(entry) {
    const prism = usesPrism(entry.keyCount);
    const weights = prism ? prismWeights(entry) : new Map();
    if (!prism) {
        for (const family of MIX_FAMILIES){
            const weight = Math.max(0, ((entry.patterns?.[family] ?? 0) - 0.6) / 0.4) ** 2.2;
            if (weight > 0.03) weights.set(family, weight);
        }
    }
    const lnShare = entry.lnShare ?? 0;
    if (lnShare >= 0.15) weights.set("ln", lnShare * 1.2);
    const primary = chartFamily(entry);
    if (PATTERN_LABEL[primary]) {
        const top = Math.max(0, ...weights.values());
        weights.set(primary, Math.max(weights.get(primary) ?? 0, top || 1));
    }
    const total = [
        ...weights.values()
    ].reduce((sum, weight)=>sum + weight, 0);
    if (total <= 0) return [];
    return [
        ...weights.entries()
    ].map(([pattern, weight])=>({
            pattern,
            share: weight / total,
            color: (prism ? PRISM_PATTERN_COLOR[pattern] : undefined) ?? PATTERN_COLOR[pattern] ?? "#cfcfe6"
        })).sort((a, b)=>b.share - a.share || (a.pattern === primary ? -1 : b.pattern === primary ? 1 : 0));
}
export { secondaryPatterns };
