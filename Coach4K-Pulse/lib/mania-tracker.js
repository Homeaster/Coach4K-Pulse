/*! Mania Tracker algorithms | MIT | Copyright (c) 2026 aleju03
 * https://github.com/aleju03/mania-tracker/tree/3be1060c26b3d7e9441f0efbf7489bc93a99a961/algorithms
 * TypeScript type erasure and browser module selection. Player data read from memory.
 * Full license: ../ManiaTracker-LICENSE.txt
 */

// chart/beatmap.ts 1–343
const { parseManiaBeatmap } = (() => {
const DEFAULT_BEAT_LENGTH = 1000;
const SCROLL_MULTIPLIER_EPSILON = 1e-4;
function normalizeKeyCount(value) {
    if (!Number.isFinite(value) || value <= 0) return 4;
    return Math.max(1, Math.min(18, roundHalfEven(value)));
}
function roundHalfEven(value) {
    const floor = Math.floor(value);
    const diff = value - floor;
    if (diff > 0.5) return floor + 1;
    if (diff < 0.5) return floor;
    return floor % 2 === 0 ? floor : floor + 1;
}
function getMostCommonBeatLength(timingPoints, lastObjectTime) {
    if (timingPoints.length === 0) return DEFAULT_BEAT_LENGTH;
    const lastTime = lastObjectTime > 0 ? lastObjectTime : timingPoints.at(-1)?.time ?? 0;
    const durations = new Map();
    for(let i = 0; i < timingPoints.length; i++){
        const point = timingPoints[i];
        if (point.time > lastTime) {
            durations.set(point.beatLength, durations.get(point.beatLength) ?? 0);
            continue;
        }
        const currentTime = i === 0 ? 0 : point.time;
        const nextTime = i === timingPoints.length - 1 ? lastTime : timingPoints[i + 1].time;
        const duration = Math.max(0, nextTime - currentTime);
        const roundedBeatLength = Math.round(point.beatLength * 1000) / 1000;
        durations.set(roundedBeatLength, (durations.get(roundedBeatLength) ?? 0) + duration);
    }
    let mostCommonBeatLength = 0;
    let longestDuration = -1;
    for (const [beatLength, duration] of durations){
        if (duration > longestDuration) {
            mostCommonBeatLength = beatLength;
            longestDuration = duration;
        }
    }
    if (mostCommonBeatLength <= 0) return DEFAULT_BEAT_LENGTH;
    let minBeatLength = Infinity;
    let maxBeatLength = -Infinity;
    for (const point of timingPoints){
        if (point.beatLength < minBeatLength) minBeatLength = point.beatLength;
        if (point.beatLength > maxBeatLength) maxBeatLength = point.beatLength;
    }
    return Math.max(minBeatLength, Math.min(maxBeatLength, mostCommonBeatLength));
}
function buildManiaScrollVelocities(timingPoints, controlPoints, lastObjectTime) {
    if (controlPoints.length === 0 || timingPoints.length === 0) return [];
    const baseBeatLength = getMostCommonBeatLength(timingPoints, lastObjectTime);
    const collapsed = [];
    let currentBeatLength = DEFAULT_BEAT_LENGTH;
    let currentScrollSpeed = 1;
    for (const point of [
        ...controlPoints
    ].sort((a, b)=>a.time - b.time || a.order - b.order)){
        if (point.time > lastObjectTime) break;
        if (point.kind === "timing") currentBeatLength = point.beatLength;
        else currentScrollSpeed = point.scrollSpeed;
        const rawMultiplier = Math.max(0.01, Math.min(20, currentScrollSpeed * baseBeatLength / currentBeatLength));
        const multiplier = Math.abs(rawMultiplier - 1) <= SCROLL_MULTIPLIER_EPSILON ? 1 : rawMultiplier;
        const previous = collapsed[collapsed.length - 1];
        if (previous && previous.time === point.time) {
            previous.multiplier = multiplier;
        } else {
            collapsed.push({
                time: point.time,
                multiplier
            });
        }
    }
    const output = [];
    let previousMultiplier = 1;
    for (const point of collapsed){
        if (Math.abs(point.multiplier - previousMultiplier) <= SCROLL_MULTIPLIER_EPSILON) continue;
        output.push(point);
        previousMultiplier = point.multiplier;
    }
    return output;
}
function legacyManiaSliderEndTime(startTime, length, spanCount, sliderMultiplier, timing) {
    let redBeatLength = null;
    let velocityBeatLength = null;
    for (const point of timing){
        if (point.time > startTime) break;
        if (point.green) {
            velocityBeatLength = point.beatLength;
        } else {
            redBeatLength = point.beatLength;
            velocityBeatLength = null;
        }
    }
    const timingBeatLength = redBeatLength ?? timing.find((point)=>!point.green)?.beatLength ?? DEFAULT_BEAT_LENGTH;
    const multiplier = velocityBeatLength != null ? Math.min(Math.max(Math.fround(-velocityBeatLength), 10), 10000) / 100 : 1;
    return Math.floor(startTime + length * timingBeatLength * multiplier * spanCount * 0.01 / sliderMultiplier);
}
function parseManiaBeatmap(content) {
    const lines = content.split("\n").map((l)=>l.trim());
    let title = "";
    let artist = "";
    let version = "";
    let creator = "";
    let circleSize = 4;
    let overallDifficulty = 8;
    let beatmapsetId = null;
    let audioFilename = "";
    let previewTime = 0;
    let backgroundFilename = "";
    let section = "";
    const notes = [];
    const breakPeriods = [];
    const timingPoints = [];
    const controlPoints = [];
    let controlPointOrder = 0;
    const sliderTiming = [];
    let sliderMultiplier = 1.4;
    const pendingSliders = [];
    for (const line of lines){
        if (line.startsWith("[") && line.endsWith("]")) {
            section = line.slice(1, -1);
            continue;
        }
        if (section === "General") {
            if (line.startsWith("AudioFilename:")) audioFilename = line.slice(14).trim();
            if (line.startsWith("PreviewTime:")) previewTime = parseInt(line.split(":")[1].trim(), 10) || 0;
        }
        if (section === "Metadata") {
            if (line.startsWith("Title:")) title = line.slice(6).trim();
            if (line.startsWith("Artist:")) artist = line.slice(7).trim();
            if (line.startsWith("Version:")) version = line.slice(8).trim();
            if (line.startsWith("Creator:")) creator = line.slice(8).trim();
            if (line.startsWith("BeatmapSetID:")) {
                const parsed = Number(line.slice(13).trim());
                beatmapsetId = Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
            }
        }
        if (section === "Events") {
            if (!backgroundFilename) {
                const match = line.match(/^0,0,"([^"]+)"/);
                if (match) backgroundFilename = match[1];
            }
            const breakMatch = line.match(/^2,(\d+),(\d+)/);
            if (breakMatch) {
                const startTime = Number(breakMatch[1]);
                const endTime = Number(breakMatch[2]);
                if (endTime > startTime) breakPeriods.push({
                    startTime,
                    endTime
                });
            }
        }
        if (section === "Difficulty") {
            if (line.startsWith("CircleSize:")) circleSize = parseFloat(line.split(":")[1].trim());
            if (line.startsWith("OverallDifficulty:")) overallDifficulty = parseFloat(line.split(":")[1].trim());
            if (line.startsWith("SliderMultiplier:")) {
                const parsed = parseFloat(line.split(":")[1].trim());
                if (Number.isFinite(parsed)) sliderMultiplier = Math.min(Math.max(parsed, 0.4), 3.6);
            }
        }
        if (section === "TimingPoints" && line.includes(",")) {
            const parts = line.split(",");
            if (parts.length >= 2) {
                const time = parseFloat(parts[0]);
                const beatLength = parseFloat(parts[1]);
                const uninherited = parts.length < 7 || parts[6].trim() !== "0";
                if (Number.isFinite(time) && Number.isFinite(beatLength) && beatLength !== 0) {
                    sliderTiming.push({
                        time,
                        beatLength,
                        green: beatLength < 0
                    });
                }
                if (beatLength > 0 && uninherited) {
                    timingPoints.push({
                        time,
                        beatLength
                    });
                    controlPoints.push({
                        kind: "timing",
                        order: controlPointOrder++,
                        time,
                        beatLength
                    });
                    controlPoints.push({
                        kind: "effect",
                        order: controlPointOrder++,
                        time,
                        scrollSpeed: 1
                    });
                } else if (beatLength < 0 && !uninherited) {
                    controlPoints.push({
                        kind: "effect",
                        order: controlPointOrder++,
                        time,
                        scrollSpeed: Math.max(0.01, Math.min(20, -100 / beatLength))
                    });
                }
            }
        }
        if (section === "HitObjects" && line.includes(",")) {
            const parts = line.split(",");
            if (parts.length >= 5) {
                const x = parseInt(parts[0], 10);
                const time = parseInt(parts[2], 10);
                if (!Number.isFinite(time)) continue;
                const type = parseInt(parts[3], 10);
                const keyCount = normalizeKeyCount(circleSize);
                const column = Math.floor(x * keyCount / 512);
                let isHold = (type & 128) !== 0;
                let endTime = time;
                if (isHold && parts.length >= 6) {
                    const extras = parts[5].split(":");
                    endTime = parseInt(extras[0], 10) || time;
                } else if (type & 8) {
                    const spinnerEnd = parseInt(parts[5] ?? "", 10);
                    if (Number.isFinite(spinnerEnd) && spinnerEnd > time) {
                        isHold = true;
                        endTime = spinnerEnd;
                    }
                }
                const note = {
                    column: Math.min(column, keyCount - 1),
                    time,
                    endTime,
                    isHold
                };
                if (!isHold && type & 2 && parts.length >= 8) {
                    const repeats = parseInt(parts[6], 10);
                    const length = parseFloat(parts[7]);
                    if (Number.isFinite(length) && length > 0) {
                        pendingSliders.push({
                            note,
                            length,
                            spanCount: Math.max(1, Number.isFinite(repeats) ? repeats : 1)
                        });
                    }
                }
                notes.push(note);
            }
        }
    }
    if (pendingSliders.length > 0) {
        sliderTiming.sort((a, b)=>a.time - b.time);
        for (const { note, length, spanCount } of pendingSliders){
            const endTime = legacyManiaSliderEndTime(note.time, length, spanCount, sliderMultiplier, sliderTiming);
            if (endTime > note.time) {
                note.endTime = endTime;
                note.isHold = true;
            }
        }
    }
    const bpm = timingPoints.length > 0 ? Math.round(60000 / timingPoints[0].beatLength) : 0;
    let totalLength = 0;
    for (const n of notes){
        if (n.endTime > totalLength) totalLength = n.endTime;
    }
    const sortedNotes = notes.sort((a, b)=>a.time - b.time);
    return {
        title,
        artist,
        version,
        creator,
        keyCount: normalizeKeyCount(circleSize),
        od: overallDifficulty,
        bpm,
        notes: sortedNotes,
        totalLength,
        beatmapsetId,
        audioFilename,
        previewTime,
        backgroundFilename,
        breakPeriods,
        scrollVelocities: buildManiaScrollVelocities(timingPoints, controlPoints, totalLength),
        timingPoints
    };
}
return { parseManiaBeatmap }
})()

// dan-estimator/math.ts 1–141
const { clamp01, minGate, quantile, average, bucketEntropy, bucketValues, countInWindow, quantiles, raoQuadraticEntropyLog, strainSpikiness } = (() => {
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function clamp01(value) {
    return clamp(value, 0, 1);
}
function gateWhen(condition, value) {
    return condition ? value : 0;
}
function minGate(...values) {
    return clamp01(Math.min(...values));
}
function quantile(values, q) {
    if (!values.length) return 0;
    const index = quantileIndex(values.length, q);
    const copy = [
        ...values
    ];
    return quickselect(copy, index);
}
function quantiles(values, qs) {
    if (!values.length) return qs.map(()=>0);
    const sorted = [
        ...values
    ].sort((a, b)=>a - b);
    return qs.map((q)=>sorted[quantileIndex(sorted.length, q)]);
}
function quantileIndex(length, q) {
    return Math.min(length - 1, Math.max(0, Math.floor((length - 1) * q)));
}
function quickselect(values, target) {
    let left = 0;
    let right = values.length - 1;
    while(left < right){
        const pivotIndex = partition(values, left, right, Math.floor((left + right) / 2));
        if (target === pivotIndex) return values[target];
        if (target < pivotIndex) right = pivotIndex - 1;
        else left = pivotIndex + 1;
    }
    return values[left];
}
function partition(values, left, right, pivotIndex) {
    const pivotValue = values[pivotIndex];
    [values[pivotIndex], values[right]] = [
        values[right],
        values[pivotIndex]
    ];
    let storeIndex = left;
    for(let index = left; index < right; index++){
        if (values[index] < pivotValue) {
            [values[storeIndex], values[index]] = [
                values[index],
                values[storeIndex]
            ];
            storeIndex++;
        }
    }
    [values[right], values[storeIndex]] = [
        values[storeIndex],
        values[right]
    ];
    return storeIndex;
}
function countInWindow(times, windowMs) {
    let best = 0;
    let start = 0;
    for(let end = 0; end < times.length; end++){
        while(times[end] - times[start] > windowMs)start++;
        best = Math.max(best, end - start + 1);
    }
    return best;
}
function average(values) {
    if (!values.length) return 0;
    return values.reduce((sum, value)=>sum + value, 0) / values.length;
}
function bucketEntropy(values, bucketSize) {
    if (!values.length || bucketSize <= 0) return 0;
    const buckets = new Map();
    for (const value of values){
        const bucket = Math.round(value / bucketSize) * bucketSize;
        buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1);
    }
    let entropy = 0;
    for (const count of buckets.values()){
        const probability = count / values.length;
        entropy -= probability * Math.log2(probability);
    }
    return entropy;
}
function bucketValues(values, bucketSize) {
    if (bucketSize <= 0) return values;
    return values.map((value)=>Math.round(value / bucketSize) * bucketSize);
}
function raoQuadraticEntropyLog(values, logIterations) {
    if (values.length < 2) return 0;
    const counts = new Map();
    for (const value of values){
        counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const entries = [
        ...counts.entries()
    ];
    const total = values.length;
    let entropy = 0;
    for (const [left, leftCount] of entries){
        for (const [right, rightCount] of entries){
            let distance = Math.abs(left - right);
            for(let i = 0; i < logIterations; i++){
                distance = Math.log1p(distance);
            }
            entropy += leftCount / total * (rightCount / total) * distance;
        }
    }
    return entropy;
}
function powerMean(values, weights, exponent) {
    if (!values.length) return 0;
    const weightSum = weights.reduce((sum, weight)=>sum + weight, 0);
    if (weightSum <= 0) return 0;
    return (values.reduce((sum, value, index)=>sum + value ** exponent * weights[index], 0) / weightSum) ** (1 / exponent);
}
function strainSpikiness(values, weights) {
    if (values.length < 3) return 0;
    const mean = powerMean(values, weights, 5);
    if (mean <= 0) return 0;
    const weightSum = weights.reduce((sum, weight)=>sum + weight, 0);
    if (weightSum <= 0) return 0;
    const variance = values.reduce((sum, value, index)=>{
        const diff = value ** 8 - mean ** 8;
        return sum + diff * diff * weights[index];
    }, 0) / weightSum;
    return Math.sqrt(variance ** (1 / 8)) / mean;
}
return { clamp01, minGate, quantile, average, bucketEntropy, bucketValues, countInWindow, quantiles, raoQuadraticEntropyLog, strainSpikiness }
})()

// dan-estimator/labels.ts 86–89
const { getInputRate } = (() => {
function getInputRate(input) {
    const rate = Number(input.rate);
    return Number.isFinite(rate) && rate > 0.4 && rate < 2.5 ? rate : 1;
}
return { getInputRate }
})()

// dan-estimator/features.ts 1–457
const { extractDanFeatures } = (() => {
function getRatedNotes(map, rate) {
    const notes = [];
    for (const note of map.notes){
        if (note.column < 0 || note.column >= map.keyCount) continue;
        notes.push(rate === 1 ? note : {
            ...note,
            time: note.time / rate,
            endTime: note.endTime / rate
        });
    }
    return notes;
}
function groupNotesByTime(notes) {
    const rows = new Map();
    for (const note of notes){
        const row = rows.get(note.time);
        if (row) row.push(note);
        else rows.set(note.time, [
            note
        ]);
    }
    return [
        ...rows.entries()
    ].sort((a, b)=>a[0] - b[0]);
}
function bitCount(value) {
    let count = 0;
    let remaining = value;
    while(remaining > 0){
        count += remaining & 1;
        remaining >>= 1;
    }
    return count;
}
function numericNgramRepeatRatio(values, size, base) {
    if (values.length < size + 1) return 0;
    const seen = new Set();
    let repeated = 0;
    let total = 0;
    for(let index = 0; index <= values.length - size; index++){
        let key = 0;
        for(let offset = 0; offset < size; offset++){
            key = key * base + values[index + offset];
        }
        if (seen.has(key)) repeated++;
        else seen.add(key);
        total++;
    }
    return total ? repeated / total : 0;
}
function adjacentNgramRepeatRatio(values, size) {
    if (values.length < size * 2) return 0;
    let repeated = 0;
    let total = 0;
    for(let index = size; index <= values.length - size; index++){
        total++;
        let matches = true;
        for(let offset = 0; offset < size; offset++){
            if (values[index + offset] !== values[index - size + offset]) {
                matches = false;
                break;
            }
        }
        if (matches) repeated++;
    }
    return total ? repeated / total : 0;
}
function sampledWindowNps(noteTimes, windowMs, durationMs) {
    if (noteTimes.length === 0 || durationMs <= 0) return [];
    const samples = [];
    let left = 0;
    let right = 0;
    for(let start = 0; start <= durationMs; start += 1000){
        while(left < noteTimes.length && noteTimes[left] < start)left++;
        while(right < noteTimes.length && noteTimes[right] < start + windowMs)right++;
        samples.push((right - left) / (windowMs / 1000));
    }
    return samples;
}
const SNAP_DIVISORS = [
    1,
    2,
    3,
    4,
    6,
    8,
    12,
    16,
    24,
    32
];
function gapSnapDivisor(gapMs, beatLengthMs) {
    const tolerance = 2 + gapMs * 0.01;
    for (const divisor of SNAP_DIVISORS){
        const unit = beatLengthMs / divisor;
        const steps = Math.round(gapMs / unit);
        if (steps >= 1 && Math.abs(steps * unit - gapMs) <= tolerance) return divisor;
    }
    return 0;
}
function offGridRowShare(map) {
    const timingPoints = (map.timingPoints ?? []).filter((point)=>Number.isFinite(point.time) && point.beatLength > 0).sort((a, b)=>a.time - b.time);
    const fallbackBeatLength = map.bpm > 0 ? 60000 / map.bpm : Infinity;
    const rows = groupNotesByTime(map.notes.filter((note)=>note.column >= 0 && note.column < map.keyCount));
    if (rows.length < 2) return 0;
    let offGrid = 0;
    let timingIndex = 0;
    for(let i = 1; i < rows.length; i++){
        const time = rows[i][0];
        while(timingIndex + 1 < timingPoints.length && timingPoints[timingIndex + 1].time <= time + 1)timingIndex++;
        const beatLength = timingPoints.length > 0 && timingPoints[timingIndex].time <= time + 1 ? timingPoints[timingIndex].beatLength : timingPoints[0]?.beatLength ?? fallbackBeatLength;
        const gap = time - rows[i - 1][0];
        if (gap <= 55) {
            offGrid++;
            continue;
        }
        if (gap > beatLength) continue;
        const divisor = gapSnapDivisor(gap, beatLength);
        if (divisor >= 6 || divisor === 0 && gap <= beatLength / 2) offGrid++;
    }
    return offGrid / rows.length;
}
function extractDanFeatures(map, input, rate) {
    const notes = getRatedNotes(map, rate);
    const warnings = [];
    const noteTimes = [];
    const releaseTimes = [];
    const holdDurations = [];
    const holdEvents = [];
    let holdNoteCount = 0;
    let totalHoldMs = 0;
    let noteTimesSorted = true;
    let releaseTimesSorted = true;
    let previousNoteTime = -Infinity;
    let previousReleaseTime = -Infinity;
    for (const note of notes){
        if (note.time < previousNoteTime) noteTimesSorted = false;
        previousNoteTime = note.time;
        noteTimes.push(note.time);
        if (note.isHold) {
            holdNoteCount++;
            if (note.endTime > note.time) {
                const holdDuration = note.endTime - note.time;
                holdDurations.push(holdDuration);
                totalHoldMs += holdDuration;
                if (note.endTime < previousReleaseTime) releaseTimesSorted = false;
                previousReleaseTime = note.endTime;
                releaseTimes.push(note.endTime);
                holdEvents.push({
                    time: note.time,
                    delta: 1
                }, {
                    time: note.endTime,
                    delta: -1
                });
            }
        }
    }
    if (!noteTimesSorted) noteTimes.sort((a, b)=>a - b);
    if (!releaseTimesSorted) releaseTimes.sort((a, b)=>a - b);
    const durationMs = Math.max(input.totalLength ? input.totalLength * 1000 / rate : 0, map.totalLength / rate, noteTimes.at(-1) ?? 0);
    if (notes.length < 50 || durationMs <= 0) {
        warnings.push("This map has very little note data, so the estimate is low confidence.");
    }
    const orderedRows = groupNotesByTime(notes);
    const holdRatio = notes.length ? holdNoteCount / notes.length : 0;
    const lastByColumn = Array.from({
        length: Math.max(1, map.keyCount)
    }, ()=>-Infinity);
    const jackValues = [];
    const streamValues = [];
    const jumpstreamValues = [];
    const rowDensities = [];
    const rowDensityWeights = [];
    const rowIntervals = [];
    const rowRates = [];
    const columnIntervals = [];
    const columnRates = [];
    const tailIntervals = [];
    const tailRates = [];
    const columnCounts = Array.from({
        length: Math.max(1, map.keyCount)
    }, ()=>0);
    let chordRows = 0;
    let twoNoteChordRows = 0;
    let holdRows = 0;
    let lnChordRows = 0;
    let longGapCount = 0;
    let longGapMs = 0;
    let fastRowCount = 0;
    let directionChanges = 0;
    let previousColumn = null;
    let previousDirection = 0;
    let previousChordSize = 0;
    let chordSizeChanges = 0;
    let previousRowTime = null;
    let previousRowMask = null;
    let rowMaskTwoBack = null;
    let repeatedRowPatterns = 0;
    let alternatingRowPatterns = 0;
    let chordPairCount = 0;
    let chordPairOverlapCount = 0;
    let adjacentColumnRehitNotes = 0;
    let twoBackColumnRehitNotes = 0;
    let rowPatternChangeSum = 0;
    const rowMasks = [];
    const rowTimes = [];
    const rowSignatures = [];
    const rowMaskBase = Math.max(32, 2 ** Math.max(1, map.keyCount) + 1);
    const rowSignatureBase = rowMaskBase * 256;
    for (const [time, rowNotes] of orderedRows){
        const columns = [];
        let rowMask = 0;
        let rowHasHold = false;
        for (const note of rowNotes){
            columns.push(note.column);
            rowMask |= 1 << note.column;
            if (note.isHold) rowHasHold = true;
        }
        columns.sort((a, b)=>a - b);
        if (columns.length >= 2) chordRows++;
        if (columns.length === 2) twoNoteChordRows++;
        if (rowHasHold) {
            holdRows++;
            if (columns.length >= 2) lnChordRows++;
        }
        if (previousRowMask != null && previousChordSize >= 2 && columns.length >= 2 && previousRowTime != null && time - previousRowTime < 1000) {
            chordPairCount++;
            if ((rowMask & previousRowMask) !== 0) chordPairOverlapCount++;
        }
        rowMasks.push(rowMask);
        rowTimes.push(time);
        if (previousRowMask != null) {
            if (previousRowTime != null && time - previousRowTime <= 500) {
                adjacentColumnRehitNotes += bitCount(rowMask & previousRowMask);
            }
            if (rowMask === previousRowMask) repeatedRowPatterns++;
            rowPatternChangeSum += bitCount(rowMask ^ previousRowMask) / Math.max(1, map.keyCount);
        }
        if (rowMaskTwoBack != null && rowTimes.length >= 3 && time - rowTimes[rowTimes.length - 3] <= 500) {
            twoBackColumnRehitNotes += bitCount(rowMask & rowMaskTwoBack);
        }
        if (rowMaskTwoBack != null && rowMask === rowMaskTwoBack) alternatingRowPatterns++;
        rowMaskTwoBack = previousRowMask;
        previousRowMask = rowMask;
        for (const column of columns){
            columnCounts[column]++;
        }
        if (previousChordSize && previousChordSize !== columns.length) chordSizeChanges++;
        let intervalBucket = 0;
        if (previousRowTime != null) {
            const rowDelta = time - previousRowTime;
            if (rowDelta >= 2500) {
                longGapCount++;
                longGapMs += rowDelta;
            }
            if (rowDelta > 0 && rowDelta < 1200) {
                rowIntervals.push(rowDelta);
                rowRates.push(1000 / rowDelta);
                rowDensities.push(columns.length * 1000 / rowDelta);
                rowDensityWeights.push(Math.max(1, rowDelta));
                if (columns.length === 2) jumpstreamValues.push(Math.min(60, columns.length * 1000 / rowDelta));
                if (rowDelta <= 80) fastRowCount++;
                intervalBucket = Math.round(rowDelta / 5);
            } else {
                intervalBucket = -1;
            }
        }
        rowSignatures.push(rowMask * 256 + intervalBucket + 1);
        previousChordSize = columns.length;
        previousRowTime = time;
        for (const column of columns){
            const sameDelta = time - lastByColumn[column];
            if (sameDelta > 0 && sameDelta < 1000) {
                jackValues.push(Math.min(230, 15000 / sameDelta));
            }
            if (sameDelta > 0 && sameDelta < 1600) {
                columnIntervals.push(sameDelta);
                columnRates.push(1000 / sameDelta);
            }
            const leftNeighbor = column - 1;
            if (leftNeighbor >= 0) {
                const delta = time - lastByColumn[leftNeighbor];
                if (delta > 0 && delta < 260) {
                    streamValues.push((260 - delta) / 35);
                }
            }
            const rightNeighbor = column + 1;
            if (rightNeighbor < map.keyCount) {
                const delta = time - lastByColumn[rightNeighbor];
                if (delta > 0 && delta < 260) {
                    streamValues.push((260 - delta) / 35);
                }
            }
            if (previousColumn != null) {
                const direction = Math.sign(column - previousColumn);
                if (direction && previousDirection && direction !== previousDirection) directionChanges++;
                if (direction) previousDirection = direction;
            }
            previousColumn = column;
            lastByColumn[column] = time;
        }
    }
    for(let i = 1; i < releaseTimes.length; i++){
        const tailDelta = releaseTimes[i] - releaseTimes[i - 1];
        if (tailDelta > 0 && tailDelta < 1600) {
            tailIntervals.push(tailDelta);
            tailRates.push(1000 / tailDelta);
        }
    }
    const chordRatio = orderedRows.length ? chordRows / orderedRows.length : 0;
    const twoNoteChordRatio = orderedRows.length ? twoNoteChordRows / orderedRows.length : 0;
    const peakNps1s = countInWindow(noteTimes, 1000);
    const peakNps5s = countInWindow(noteTimes, 5000) / 5;
    const nps5sSamples = sampledWindowNps(noteTimes, 5000, durationMs);
    const [nps5sP50, nps5sP90, nps5sP95] = quantiles(nps5sSamples, [
        0.5,
        0.9,
        0.95
    ]);
    const sustainedNps10s = countInWindow(noteTimes, 10000) / 10;
    const sustainedNps30s = countInWindow(noteTimes, 30000) / 30;
    const sustainedNps60s = countInWindow(noteTimes, 60000) / 60;
    const noteSpanMs = noteTimes.length >= 2 ? Math.max(1, noteTimes[noteTimes.length - 1] - noteTimes[0]) : durationMs;
    const activeNps = notes.length / Math.max(1, noteSpanMs / 1000);
    const longGapRatio = durationMs > 0 ? longGapMs / durationMs : 0;
    const jackPressure = quantile(jackValues, 0.92);
    const streamPressure = quantile(streamValues, 0.9);
    const jumpstreamPressure = quantile(jumpstreamValues, 0.9);
    const burstDensity = quantile(rowDensities, 0.9);
    const rowBurstPressure = quantile(rowRates, 0.9);
    const fastRowRatio = rowIntervals.length ? fastRowCount / rowIntervals.length : 0;
    const rowIntervalEntropy = bucketEntropy(rowIntervals, 5);
    const offGridShare = offGridRowShare(map);
    const rowPatternEntropy = bucketEntropy(rowMasks, 1);
    const rowPatternVariety = rowMasks.length ? new Set(rowMasks).size / Math.min(rowMasks.length, 2 ** Math.max(1, map.keyCount)) : 0;
    const rowMotifRepeatRatio = numericNgramRepeatRatio(rowMasks, 4, rowMaskBase);
    const rhythmMotifRepeatRatio = numericNgramRepeatRatio(rowSignatures, 4, rowSignatureBase);
    const adjacentMotifRepeatRatio = adjacentNgramRepeatRatio(rowSignatures, 4);
    const repeatedRowPatternRatio = orderedRows.length > 1 ? repeatedRowPatterns / (orderedRows.length - 1) : 0;
    const alternatingRowPatternRatio = orderedRows.length > 2 ? alternatingRowPatterns / (orderedRows.length - 2) : 0;
    const rowPatternChangeRate = orderedRows.length > 1 ? rowPatternChangeSum / (orderedRows.length - 1) : 0;
    const patternVariety = 0.5 * raoQuadraticEntropyLog(bucketValues(rowIntervals, 5), 1) + 1.125 * raoQuadraticEntropyLog(bucketValues(columnIntervals, 5), 2) + 0.11 * raoQuadraticEntropyLog(bucketValues(tailIntervals, 5), 1);
    const spikiness = strainSpikiness(rowDensities, rowDensityWeights);
    const sustainedPressureRatio = sustainedNps10s / Math.max(1, peakNps1s, peakNps5s);
    const averageColumnCount = average(columnCounts);
    const columnImbalance = averageColumnCount > 0 ? columnCounts.reduce((sum, count)=>sum + Math.abs(count - averageColumnCount), 0) / (columnCounts.length * averageColumnCount) : 0;
    const anchorPressure = columnImbalance * (0.5 + Math.min(1.5, jackPressure / 150)) + Math.max(0, quantile(columnRates, 0.9) - 7) * 0.04;
    const lnReleasePressure = releaseTimes.length ? countInWindow(releaseTimes, 5000) / 5 + quantile(tailRates, 0.9) * 0.15 : 0;
    const lnDensity = durationMs > 0 ? totalHoldMs / (durationMs * Math.max(1, map.keyCount)) : 0;
    const lnChordPressure = holdRows ? lnChordRows / holdRows : 0;
    const lnHoldDurationAvg = average(holdDurations);
    const lnHoldDurationP90 = quantile(holdDurations, 0.9);
    holdEvents.sort((left, right)=>left.time - right.time || right.delta - left.delta);
    let activeHolds = 0;
    let activeHoldPeak = 0;
    let activeHoldArea = 0;
    let previousHoldEventTime = holdEvents[0]?.time ?? 0;
    for (const event of holdEvents){
        activeHoldArea += Math.max(0, event.time - previousHoldEventTime) * activeHolds;
        activeHolds = Math.max(0, activeHolds + event.delta);
        activeHoldPeak = Math.max(activeHoldPeak, activeHolds);
        previousHoldEventTime = event.time;
    }
    const averageActiveHolds = durationMs > 0 ? activeHoldArea / durationMs : 0;
    const lnOverlapPressure = averageActiveHolds + activeHoldPeak * 0.35;
    const chordSizeChangeRate = orderedRows.length ? chordSizeChanges / orderedRows.length : 0;
    const directionChangeRate = notes.length ? directionChanges / notes.length : 0;
    const chordjackPressure = jackPressure * (0.28 + chordRatio * 1.35) + burstDensity * chordRatio * 0.6;
    const chordColumnOverlapRatio = chordPairCount ? chordPairOverlapCount / chordPairCount : 0;
    const adjacentColumnRehitShare = notes.length ? adjacentColumnRehitNotes / notes.length : 0;
    const twoBackColumnRehitShare = notes.length ? twoBackColumnRehitNotes / notes.length : 0;
    const twoBackColumnRehitExcess = twoBackColumnRehitShare - adjacentColumnRehitShare;
    const techPressure = orderedRows.length ? directionChanges / orderedRows.length * 4.4 + chordSizeChanges / orderedRows.length * 3.5 + chordRatio * 1.6 + average(rowDensities) * 0.018 : 0;
    return {
        notes,
        noteTimes,
        durationMs,
        orderedRows,
        warnings,
        metrics: {
            keyCount: map.keyCount,
            noteCount: notes.length,
            durationMs,
            holdRatio,
            chordRatio,
            twoNoteChordRatio,
            peakNps1s,
            peakNps5s,
            nps5sP50,
            nps5sP90,
            nps5sP95,
            sustainedNps10s,
            sustainedNps30s,
            sustainedNps60s,
            activeNps,
            longGapRatio,
            longGapCount,
            jackPressure,
            streamPressure,
            jumpstreamPressure,
            chordjackPressure,
            chordColumnOverlapRatio,
            adjacentColumnRehitShare,
            twoBackColumnRehitShare,
            twoBackColumnRehitExcess,
            techPressure,
            rowBurstPressure,
            fastRowRatio,
            rowIntervalEntropy,
            offGridRowShare: offGridShare,
            patternVariety,
            rowPatternEntropy,
            rowPatternVariety,
            repeatedRowPatternRatio,
            alternatingRowPatternRatio,
            rowPatternChangeRate,
            rowMotifRepeatRatio,
            rhythmMotifRepeatRatio,
            adjacentMotifRepeatRatio,
            strainSpikiness: spikiness,
            sustainedPressureRatio,
            anchorPressure,
            lnReleasePressure,
            lnDensity,
            lnOverlapPressure,
            lnChordPressure,
            lnHoldDurationAvg,
            lnHoldDurationP90,
            chordSizeChangeRate,
            directionChangeRate,
            staminaPressure: sustainedNps10s
        }
    };
}
return { extractDanFeatures }
})()

// dan-estimator/ln.ts 246–252
const { lnPrimaryMinRatioFor } = (() => {
const LN_PRIMARY_MIN_RATIO = 0.45;
const LN_PRIMARY_7K_MIN_RATIO = 0.375;
function lnPrimaryMinRatioFor(keyCount) {
    return keyCount === 7 ? LN_PRIMARY_7K_MIN_RATIO : LN_PRIMARY_MIN_RATIO;
}
return { lnPrimaryMinRatioFor }
})()

// vibro/detection.ts 4–6, 264–279
const { detectLnVibro } = (() => {
const LN_VIBRO_MIN_ROWS = 150;
const LN_VIBRO_MIN_HOLD_RATIO = 0.5;
const LN_VIBRO_MAX_P75_ROW_GAP_MS = 40;
function detectLnVibro(map, rate = 1) {
    let holds = 0;
    const rowTimes = new Set();
    for (const note of map.notes){
        if (note.isHold && note.endTime > note.time) holds++;
        rowTimes.add(note.time);
    }
    if (map.notes.length === 0 || rowTimes.size < LN_VIBRO_MIN_ROWS) return false;
    if (holds / map.notes.length < LN_VIBRO_MIN_HOLD_RATIO) return false;
    const times = [
        ...rowTimes
    ].sort((a, b)=>a - b);
    const gaps = [];
    for(let index = 1; index < times.length; index++)gaps.push(times[index] - times[index - 1]);
    gaps.sort((a, b)=>a - b);
    const p75 = gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * 0.75))];
    return p75 <= LN_VIBRO_MAX_P75_ROW_GAP_MS * rate;
}
return { detectLnVibro }
})()

// dan-estimator/ln-effective.ts 1–383
const { LN_SAME_MOTION_TOLERANCE_MS, LN_MIN_WORK_SHARE, readEffectiveHolds, analyzeEffectiveLn, chartIsLn } = (() => {
const RELEASE_WINDOW_MULTIPLIER = 1.5;
const GREAT_WINDOW_BASE_MS = 64;
const OD_WINDOW_STEP_MS = 3;
const ASSUMED_OD = 8;
const LN_IDENTITY_MIN_OD = 5;
const LN_MIN_WORK_SHARE = 0.1;
const LN_SAME_MOTION_TOLERANCE_MS = 20;
const WINDOW_MS = 10_000;
const WINDOW_MIN_NOTES = 8;
const LN_EFFECTIVE_KEY_COUNTS = new Set([
    4
]);
const LN_EFFECTIVE_MODEL_VERSION = 15;
const LN_EFFECTIVE_MIN_RATIO = 0.4;
const LN_CHAINED_MIN_RATIO = 0.6;
const TAP_MEDIAN_BASE_MS = 36;
const TAP_MEDIAN_PER_GAP = 0.213;
const TAP_MEDIAN_MAX_MS = 80;
const TAP_LOG_SPREAD = 0.29;
const LN_TRACKED_MIN_SHARE = 0.1;
const LN_TAP_GATE_CHAIN_EXEMPT_SHARE = 0.1;
const LN_TAP_GATE_CHAIN_EXEMPT_LONG_SHARE = 0.15;
const LN_HELD_PEAK_QUANTILE = 0.9;
const LN_HELD_PEAK_MIN_PINNED_SHARE = 0.15;
const LN_HELD_PEAK_MIN_UNDER_HOLD_SHARE = 0.08;
function chartIsLn(keyCount, shares) {
    const share = chartLnShareFor(keyCount, shares);
    if (share == null) return null;
    const onEffective = keyCount != null && LN_EFFECTIVE_KEY_COUNTS.has(keyCount) && shares.lnEffectiveRatio != null && Number.isFinite(Number(shares.lnEffectiveRatio));
    if (!onEffective) return share >= lnPrimaryMinRatioFor(keyCount);
    const holdShare = shares.lnRatio == null ? Number.NaN : Number(shares.lnRatio);
    if (!Number.isFinite(holdShare)) return null;
    return Math.max(0, Math.min(1, holdShare)) >= lnPrimaryMinRatioFor(keyCount) && share >= LN_EFFECTIVE_MIN_RATIO;
}
function releaseGreatWindowMs(od) {
    const clamped = od != null && Number.isFinite(Number(od)) ? Math.max(0, Math.min(10, Number(od))) : ASSUMED_OD;
    return RELEASE_WINDOW_MULTIPLIER * (GREAT_WINDOW_BASE_MS - OD_WINDOW_STEP_MS * clamped);
}
function chartLnShareFor(keyCount, shares) {
    const effective = shares.lnEffectiveRatio == null ? Number.NaN : Number(shares.lnEffectiveRatio);
    if (keyCount != null && LN_EFFECTIVE_KEY_COUNTS.has(keyCount) && Number.isFinite(effective)) {
        return Math.max(0, Math.min(1, effective));
    }
    const raw = shares.lnRatio == null ? Number.NaN : Number(shares.lnRatio);
    return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : null;
}
function lowerBound(sorted, value) {
    let lo = 0, hi = sorted.length;
    while(lo < hi){
        const mid = lo + hi >>> 1;
        if (sorted[mid] < value) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}
const playedRate = (rate)=>Number.isFinite(Number(rate)) && Number(rate) > 0 ? Number(rate) : 1;
function isLnVibroChart(notes, options) {
    const keyCount = options.keyCount ?? notes.reduce((max, note)=>Math.max(max, note.column + 1), 0);
    return detectLnVibro({
        keyCount,
        notes
    }, playedRate(options.rate));
}
function sortChart(notes) {
    const order = notes.map((_, index)=>index).sort((a, b)=>notes[a].time - notes[b].time);
    const lanes = new Map();
    for (const index of order){
        const lane = lanes.get(notes[index].column);
        if (lane) lane.push(index);
        else lanes.set(notes[index].column, [
            index
        ]);
    }
    return {
        notes,
        order,
        lanes: [
            ...lanes.values()
        ]
    };
}
function judgeHolds({ notes, order, lanes }, rate, windowMs, lnVibro) {
    const tolerance = LN_SAME_MOTION_TOLERANCE_MS;
    const chained = new Set();
    for (const lane of lnVibro ? [] : lanes){
        let run = [];
        const flush = ()=>{
            if (run.length >= 2) for (const index of run)chained.add(index);
            run = [];
        };
        for(let i = 0; i + 1 < lane.length; i += 1){
            const note = notes[lane[i]], next = notes[lane[i + 1]];
            const duration = (note.endTime - note.time) / rate;
            const gap = (next.time - note.endTime) / rate;
            if (note.isHold && next.isHold && next.endTime > next.time && duration >= windowMs - tolerance && duration > 0 && gap >= 0 && gap <= windowMs) run.push(lane[i]);
            else flush();
        }
        flush();
    }
    const headTimes = order.map((index)=>notes[index].time / rate);
    const verdict = (kind, inChain)=>({
            kind,
            effective: kind === "long" || kind === "chained",
            inChain
        });
    return notes.map((note, index)=>{
        if (!note.isHold || !(note.endTime > note.time)) return null;
        const start = note.time / rate, end = note.endTime / rate;
        const inChain = chained.has(index);
        if (end - start > windowMs) return verdict("long", inChain);
        if (inChain) return verdict("chained", inChain);
        for(let i = lowerBound(headTimes, start + tolerance); i < headTimes.length && headTimes[i] < end - tolerance; i += 1){
            if (notes[order[i]].column !== note.column) return verdict("shortSpanning", inChain);
        }
        return verdict("short", inChain);
    });
}
function erf(x) {
    const t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x >= 0 ? y : -y;
}
function tapShortfallChance(bodyMs, gapMs, windowMs) {
    const needed = bodyMs - windowMs;
    if (!(needed > 0)) return 0;
    const median = Math.min(TAP_MEDIAN_MAX_MS, TAP_MEDIAN_BASE_MS + TAP_MEDIAN_PER_GAP * gapMs);
    const chance = 0.5 * (1 + erf(Math.log(needed / median) / (TAP_LOG_SPREAD * Math.SQRT2)));
    return chance > 0.999 ? 1 : chance < 0.001 ? 0 : chance;
}
function tapChances({ notes, lanes }, rate, windowMs) {
    const chances = new Array(notes.length).fill(0);
    for (const lane of lanes){
        lane.forEach((index, at)=>{
            const note = notes[index];
            if (!note.isHold || !(note.endTime > note.time)) return;
            const nextHead = at + 1 < lane.length ? notes[lane[at + 1]].time : Infinity;
            chances[index] = tapShortfallChance((note.endTime - note.time) / rate, (nextHead - note.time) / rate, windowMs);
        });
    }
    return chances;
}
function tapShortfallChances(notes, options = {}) {
    return tapChances(sortChart(notes), playedRate(options.rate), options.windowMs ?? releaseGreatWindowMs(options.od));
}
function heldPeak({ notes, lanes }, rate, windowMs) {
    const pins = lanes.map((lane)=>{
        const spans = [];
        for (const index of lane){
            const note = notes[index];
            if (!note.isHold) continue;
            const start = note.time / rate + TAP_MEDIAN_MAX_MS, end = note.endTime / rate - windowMs;
            if (end > start) spans.push([
                start,
                end
            ]);
        }
        return {
            column: notes[lane[0]].column,
            spans
        };
    });
    const pinnedAt = (spans, time)=>{
        let lo = 0, hi = spans.length - 1, at = -1;
        while(lo <= hi){
            const mid = lo + hi >> 1;
            if (spans[mid][0] <= time) {
                at = mid;
                lo = mid + 1;
            } else hi = mid - 1;
        }
        return at >= 0 && time < spans[at][1];
    };
    let first = Infinity, last = -Infinity;
    for (const note of notes){
        first = Math.min(first, note.time / rate);
        last = Math.max(last, (note.isHold && note.endTime > note.time ? note.endTime : note.time) / rate);
    }
    const slots = new Map();
    const slot = (key)=>{
        let window = slots.get(key);
        if (!window) slots.set(key, window = {
            notes: 0,
            under: 0,
            pinnedMs: 0
        });
        return window;
    };
    for (const note of notes){
        const window = slot(Math.floor((note.time / rate - first) / WINDOW_MS));
        window.notes += 1;
        if (pins.some((pin)=>pin.column !== note.column && pinnedAt(pin.spans, note.time / rate))) window.under += 1;
    }
    const merged = pins.flatMap((pin)=>pin.spans).sort((a, b)=>a[0] - b[0]);
    let runStart = -Infinity, runEnd = -Infinity;
    const addPinned = (start, end)=>{
        for(let key = Math.floor((start - first) / WINDOW_MS); first + key * WINDOW_MS < end; key += 1){
            const from = Math.max(start, first + key * WINDOW_MS), to = Math.min(end, first + (key + 1) * WINDOW_MS);
            if (to > from) slot(key).pinnedMs += to - from;
        }
    };
    for (const [start, end] of merged){
        if (start > runEnd) {
            if (runEnd > runStart) addPinned(runStart, runEnd);
            runStart = start;
            runEnd = end;
        } else runEnd = Math.max(runEnd, end);
    }
    if (runEnd > runStart) addPinned(runStart, runEnd);
    const windows = [
        ...slots.entries()
    ].filter(([, window])=>window.notes >= WINDOW_MIN_NOTES).map(([key, window])=>({
            pinned: window.pinnedMs / Math.max(1, Math.min(WINDOW_MS, last - (first + key * WINDOW_MS))),
            underHold: window.under / window.notes
        }));
    const quantile = (values)=>{
        if (values.length === 0) return 0;
        const sorted = [
            ...values
        ].sort((a, b)=>a - b);
        return sorted[Math.floor((sorted.length - 1) * LN_HELD_PEAK_QUANTILE)];
    };
    return {
        pinned: quantile(windows.map((window)=>window.pinned)),
        underHold: quantile(windows.map((window)=>window.underHold))
    };
}
function weightedMedian(entries) {
    const sorted = [
        ...entries
    ].sort((a, b)=>a.share - b.share);
    const total = sorted.reduce((sum, entry)=>sum + entry.weight, 0);
    if (!(total > 0)) return null;
    let cumulative = 0;
    for (const entry of sorted){
        cumulative += entry.weight;
        if (cumulative * 2 >= total) return entry.share;
    }
    return null;
}
function identityShare(window, tapCovered) {
    if (!(window.notes > 0)) return 0;
    const scale = LN_EFFECTIVE_MIN_RATIO / LN_CHAINED_MIN_RATIO;
    if (tapCovered) return window.inChain / window.notes * scale;
    return Math.max(window.long / window.notes, (window.long + window.chained) / window.notes * scale);
}
function analyzeSorted(chart, options, played, lnVibro) {
    const { notes } = chart;
    const rate = playedRate(options.rate), total = notes.length;
    const kinds = {
        short: 0,
        shortSpanning: 0,
        long: 0,
        chained: 0
    };
    for (const verdict of played)if (verdict) kinds[verdict.kind] += 1;
    const holds = kinds.short + kinds.shortSpanning + kinds.long + kinds.chained;
    const effectiveHolds = kinds.long + kinds.chained;
    const playedOd = options.od != null && Number.isFinite(Number(options.od)) ? Number(options.od) : null;
    const identityOd = playedOd != null && playedOd < LN_IDENTITY_MIN_OD ? LN_IDENTITY_MIN_OD : options.od;
    const identityWindow = releaseGreatWindowMs(identityOd);
    const identity = identityOd === options.od ? played : judgeHolds(chart, rate, identityWindow, lnVibro);
    const tracked = tapChances(chart, rate, identityWindow);
    const whole = {
        notes: total,
        long: 0,
        chained: 0,
        inChain: 0,
        tracked: 0
    };
    const slots = new Map();
    const firstTime = notes.reduce((first, note)=>Math.min(first, note.time / rate), Infinity);
    notes.forEach((note, index)=>{
        const slot = Math.floor((note.time / rate - firstTime) / WINDOW_MS);
        let window = slots.get(slot);
        if (!window) slots.set(slot, window = {
            notes: 0,
            long: 0,
            chained: 0,
            inChain: 0,
            tracked: 0
        });
        const verdict = identity[index];
        window.notes += 1;
        window.tracked += tracked[index];
        whole.tracked += tracked[index];
        if (verdict?.inChain) {
            window.inChain += 1;
            whole.inChain += 1;
        }
        if (verdict?.kind === "long") {
            window.long += 1;
            whole.long += 1;
        } else if (verdict?.kind === "chained") {
            window.chained += 1;
            whole.chained += 1;
        }
    });
    const windows = [
        ...slots.values()
    ].filter((window)=>window.notes >= WINDOW_MIN_NOTES);
    const byNotes = weightedMedian(windows.map((window)=>({
            share: window.tracked / window.notes,
            weight: window.notes
        })));
    const byTime = weightedMedian(windows.map((window)=>({
            share: window.tracked / window.notes,
            weight: 1
        })));
    const trackedShare = byNotes == null || byTime == null ? total > 0 ? whole.tracked / total : 0 : Math.max(byNotes, byTime);
    const chainExempt = whole.chained / total >= LN_TAP_GATE_CHAIN_EXEMPT_SHARE && whole.long / total >= LN_TAP_GATE_CHAIN_EXEMPT_LONG_SHARE;
    const tapCovered = total > 0 && trackedShare < LN_TRACKED_MIN_SHARE && !chainExempt;
    const effectiveLnRatio = weightedMedian(windows.map((window)=>({
            share: identityShare(window, tapCovered),
            weight: window.notes
        }))) ?? identityShare(whole, tapCovered);
    const peak = heldPeak(chart, rate, identityWindow);
    let heldPeakLight = peak.pinned < LN_HELD_PEAK_MIN_PINNED_SHARE && peak.underHold < LN_HELD_PEAK_MIN_UNDER_HOLD_SHARE;
    if (heldPeakLight && total > 0) {
        const written = rate === 1 ? identity : judgeHolds(chart, 1, identityWindow, isLnVibroChart(notes, {
            ...options,
            rate: 1
        }));
        const writtenChained = written.reduce((count, verdict)=>count + (verdict?.kind === "chained" ? 1 : 0), 0);
        if (writtenChained / total >= LN_TAP_GATE_CHAIN_EXEMPT_SHARE) heldPeakLight = false;
    }
    return {
        notes: total,
        holds,
        effectiveHolds,
        holdRatio: total > 0 ? holds / total : 0,
        effectiveHoldRatio: total > 0 ? effectiveHolds / total : 0,
        effectiveLnRatio,
        shortTails: kinds.short,
        shortSpanning: kinds.shortSpanning,
        longTails: kinds.long,
        chainedShortHolds: kinds.chained,
        identityWorkShare: holds > 0 ? (whole.long + whole.chained) / holds : 0,
        trackedShare,
        tapCovered,
        heldPeakPinned: peak.pinned,
        heldPeakUnderHold: peak.underHold,
        heldPeakLight,
        lnVibro
    };
}
function analyzeEffectiveLn(notes, options = {}) {
    return readEffectiveHolds(notes, options, {
        weights: false
    }).analysis;
}
function readEffectiveHolds(notes, options = {}, want = {
    weights: true
}) {
    const chart = sortChart(notes);
    const rate = playedRate(options.rate), window = releaseGreatWindowMs(options.od);
    const lnVibro = isLnVibroChart(notes, options);
    const played = judgeHolds(chart, rate, window, lnVibro);
    const analysis = analyzeSorted(chart, options, played, lnVibro);
    const mask = played.map((verdict)=>verdict?.effective === true);
    if (!want.weights) return {
        analysis,
        mask,
        weights: []
    };
    const written = rate === 1 ? played : judgeHolds(chart, 1, window, isLnVibroChart(notes, {
        ...options,
        rate: 1
    }));
    const chances = tapChances(chart, rate, window);
    return {
        analysis,
        mask,
        weights: played.map((verdict, index)=>!verdict?.effective ? 0 : written[index]?.inChain ? 1 : chances[index])
    };
}
return { LN_SAME_MOTION_TOLERANCE_MS, LN_MIN_WORK_SHARE, readEffectiveHolds, analyzeEffectiveLn, chartIsLn }
})()

// ln/timeline.ts 1–92
const { buildLnTimeline4K } = (() => {
function buildLnTimeline4K(notes, rate = 1) {
    if (!Number.isFinite(rate) || rate <= 0) throw new Error("LN playback rate must be positive and finite");
    const diagnostics = [];
    const finite = notes.map((note, id)=>({
            note,
            id
        })).filter(({ note, id })=>{
        const code = !Number.isInteger(note.column) || note.column < 0 || note.column > 3 ? "invalid_lane" : !Number.isFinite(note.time) || note.isHold && !Number.isFinite(note.endTime) ? "invalid_time" : note.isHold && note.endTime <= note.time ? "invalid_hold_length" : null;
        if (code) diagnostics.push({
            code,
            objectIds: [
                id
            ]
        });
        return code == null;
    }).sort((a, b)=>a.note.time - b.note.time || a.note.column - b.note.column || a.note.endTime - b.note.endTime);
    const originMs = finite[0]?.note.time ?? 0;
    const objects = [];
    const sameStart = [];
    const lastHold = [];
    for (const { note, id } of finite){
        const lane = note.column;
        const startMs = (note.time - originMs) / rate;
        const object = note.isHold ? {
            id,
            lane,
            startMs,
            endMs: (note.endTime - originMs) / rate,
            kind: "hold"
        } : {
            id,
            lane,
            startMs,
            kind: "tap"
        };
        if (sameStart[lane]?.startMs !== startMs) sameStart[lane] = {
            startMs,
            objects: []
        };
        const group = sameStart[lane].objects;
        const duplicate = group.find((other)=>other.kind === object.kind && (other.kind === "tap" || other.endMs === object.endMs));
        if (duplicate) {
            diagnostics.push({
                code: "duplicate_object",
                objectIds: [
                    duplicate.id,
                    id
                ]
            });
            continue;
        }
        group.push(object);
        const occupied = lastHold[lane];
        const code = group.length > 1 ? "same_lane_overlap" : occupied && occupied.endMs > startMs ? object.kind === "hold" ? "same_lane_overlap" : "tap_inside_hold" : null;
        if (code) {
            diagnostics.push({
                code,
                objectIds: [
                    group.length > 1 ? group[0].id : occupied.id,
                    id
                ]
            });
            continue;
        }
        if (object.kind === "hold") lastHold[lane] = object;
        objects.push(object);
    }
    const rowAt = new Map();
    const at = (timeMs)=>{
        let row = rowAt.get(timeMs);
        if (!row) rowAt.set(timeMs, row = {
            timeMs,
            tapMask: 0,
            holdHeadMask: 0,
            holdTailMask: 0,
            tapIds: [],
            headIds: [],
            tailIds: []
        });
        return row;
    };
    for (const object of objects){
        const row = at(object.startMs), bit = 1 << object.lane;
        if (object.kind === "tap") {
            row.tapMask |= bit;
            row.tapIds.push(object.id);
            continue;
        }
        row.holdHeadMask |= bit;
        row.headIds.push(object.id);
        const tail = at(object.endMs);
        tail.holdTailMask |= bit;
        tail.tailIds.push(object.id);
    }
    const rows = [
        ...rowAt.values()
    ].sort((a, b)=>a.timeMs - b.timeMs);
    return {
        valid: diagnostics.length === 0,
        playbackRate: rate,
        objects,
        rows,
        diagnostics
    };
}
return { buildLnTimeline4K }
})()

// ln/workload.ts 1–215
const { LN_SKILLSET_IDS, emptyLnFamilyVector, buildLnWorkload } = (() => {
const LN_SKILLSET_IDS = [
    "lnhybrid",
    "lntechnical",
    "lnwalls",
    "lnspeed"
];
const emptyLnFamilyVector = ()=>({
        lnhybrid: 0,
        lntechnical: 0,
        lnwalls: 0,
        lnspeed: 0
    });
const LN_SECTION_MS = 500;
const LN_STRAIN_HALF_LIFE_MS = 700;
const SUSTAIN_RATIO = 4;
const RELEASE_WORK = 1 / 3;
const CROSS_HAND_RELEASE = 0.5;
const JACK_UNITS = 8;
const JACK_WINDOW_MS = 200;
const OVERLAP_UNITS = 2;
const OVERLAP_LOAD_CAP = 16;
const OVERLAP_SWAP = 2;
const IDENTITY_RELEASE_WORK = 1 / 1.5;
const TOLERANCE = LN_SAME_MOTION_TOLERANCE_MS;
const BODY_EDGE_MS = 10;
const HANDS = [
    3,
    12
];
function combineLnDemand(leftFast, leftSustain, rightFast, rightSustain) {
    const left = Math.hypot(leftFast, leftSustain) / Math.SQRT2;
    const right = Math.hypot(rightFast, rightSustain) / Math.SQRT2;
    return Math.max(left, right) + 0.3 * Math.min(left, right);
}
const bits = (mask)=>{
    let n = 0;
    for(; mask; mask &= mask - 1)n += 1;
    return n;
};
const clamp = (n)=>Math.max(0, Math.min(1, n));
const laneMask = (ids, lane)=>{
    let mask = 0;
    for (const id of ids)mask |= 1 << lane[id];
    return mask;
};
function timingConflict(gap, headWindow, tailWindow) {
    if (!(gap > TOLERANCE)) return 0;
    return clamp((gap - TOLERANCE) / headWindow) * clamp((headWindow + tailWindow - gap) / headWindow);
}
function riceShareOf(timeline, effective, lane, end) {
    const held = [
        -1,
        -1,
        -1,
        -1
    ];
    let last = 0, runObjects = 0, runRows = 0, riceObjects = 0;
    const flush = ()=>{
        if (runRows >= 4) riceObjects += runObjects;
        runObjects = 0;
        runRows = 0;
    };
    for (const row of timeline.rows){
        const heads = row.headIds.filter((id)=>effective[id]), tails = row.tailIds.filter((id)=>effective[id]);
        const taps = [
            ...row.tapIds,
            ...row.headIds.filter((id)=>!effective[id])
        ];
        if (!heads.length && !tails.length && !taps.length) continue;
        if (Math.max(0, row.timeMs - last) > LN_STRAIN_HALF_LIFE_MS * SUSTAIN_RATIO) flush();
        last = row.timeMs;
        const active = held.some((id)=>id >= 0 && end[id] > row.timeMs);
        if (heads.length || tails.length || active) flush();
        else if (taps.length) {
            runObjects += bits(laneMask(taps, lane));
            runRows += 1;
        }
        for (const id of tails)held[lane[id]] = -1;
        for (const id of heads)held[lane[id]] = id;
    }
    flush();
    return timeline.objects.length ? riceObjects / timeline.objects.length : 0;
}
function buildLnWorkload(map, options = {}) {
    if (map.keyCount !== 4) return null;
    const rate = Number.isFinite(options.rate) && Number(options.rate) > 0 ? Number(options.rate) : 1;
    const rawOd = options.od ?? map.od;
    const od = Number.isFinite(rawOd) ? Math.max(0, Math.min(10, rawOd)) : 8;
    const timeline = buildLnTimeline4K(map.notes, rate);
    const identityPricing = options.pricing === "identity";
    const holds = readEffectiveHolds(timeline.valid ? map.notes : [], {
        rate,
        od,
        keyCount: 4
    }, {
        weights: false
    });
    const result = {
        timeline,
        od,
        effective: holds.analysis,
        sections: [],
        riceShare: 0
    };
    if (!timeline.valid) return result;
    const count = map.notes.length;
    const lane = new Int8Array(count), start = new Float64Array(count), end = new Float64Array(count);
    const isHold = new Uint8Array(count), next = new Int32Array(count).fill(-1);
    const lastInLane = [
        -1,
        -1,
        -1,
        -1
    ];
    for (const object of timeline.objects){
        lane[object.id] = object.lane;
        start[object.id] = object.startMs;
        end[object.id] = object.kind === "hold" ? object.endMs : object.startMs;
        isHold[object.id] = object.kind === "hold" ? 1 : 0;
        if (lastInLane[object.lane] >= 0) next[lastInLane[object.lane]] = object.id;
        lastInLane[object.lane] = object.id;
    }
    result.riceShare = riceShareOf(timeline, holds.mask, lane, end);
    const rows = timeline.rows.map((row)=>({
            timeMs: row.timeMs,
            heads: row.headIds,
            tails: row.tailIds,
            taps: row.tapIds,
            headMask: laneMask(row.headIds, lane),
            tailMask: laneMask(row.tailIds, lane),
            tapMask: laneMask(row.tapIds, lane)
        })).filter((row)=>row.heads.length || row.tails.length || row.taps.length);
    const headWindow = 64 - 3 * od, tailWindow = headWindow * 1.5;
    const handPressTimes = HANDS.map((hand)=>rows.filter((row)=>(row.headMask | row.tapMask) & hand).map((row)=>row.timeMs));
    const handPressCursor = [
        0,
        0
    ];
    const held = [
        -1,
        -1,
        -1,
        -1
    ], previous = [
        -1,
        -1,
        -1,
        -1
    ];
    const insideWeight = [
        0,
        0,
        0,
        0
    ];
    const bodyWeight = (depth)=>identityPricing ? depth > TOLERANCE ? 1 : 0 : clamp((depth - (TOLERANCE - BODY_EDGE_MS)) / (2 * BODY_EDGE_MS));
    const releaseAt = Array(4).fill(-Infinity);
    const fast = [
        0,
        0
    ], sustain = [
        0,
        0
    ];
    const sections = new Map();
    const origin = rows.find((row)=>row.heads.length)?.timeMs ?? 0;
    let last = 0;
    let time = 0, hand = 0, handMask = 0, headMask = 0, tailMask = 0, inside = 0, work = 0;
    const add = (units)=>{
        if (!(units > 0)) return;
        fast[hand] += units;
        sustain[hand] += units / SUSTAIN_RATIO;
        work += units;
    };
    const relevant = (l, id)=>{
        const shield = next[id] >= 0 && isHold[next[id]] && start[next[id]] - time <= headWindow * 2;
        return shield || time - releaseAt[l] <= tailWindow || (inside & 1 << (l ^ 1)) !== 0 || ((headMask | tailMask) & handMask) !== 0;
    };
    for (const row of rows){
        time = row.timeMs;
        const elapsed = Math.max(0, time - last);
        const decay = Math.pow(0.5, elapsed / LN_STRAIN_HALF_LIFE_MS);
        const slowDecay = Math.pow(0.5, elapsed / (LN_STRAIN_HALF_LIFE_MS * SUSTAIN_RATIO));
        last = time;
        headMask = row.headMask;
        tailMask = row.tailMask;
        inside = 0;
        for(let l = 0; l < 4; l += 1){
            const id = held[l];
            insideWeight[l] = id >= 0 ? bodyWeight(Math.min(time - start[id], end[id] - time)) : 0;
            if (insideWeight[l] > 0) inside |= 1 << l;
        }
        work = 0;
        for(hand = 0; hand < 2; hand += 1){
            fast[hand] *= decay;
            sustain[hand] *= slowDecay;
            handMask = HANDS[hand];
            const overlapUnits = identityPricing ? 0 : OVERLAP_UNITS * Math.max(0, 1 - fast[hand] / OVERLAP_LOAD_CAP);
            const otherHandInside = Math.max(insideWeight[(hand ^ 1) * 2], insideWeight[(hand ^ 1) * 2 + 1]);
            let presses = headMask & handMask;
            for (const id of row.taps)if (handMask & 1 << lane[id] && relevant(lane[id], id)) presses |= 1 << lane[id];
            for(let l = hand * 2; l < hand * 2 + 2 && !identityPricing; l += 1){
                if (!(presses & 1 << l) || previous[l] < 0 || isHold[previous[l]]) continue;
                add(JACK_UNITS * clamp(1 - (time - start[previous[l]]) / JACK_WINDOW_MS));
            }
            const releases = tailMask & handMask, moves = presses | releases;
            if (!moves) continue;
            const pressOnly = presses & ~releases;
            const partners = (pressOnly & 5) << 1 | (pressOnly & 10) >> 1;
            const swap = (partners & releases & ~presses) !== 0;
            add(bits(presses));
            const otherHandPresses = (row.headMask | row.tapMask) & HANDS[hand ^ 1];
            add(identityPricing ? IDENTITY_RELEASE_WORK * bits(releases) : (otherHandPresses && !(presses & ~releases) ? CROSS_HAND_RELEASE : 1) * RELEASE_WORK * bits(releases));
            for(let l = hand * 2; l < hand * 2 + 2; l += 1){
                const bit = 1 << l;
                if (!(moves & bit)) continue;
                add(overlapUnits * (swap ? OVERLAP_SWAP : 1) * Math.max(insideWeight[l ^ 1], otherHandInside));
                add(insideWeight[l ^ 1]);
                if (!(presses & bit)) continue;
                add(tailMask & bit ? 1 : clamp(1 - (time - releaseAt[l]) / tailWindow));
                if (previous[l] >= 0 && !isHold[previous[l]] && headMask & bit) add(clamp(1 - (time - start[previous[l]]) / (headWindow * 2)));
            }
            if (swap) add(1);
            if (!releases) continue;
            const times = handPressTimes[hand];
            while(handPressCursor[hand] < times.length && times[handPressCursor[hand]] < time)handPressCursor[hand] += 1;
            const cursor = handPressCursor[hand];
            const gap = Math.min(time - (times[cursor - 1] ?? -Infinity), Math.abs((times[cursor] ?? Infinity) - time));
            add(timingConflict(gap, headWindow, tailWindow));
            let split = 0;
            for (const id of row.tails){
                if (!(handMask & 1 << lane[id])) continue;
                for (const other of held){
                    if (other < 0 || handMask & 1 << lane[other] || Math.abs(start[other] - start[id]) > TOLERANCE) continue;
                    split = Math.max(split, bodyWeight(end[other] - time));
                }
            }
            add(split / 2);
        }
        if (work > 0) {
            const slot = Math.floor((time - origin) / LN_SECTION_MS);
            let section = sections.get(slot);
            if (!section) sections.set(slot, section = {
                timeMs: slot * LN_SECTION_MS,
                demand: 0,
                work: 0
            });
            section.demand = Math.max(section.demand, combineLnDemand(fast[0], sustain[0], fast[1], sustain[1]));
            section.work += work;
        }
        for (const id of row.tails){
            releaseAt[lane[id]] = time;
            held[lane[id]] = -1;
        }
        for (const id of row.heads){
            previous[lane[id]] = id;
            held[lane[id]] = id;
        }
        for (const id of row.taps)previous[lane[id]] = id;
    }
    result.sections = [
        ...sections.values()
    ];
    return result;
}
return { LN_SKILLSET_IDS, emptyLnFamilyVector, buildLnWorkload }
})()

// ln/skillset-classifier.ts 1–181
const { classifyLnSkillsets } = (() => {
const FEATURES = [
    "rowSize",
    "chordRow",
    "jackRow",
    "jackFast",
    "rollRow",
    "press1",
    "press2",
    "sameHandHeld",
    "inverse",
    "lock",
    "shortHold",
    "offGlobal",
    "offLocal",
    "splitRelease",
    "asyncRelease",
    "holdLength",
    "holdShare",
    "pressFree",
    "tailOnRow"
];
const REFERENCE = [
    [
        4.055,
        1.4509,
        0.3515,
        0.3949,
        0.234,
        0.2057,
        0.2224,
        0.1054,
        0.1879,
        0.4776,
        0.212,
        0.2504,
        0.2474,
        0.0361,
        0.1104,
        0.118,
        0.1507,
        0.4092,
        0.3794,
        0.0964,
        0.109,
        0.0992,
        0.2899,
        0.2213,
        0.4994,
        0.3308,
        0.4189,
        0.264,
        0.3503,
        0.2416,
        0.2621,
        1,
        0.5,
        0.6163,
        0.3026,
        0.674,
        0.3659,
        0.6528,
        0.447
    ],
    [
        5.574,
        1.5561,
        0.3189,
        0.4582,
        0.1928,
        0.2494,
        0.1895,
        0.1358,
        0.223,
        0.4509,
        0.1748,
        0.2682,
        0.1966,
        0.0452,
        0.0895,
        0.1215,
        0.1173,
        0.4893,
        0.3072,
        0.1057,
        0.0763,
        0.1721,
        0.3256,
        0.3011,
        0.452,
        0.406,
        0.3354,
        0.302,
        0.2424,
        0.2676,
        0.22,
        1,
        0.4941,
        0.5983,
        0.2432,
        0.6715,
        0.2748,
        0.5876,
        0.3451
    ],
    [
        6.57,
        1.6028,
        0.2957,
        0.4768,
        0.1683,
        0.2494,
        0.1677,
        0.1085,
        0.2296,
        0.4438,
        0.1434,
        0.2888,
        0.1359,
        0.0602,
        0.0976,
        0.1441,
        0.1018,
        0.5187,
        0.2925,
        0.1105,
        0.0677,
        0.1268,
        0.3252,
        0.2341,
        0.4326,
        0.4082,
        0.2746,
        0.3522,
        0.2119,
        0.3124,
        0.1784,
        1,
        0.5,
        0.6529,
        0.2794,
        0.6355,
        0.2142,
        0.5846,
        0.2732
    ],
    [
        7.373,
        1.582,
        0.2763,
        0.469,
        0.1737,
        0.2199,
        0.1483,
        0.0289,
        0.1537,
        0.4586,
        0.1503,
        0.301,
        0.1533,
        0.0605,
        0.0873,
        0.145,
        0.1,
        0.4862,
        0.2921,
        0.1097,
        0.0644,
        0.0218,
        0.2072,
        0.1329,
        0.3668,
        0.3722,
        0.2614,
        0.3391,
        0.2097,
        0.3157,
        0.1733,
        1.007,
        0.6667,
        0.6496,
        0.2821,
        0.623,
        0.2143,
        0.6223,
        0.2601
    ],
    [
        8.079,
        1.5771,
        0.2826,
        0.4512,
        0.1621,
        0.2117,
        0.1496,
        0.018,
        0.1012,
        0.4628,
        0.1332,
        0.3121,
        0.1583,
        0.0711,
        0.0932,
        0.1621,
        0.0991,
        0.483,
        0.2767,
        0.1137,
        0.0643,
        0.0114,
        0.1162,
        0.1086,
        0.3274,
        0.37,
        0.2591,
        0.3428,
        0.1836,
        0.3152,
        0.1705,
        1.0112,
        0.6517,
        0.6626,
        0.2703,
        0.5931,
        0.203,
        0.623,
        0.2632
    ],
    [
        8.707,
        1.5498,
        0.2426,
        0.44,
        0.1481,
        0.1929,
        0.136,
        0.0148,
        0.1104,
        0.48,
        0.1274,
        0.3252,
        0.1485,
        0.0757,
        0.0969,
        0.1667,
        0.1022,
        0.5102,
        0.279,
        0.1123,
        0.0619,
        0.0102,
        0.1234,
        0.1265,
        0.3238,
        0.3489,
        0.2515,
        0.3334,
        0.1983,
        0.3165,
        0.1541,
        1.0116,
        0.5173,
        0.6867,
        0.2776,
        0.5856,
        0.2026,
        0.647,
        0.2501
    ],
    [
        9.335,
        1.5354,
        0.2309,
        0.4287,
        0.1468,
        0.1805,
        0.14,
        0.0105,
        0.0829,
        0.5003,
        0.1416,
        0.3207,
        0.1572,
        0.0882,
        0.1004,
        0.1753,
        0.1046,
        0.5264,
        0.2738,
        0.1113,
        0.0554,
        0.0055,
        0.0987,
        0.1219,
        0.3117,
        0.3459,
        0.2681,
        0.3422,
        0.1804,
        0.3262,
        0.1564,
        1.0122,
        0.6768,
        0.715,
        0.3057,
        0.5747,
        0.2255,
        0.6465,
        0.2666
    ],
    [
        9.951,
        1.5146,
        0.2178,
        0.4154,
        0.1417,
        0.163,
        0.1219,
        0.0091,
        0.0594,
        0.5243,
        0.1321,
        0.3338,
        0.1468,
        0.095,
        0.1085,
        0.1853,
        0.1065,
        0.55,
        0.2726,
        0.1106,
        0.0576,
        0.0017,
        0.0421,
        0.1072,
        0.2764,
        0.3309,
        0.243,
        0.351,
        0.1793,
        0.3364,
        0.1725,
        1.0792,
        0.8367,
        0.7383,
        0.2958,
        0.549,
        0.2276,
        0.6641,
        0.2485
    ],
    [
        10.62,
        1.495,
        0.1919,
        0.4062,
        0.1338,
        0.1529,
        0.1119,
        0.0054,
        0.045,
        0.5325,
        0.1277,
        0.3353,
        0.1555,
        0.1013,
        0.1187,
        0.1946,
        0.105,
        0.5702,
        0.27,
        0.1122,
        0.0523,
        0.0025,
        0.0451,
        0.1234,
        0.2602,
        0.3174,
        0.2449,
        0.3461,
        0.1709,
        0.3328,
        0.1634,
        1.2514,
        0.7199,
        0.7615,
        0.2988,
        0.5358,
        0.2143,
        0.677,
        0.2475
    ],
    [
        11.41,
        1.4584,
        0.1823,
        0.3765,
        0.1269,
        0.1379,
        0.1014,
        0.0018,
        0.0272,
        0.5524,
        0.1412,
        0.3373,
        0.1574,
        0.1133,
        0.1247,
        0.2015,
        0.1181,
        0.5643,
        0.2943,
        0.1113,
        0.0548,
        0.0005,
        0.0174,
        0.13,
        0.2603,
        0.3071,
        0.2641,
        0.3445,
        0.1606,
        0.3362,
        0.1613,
        1.3333,
        0.8648,
        0.7775,
        0.3193,
        0.5228,
        0.2505,
        0.6843,
        0.2736
    ],
    [
        12.468,
        1.446,
        0.1773,
        0.357,
        0.1293,
        0.1306,
        0.101,
        0.0007,
        0.0189,
        0.5574,
        0.1437,
        0.345,
        0.1457,
        0.1361,
        0.116,
        0.218,
        0.1151,
        0.579,
        0.3118,
        0.1129,
        0.0541,
        0,
        0.0158,
        0.1343,
        0.3023,
        0.3107,
        0.2595,
        0.3382,
        0.1626,
        0.3376,
        0.1751,
        1.3429,
        0.9678,
        0.7902,
        0.3079,
        0.4991,
        0.2325,
        0.6833,
        0.2633
    ],
    [
        14.5,
        1.3887,
        0.1745,
        0.3141,
        0.1356,
        0.0966,
        0.089,
        0,
        0.0033,
        0.5901,
        0.1536,
        0.3511,
        0.1807,
        0.1703,
        0.1574,
        0.2462,
        0.1406,
        0.5349,
        0.4214,
        0.11,
        0.0569,
        0,
        0.0043,
        0.1716,
        0.3348,
        0.331,
        0.3109,
        0.3088,
        0.1942,
        0.3072,
        0.1975,
        1.5319,
        0.7947,
        0.8011,
        0.3288,
        0.4449,
        0.3037,
        0.6633,
        0.3162
    ]
];
const WEIGHTS = {
    lnhybrid: [
        0.395,
        0,
        0.386,
        -0.244,
        -0.382,
        0.652,
        -2.5,
        -2.491,
        1.232,
        -0.809,
        1.344,
        0.226,
        -2.8,
        -1.406,
        -1.041,
        0.322,
        -0.675,
        1.224,
        -3.294,
        -2.703
    ],
    lntechnical: [
        -0.128,
        -2.464,
        -0.3,
        0.847,
        0.529,
        0,
        1.089,
        0.456,
        -1.436,
        0.254,
        -0.603,
        -0.392,
        0,
        0,
        1.485,
        -0.54,
        0.568,
        -0.582,
        -0.456,
        0
    ],
    lnwalls: [
        0.05,
        -1.722,
        1.073,
        -0.338,
        0,
        0.688,
        0.166,
        0.087,
        0.771,
        0.828,
        -0.58,
        -0.098,
        -1.977,
        -3.46,
        0.638,
        0.63,
        0.146,
        -0.819,
        0,
        -3.92
    ],
    lnspeed: [
        -0.318,
        0,
        -1.154,
        -0.265,
        -0.345,
        0,
        1.245,
        0,
        -0.566,
        -0.273,
        -0.161,
        0.264,
        0,
        0,
        -1.083,
        -0.412,
        -0.039,
        0.176,
        0,
        0.409
    ]
};
const ROW_MS = 5;
const HELD_MARGIN_MS = 10;
const TAIL_ON_ROW_MS = 8;
const MIN_ROW_GAP_MS = 20;
const OFFSET_LIMIT = 6;
const SPEED_JACK_VETO = 0.8;
const SPEED_JACK_VETO_MIN_SHARE = 0.05;
const bits = (mask)=>{
    let n = 0;
    for(; mask; mask &= mask - 1)n += 1;
    return n;
};
const lowest = (mask)=>31 - Math.clz32(mask & -mask);
const highest = (mask)=>31 - Math.clz32(mask);
const median = (values)=>{
    const sorted = [
        ...values
    ].sort((a, b)=>a - b);
    return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
};
function lowerBound(values, x) {
    let lo = 0, hi = values.length;
    while(lo < hi){
        const mid = lo + hi >> 1;
        if (values[mid] < x) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}
function unevenGroups(holds, key, other) {
    const sorted = [
        ...holds
    ].sort((a, b)=>key(a) - key(b));
    let count = 0;
    for(let i = 0; i < sorted.length;){
        let j = i + 1;
        while(j < sorted.length && key(sorted[j]) - key(sorted[i]) <= ROW_MS)j += 1;
        const others = sorted.slice(i, j).map(other);
        if (j - i >= 2 && Math.max(...others) - Math.min(...others) > ROW_MS) count += j - i;
        i = j;
    }
    return count / Math.max(1, holds.length);
}
function lnSkillsetFeatures(input, rate = 1) {
    if (input.length < 2) return null;
    const notes = input.map((note)=>({
            column: note.column,
            time: note.time / rate,
            endTime: note.endTime / rate,
            isHold: note.isHold
        })).sort((a, b)=>a.time - b.time || a.column - b.column);
    const rows = [];
    for (const note of notes){
        const last = rows[rows.length - 1];
        if (last && note.time - last.time <= ROW_MS) last.mask |= 1 << note.column;
        else rows.push({
            time: note.time,
            mask: 1 << note.column
        });
    }
    const seconds = Math.max(1, (notes[notes.length - 1].time - notes[0].time) / 1000);
    const rowGap = Math.max(MIN_ROW_GAP_MS, median(rows.slice(1).map((row, i)=>row.time - rows[i].time).filter((gap)=>gap > ROW_MS)));
    const holds = notes.filter((note)=>note.isHold), holdCount = Math.max(1, holds.length);
    let chordRows = 0, jackRow = 0, jackFast = 0, rollRow = 0;
    for(let i = 0; i < rows.length; i += 1){
        const mask = rows[i].mask;
        if (bits(mask) >= 2) chordRows += 1;
        if (!i) continue;
        const previous = rows[i - 1].mask, fast = rows[i].time - rows[i - 1].time <= 1.05 * rowGap;
        if (mask & previous) {
            jackRow += 1;
            if (fast) jackFast += 1;
        } else if (fast && (highest(mask) < lowest(previous) || lowest(mask) > highest(previous))) rollRow += 1;
    }
    const start = [
        0,
        0,
        0,
        0
    ], end = [
        -Infinity,
        -Infinity,
        -Infinity,
        -Infinity
    ], lastEnd = [
        -Infinity,
        -Infinity,
        -Infinity,
        -Infinity
    ];
    let pressFree = 0, press1 = 0, press2 = 0, sameHandHeld = 0, inverse = 0;
    for (const note of notes){
        let held = 0, sameHand = false;
        for(let lane = 0; lane < 4; lane += 1){
            if (lane === note.column || !(start[lane] < note.time - HELD_MARGIN_MS && end[lane] > note.time + HELD_MARGIN_MS)) continue;
            held += 1;
            if (lane < 2 === note.column < 2) sameHand = true;
        }
        if (held === 0) pressFree += 1;
        if (held === 1) press1 += 1;
        if (held >= 2) press2 += 1;
        if (sameHand) sameHandHeld += 1;
        const sinceRelease = note.time - lastEnd[note.column];
        if (note.isHold && sinceRelease >= 0 && sinceRelease <= 1.05 * rowGap) inverse += 1;
        lastEnd[note.column] = note.endTime;
        if (note.isHold) {
            start[note.column] = note.time;
            end[note.column] = note.endTime;
        }
    }
    const starts = notes.map((note)=>note.time);
    const laneStarts = [
        0,
        1,
        2,
        3
    ].map((lane)=>notes.filter((note)=>note.column === lane).map((note)=>note.time));
    let lock = 0, shortHold = 0, offGlobal = 0, offLocal = 0, tailOnRow = 0;
    for (const hold of holds){
        const partner = laneStarts[hold.column ^ 1];
        if (lowerBound(partner, hold.endTime + 1) - lowerBound(partner, hold.time) >= 2) lock += 1;
        if (hold.endTime - hold.time <= 0.55 * rowGap) shortHold += 1;
        const i = lowerBound(starts, hold.endTime - ROW_MS);
        const next = starts[i] ?? Infinity, previous = starts[i - 1] ?? -Infinity;
        const gap = Math.min(Math.abs(next - hold.endTime), Math.abs(hold.endTime - previous));
        if (gap <= TAIL_ON_ROW_MS) tailOnRow += 1;
        if (gap / rowGap > 0.1 && gap / rowGap < 0.9) offGlobal += 1;
        const span = next - previous;
        if (Number.isFinite(span) && span > 0 && gap > TAIL_ON_ROW_MS && gap / span > 0.15) offLocal += 1;
    }
    return {
        rowsPerSecond: rows.length / seconds,
        rowSize: notes.length / rows.length,
        chordRow: chordRows / rows.length,
        jackRow: jackRow / rows.length,
        jackFast: jackFast / rows.length,
        rollRow: rollRow / rows.length,
        press1: press1 / notes.length,
        press2: press2 / notes.length,
        sameHandHeld: sameHandHeld / notes.length,
        inverse: inverse / holdCount,
        lock: lock / holdCount,
        shortHold: shortHold / holdCount,
        offGlobal: offGlobal / holdCount,
        offLocal: offLocal / holdCount,
        splitRelease: unevenGroups(holds, (hold)=>hold.time, (hold)=>hold.endTime),
        asyncRelease: unevenGroups(holds, (hold)=>hold.endTime, (hold)=>hold.time),
        holdLength: median(holds.map((hold)=>hold.endTime - hold.time)) / rowGap,
        holdShare: holds.length / notes.length,
        pressFree: pressFree / notes.length,
        tailOnRow: tailOnRow / holdCount
    };
}
function interpolate(x, column) {
    const first = REFERENCE[0], last = REFERENCE[REFERENCE.length - 1];
    if (x <= first[0]) return first[column];
    if (x >= last[0]) return last[column];
    const upper = REFERENCE.findIndex((row)=>row[0] >= x);
    const a = REFERENCE[upper - 1], b = REFERENCE[upper];
    return a[column] + (b[column] - a[column]) * (x - a[0]) / (b[0] - a[0]);
}
function classifyLnSkillsets(notes, rate = 1) {
    const features = lnSkillsetFeatures(notes, rate);
    if (!features || !Object.values(features).every(Number.isFinite)) return null;
    const offsets = FEATURES.map((feature, i)=>{
        const iqr = Math.max(interpolate(features.rowsPerSecond, 2 + 2 * i), 1e-6);
        const offset = (features[feature] - interpolate(features.rowsPerSecond, 1 + 2 * i)) / iqr;
        return Math.max(-OFFSET_LIMIT, Math.min(OFFSET_LIMIT, offset));
    });
    const jackVeto = offsets[FEATURES.indexOf("jackRow")] > SPEED_JACK_VETO && offsets[FEATURES.indexOf("jackFast")] > SPEED_JACK_VETO && features.jackFast >= SPEED_JACK_VETO_MIN_SHARE;
    const logits = Object.entries(WEIGHTS).map(([id, [bias, ...weights]])=>[
            id,
            id === "lnspeed" && jackVeto ? -Infinity : bias + weights.reduce((sum, weight, i)=>sum + weight * offsets[i], 0)
        ]).sort((a, b)=>b[1] - a[1]);
    const result = {
        lnhybrid: 0,
        lntechnical: 0,
        lnwalls: 0,
        lnspeed: 0
    };
    result[logits[0][0]] = 1;
    result[logits[1][0]] = Math.exp(logits[1][1] - logits[0][1]);
    return result;
}
return { classifyLnSkillsets }
})()

// ln/skill.ts 125–128
const { lnSkillsetsOfWorkload } = (() => {
function lnSkillsetsOfWorkload(map, workload) {
    return workload.effective.identityWorkShare >= LN_MIN_WORK_SHARE ? classifyLnSkillsets(map.notes, workload.timeline.playbackRate) ?? emptyLnFamilyVector() : emptyLnFamilyVector();
}
return { lnSkillsetsOfWorkload }
})()

// ln/skillsets.ts 1–19
const { analyzeLnSkillsets } = (() => {
function analyzeLnSkillsets(map, options = {}) {
    const workload = buildLnWorkload(map, options);
    if (!workload || !workload.timeline.valid) return null;
    return {
        scores: lnSkillsetsOfWorkload(map, workload),
        riceShare: workload.riceShare
    };
}
return { analyzeLnSkillsets }
})()

// dan-estimator/patterns.ts 1–706
const { analyzeManiaPatterns } = (() => {
const MANIA_PATTERN_ANALYZER_LABELS = {
    jack: "Jack",
    chordjack: "Chordjack",
    speedjack: "Speedjack",
    handjack: "Handjack",
    tech: "Tech",
    stream: "Stream",
    dumpstream: "Dumpstream",
    jumpstream: "Jumpstream",
    handstream: "Handstream",
    quadstream: "Quadstream",
    delay: "Delay",
    bracket: "Bracket",
    chordstream: "Chordstream",
    ln: "LN",
    lnhybrid: "LN All-round",
    lntechnical: "LN Technical",
    lnwalls: "LN Walls",
    lnspeed: "LN Speed",
    lngeneral: "LN General",
    lnrelease: "LN Release",
    lninverse: "LN Inverse",
    lntech: "LN Tech"
};
const SUPPORTED_MANIA_PATTERN_IDS = [
    "jack",
    "chordjack",
    "speedjack",
    "handjack",
    "tech",
    "stream",
    "dumpstream",
    "jumpstream",
    "handstream",
    "quadstream",
    "delay",
    "bracket",
    "chordstream",
    "ln",
    ...LN_SKILLSET_IDS,
    "lngeneral",
    "lnrelease",
    "lninverse",
    "lntech"
];
const LN_SUBTYPE_IDS = new Set([
    ...LN_SKILLSET_IDS,
    "lngeneral",
    "lnrelease",
    "lninverse",
    "lntech"
]);
const INVERSE_WINDOW_MS = 8000;
const INVERSE_WINDOW_MIN_PAIRS = 20;
const INVERSE_WINDOW_MIN_WINDOWS = 3;
const INVERSE_WINDOW_RATIO = 0.65;
function rowColumns(rowNotes) {
    return [
        ...new Set(rowNotes.map((note)=>note.column))
    ].sort((a, b)=>a - b);
}
function isRollBetween(previous, current) {
    if (!previous.length || !current.length) return false;
    return previous[0] > current[current.length - 1] || previous[previous.length - 1] < current[0];
}
function sharedColumnCount(previous, current) {
    let shared = 0;
    for (const column of current)if (previous.includes(column)) shared++;
    return shared;
}
function getRowPatternStats(orderedRows, keyCount) {
    let chordRows = 0;
    let twoNoteRows = 0;
    let threeNoteRows = 0;
    let fourPlusRows = 0;
    let threePlusRows = 0;
    let singleRows = 0;
    let repeatedChordRows = 0;
    let bracketWindowRows = 0;
    let totalChordSize = 0;
    let chordPairs = 0;
    let multiOverlapChordPairs = 0;
    let chordRuns = 0;
    let previousChordMask = null;
    let previousRowMask = 0;
    let previousRowSize = 0;
    let previousRowTime = Number.NEGATIVE_INFINITY;
    let previousColumns = [];
    let beforePreviousColumns = [];
    for (const [time, rowNotes] of orderedRows){
        const columns = rowColumns(rowNotes);
        const size = columns.length;
        let mask = 0;
        for (const column of columns)mask |= 1 << column;
        if (size <= 1) singleRows++;
        if (size >= 2) {
            chordRows++;
            totalChordSize += size;
            if (mask === previousChordMask) repeatedChordRows++;
            previousChordMask = mask;
            if (previousRowSize < 2) chordRuns++;
            if (previousRowSize >= 2 && time - previousRowTime < 1000) {
                chordPairs++;
                if (bitCount(mask & previousRowMask) >= 2) multiOverlapChordPairs++;
            }
        } else {
            previousChordMask = null;
        }
        previousRowMask = mask;
        previousRowSize = size;
        previousRowTime = time;
        if (size === 2) twoNoteRows++;
        if (size === 3) threeNoteRows++;
        if (size >= 4) fourPlusRows++;
        if (size >= 3) threePlusRows++;
        if (keyCount >= 6 && size >= 2 && beforePreviousColumns.length >= 2 && previousColumns.length >= 2 && !isRollBetween(beforePreviousColumns, previousColumns) && !isRollBetween(previousColumns, columns) && sharedColumnCount(beforePreviousColumns, previousColumns) === 0 && sharedColumnCount(previousColumns, columns) === 0) {
            bracketWindowRows++;
        }
        beforePreviousColumns = previousColumns;
        previousColumns = columns;
    }
    return {
        rowCount: orderedRows.length,
        chordRows,
        twoNoteRows,
        threeNoteRows,
        fourPlusRows,
        threePlusRows,
        singleRows,
        repeatedChordRows,
        bracketWindowRows,
        averageChordSize: chordRows ? totalChordSize / chordRows : 0,
        chordPairs,
        multiOverlapChordPairs,
        chordRuns
    };
}
function bitCount(mask) {
    let count = 0;
    while(mask){
        count += 1;
        mask &= mask - 1;
    }
    return count;
}
function getSingleJackStats(orderedRows) {
    const masks = [];
    const times = [];
    let noteCount = 0;
    let jack1 = 0;
    for (const [time, rowNotes] of orderedRows){
        let mask = 0;
        for (const note of rowNotes)mask |= 1 << note.column;
        noteCount += rowNotes.length;
        const last = masks.length - 1;
        if (last >= 0 && time - times[last] <= 400) {
            let overlap = mask & masks[last];
            while(overlap){
                jack1 += 1;
                overlap &= overlap - 1;
            }
        }
        masks.push(mask);
        times.push(time);
    }
    const popcount = (mask)=>{
        let count = 0;
        while(mask){
            count += 1;
            mask &= mask - 1;
        }
        return count;
    };
    let trillNotes = 0;
    let i = 0;
    while(i < masks.length - 5){
        const a = masks[i];
        const b = masks[i + 1];
        if (a === 0 || b === 0 || a === b || times[i + 1] - times[i] > 200) {
            i += 1;
            continue;
        }
        let j = i + 2;
        while(j < masks.length && masks[j] === ((j - i) % 2 === 0 ? a : b) && times[j] - times[j - 1] <= 200)j += 1;
        if (j - i >= 6) {
            for(let m = i; m < j; m += 1)trillNotes += popcount(masks[m]);
            i = j;
        } else {
            i += 1;
        }
    }
    return {
        jack1Share: noteCount > 0 ? jack1 / noteCount : 0,
        trillRunShare: noteCount > 0 ? trillNotes / noteCount : 0
    };
}
function inverseGapCapMs(beatLengthMs) {
    if (!Number.isFinite(beatLengthMs) || beatLengthMs <= 0) return 120;
    return Math.min(250, Math.max(120, beatLengthMs * 0.27));
}
function getLnPatternStats(notes, orderedRows, keyCount, beatLengthMs) {
    const releaseRows = new Map();
    const headTimes = new Set();
    const holdEvents = [];
    const holdSpans = [];
    const notesByColumn = Array.from({
        length: Math.max(1, keyCount)
    }, ()=>[]);
    for (const note of notes){
        if (note.column >= 0 && note.column < notesByColumn.length) notesByColumn[note.column].push(note);
        if (!note.isHold || note.endTime <= note.time) continue;
        holdSpans.push(note);
        const releaseRow = releaseRows.get(note.endTime);
        if (releaseRow) releaseRow.push(note);
        else releaseRows.set(note.endTime, [
            note
        ]);
        holdEvents.push({
            time: note.time,
            delta: 1
        }, {
            time: note.endTime,
            delta: -1
        });
    }
    holdEvents.sort((left, right)=>left.time - right.time || right.delta - left.delta);
    let mixedRows = 0;
    let tapWhileHoldingRows = 0;
    let headTailSwitchRows = 0;
    let activeHolds = 0;
    let eventIndex = 0;
    for (const [time, rowNotes] of orderedRows){
        headTimes.add(time);
        while(eventIndex < holdEvents.length && holdEvents[eventIndex].time < time){
            activeHolds = Math.max(0, activeHolds + holdEvents[eventIndex].delta);
            eventIndex++;
        }
        const hasHold = rowNotes.some((note)=>note.isHold);
        const hasTap = rowNotes.some((note)=>!note.isHold);
        if (hasHold && hasTap) mixedRows++;
        if (hasTap && activeHolds > 0) tapWhileHoldingRows++;
        if (releaseRows.has(time)) headTailSwitchRows++;
    }
    let releaseOnlyRows = 0;
    for (const time of releaseRows.keys()){
        if (!headTimes.has(time)) releaseOnlyRows++;
    }
    const sameColumnGaps = [];
    const gapCap = inverseGapCapMs(beatLengthMs);
    let inverseLikeHolds = 0;
    let sameColumnNextHolds = 0;
    const holdsByStart = [
        ...holdSpans
    ].sort((left, right)=>left.time - right.time);
    const holdStarts = holdsByStart.map((hold)=>hold.time);
    const latestEndByStart = [];
    let latestEnd = -Infinity;
    for (const hold of holdsByStart){
        latestEnd = Math.max(latestEnd, hold.endTime);
        latestEndByStart.push(latestEnd);
    }
    const heldThrough = (time)=>{
        let low = 0;
        let high = holdStarts.length;
        while(low < high){
            const mid = low + high >> 1;
            if (holdStarts[mid] < time) low = mid + 1;
            else high = mid;
        }
        return low > 0 && latestEndByStart[low - 1] > time;
    };
    let activeReleaseHolds = 0;
    let coordinatedReleaseHolds = 0;
    let heldWhileReleaseHolds = 0;
    const holdDurations = [];
    const windowPairs = new Map();
    for (const columnNotes of notesByColumn){
        columnNotes.sort((left, right)=>left.time - right.time || left.endTime - right.endTime);
        for(let index = 0; index < columnNotes.length; index++){
            const note = columnNotes[index];
            if (!note.isHold || note.endTime <= note.time) continue;
            const holdDuration = Math.max(1, note.endTime - note.time);
            holdDurations.push(holdDuration);
            const nextNote = index + 1 < columnNotes.length ? columnNotes[index + 1] : null;
            const gap = nextNote ? nextNote.time - note.endTime : Infinity;
            if (nextNote && gap >= 0) {
                sameColumnNextHolds++;
                sameColumnGaps.push(gap);
                const windowKey = Math.floor(note.time / INVERSE_WINDOW_MS);
                const window = windowPairs.get(windowKey) ?? {
                    pairs: 0,
                    inverse: 0
                };
                window.pairs++;
                if (gap <= gapCap && gap <= holdDuration) window.inverse++;
                windowPairs.set(windowKey, window);
            }
            if (gap >= 0 && gap <= gapCap && gap / holdDuration <= 0.7) {
                if (nextNote) inverseLikeHolds++;
                continue;
            }
            activeReleaseHolds++;
            if (headTimes.has(note.endTime)) coordinatedReleaseHolds++;
            if (heldThrough(note.endTime)) heldWhileReleaseHolds++;
        }
    }
    const rowCount = Math.max(1, orderedRows.length);
    const releaseRowCount = releaseRows.size;
    const holdCount = Math.max(1, holdDurations.length);
    let heldMs = 0;
    for (const hold of holdSpans)heldMs += hold.endTime - hold.time;
    let firstTime = Infinity;
    let lastTime = -Infinity;
    for (const note of notes){
        if (note.time < firstTime) firstTime = note.time;
        const end = note.isHold ? Math.max(note.time, note.endTime) : note.time;
        if (end > lastTime) lastTime = end;
    }
    const chartSpanMs = lastTime > firstTime ? lastTime - firstTime : 0;
    const heldTimeShare = chartSpanMs > 0 ? clamp01(heldMs / (chartSpanMs * Math.max(1, keyCount))) : 0;
    let judgedWindows = 0;
    let inverseWindows = 0;
    for (const window of windowPairs.values()){
        if (window.pairs < INVERSE_WINDOW_MIN_PAIRS) continue;
        judgedWindows++;
        if (window.inverse / window.pairs >= INVERSE_WINDOW_RATIO) inverseWindows++;
    }
    return {
        inverseReleaseRatio: sameColumnNextHolds ? inverseLikeHolds / sameColumnNextHolds : 0,
        sameColumnReleaseGapP50: quantile(sameColumnGaps, 0.5),
        releaseOnlyRatio: releaseRowCount ? releaseOnlyRows / releaseRowCount : 0,
        headTailSwitchRatio: headTailSwitchRows / rowCount,
        mixedRowRatio: mixedRows / rowCount,
        tapWhileHoldingRatio: tapWhileHoldingRows / rowCount,
        activeReleaseRatio: activeReleaseHolds / holdCount,
        coordinatedReleaseRatio: coordinatedReleaseHolds / holdCount,
        heldWhileReleaseRatio: heldWhileReleaseHolds / holdCount,
        holdDurationP50: quantile(holdDurations, 0.5),
        inverseWindowCoverage: judgedWindows >= INVERSE_WINDOW_MIN_WINDOWS ? inverseWindows / judgedWindows : 0,
        heldTimeShare
    };
}
function ratio(count, total) {
    return total > 0 ? count / total : 0;
}
function pressure(value, low, high) {
    return clamp01((value - low) / Math.max(0.001, high - low));
}
function roundedScore(value) {
    return Math.round(clamp01(value) * 1000) / 1000;
}
function hit(id, score, dataConfidence, evidence) {
    return {
        id,
        label: MANIA_PATTERN_ANALYZER_LABELS[id],
        score: roundedScore(score),
        confidence: roundedScore(score * dataConfidence),
        evidence
    };
}
function compactPercent(value) {
    return `${Math.round(value * 100)}%`;
}
function analyzeManiaPatterns(map, input = {}, precomputedFeatures) {
    const rate = getInputRate(input);
    const features = precomputedFeatures ?? extractDanFeatures(map, input, rate);
    const { metrics, orderedRows } = features;
    const stats = getRowPatternStats(orderedRows, metrics.keyCount);
    const rowCount = Math.max(1, stats.rowCount);
    const chordRatio = metrics.chordRatio;
    const twoNoteRatio = ratio(stats.twoNoteRows, rowCount);
    const threeNoteRatio = ratio(stats.threeNoteRows, rowCount);
    const threePlusRatio = ratio(stats.threePlusRows, rowCount);
    const fourPlusRatio = ratio(stats.fourPlusRows, rowCount);
    const repeatedChordRatio = ratio(stats.repeatedChordRows, Math.max(1, stats.chordRows - 1));
    const lowChordGate = clamp01((0.34 - chordRatio) / 0.3);
    const streamActivity = Math.max(pressure(metrics.streamPressure, 1.5, 5.5), pressure(metrics.sustainedNps10s, metrics.keyCount >= 6 ? 7 : 12, metrics.keyCount >= 6 ? 18 : 27));
    const chordstreamGate = minGate(pressure(chordRatio, metrics.keyCount >= 6 ? 0.14 : 0.24, metrics.keyCount >= 6 ? 0.5 : 0.58), pressure(metrics.sustainedNps10s, metrics.keyCount >= 6 ? 6 : 11, metrics.keyCount >= 6 ? 17 : 25));
    const chordOverlapGate = pressure(metrics.chordColumnOverlapRatio, 0.18, 0.4);
    const chordjackBase = Math.max(minGate(pressure(chordRatio, 0.28, 0.64), pressure(metrics.chordjackPressure, 70, 185), chordOverlapGate), minGate(pressure(chordRatio, 0.36, 0.72), pressure(metrics.jackPressure, 80, 180), chordOverlapGate));
    const techScore = Math.max(minGate(pressure(metrics.techPressure, 3.5, 8.5), pressure(metrics.rowPatternChangeRate, 0.34, 0.66)), minGate(pressure(metrics.chordSizeChangeRate, 0.25, 0.58), pressure(metrics.directionChangeRate, 0.35, 0.72), pressure(metrics.rowIntervalEntropy, 1.1, 2.4)));
    const dataConfidence = clamp01(0.35 + Math.min(0.4, metrics.noteCount / 2500) + Math.min(0.25, stats.rowCount / 900));
    const candidates = [];
    const beatLengthMs = Number.isFinite(map.bpm) && map.bpm > 0 ? 60000 / (map.bpm * rate) : 0;
    const lnStats = getLnPatternStats(features.notes, orderedRows, metrics.keyCount, beatLengthMs);
    const lnScore = Math.max(pressure(metrics.holdRatio, 0.03, 0.32), minGate(pressure(metrics.lnDensity, 0.02, 0.18), pressure(metrics.lnOverlapPressure, 0.4, 2.4)), minGate(pressure(metrics.lnReleasePressure, 1.2, 5.5), pressure(metrics.holdRatio, 0.015, 0.16)), minGate(pressure(metrics.lnChordPressure, 0.15, 0.65), pressure(metrics.holdRatio, 0.02, 0.18)));
    const lnSubtypeKeys = metrics.keyCount === 7 || metrics.keyCount === 4;
    const lnSubtypeGate = lnSubtypeKeys ? pressure(lnScore, 0.18, 0.58) : 0;
    const lnInverseShape = Math.max(pressure(lnStats.inverseReleaseRatio, 0.24, 0.62) * clamp01((0.16 - lnStats.mixedRowRatio) / 0.16), metrics.keyCount === 7 ? pressure(lnStats.inverseWindowCoverage, 0.35, 0.75) * clamp01((0.45 - lnStats.mixedRowRatio) / 0.25) : 0);
    const lnInverseHeldGate = metrics.keyCount === 4 ? pressure(lnStats.heldTimeShare, 0.4, 0.55) : 1;
    const lnInverseScore = lnSubtypeGate * minGate(lnInverseShape, pressure(metrics.lnDensity, 0.12, 0.5), Math.max(pressure(metrics.lnOverlapPressure, 1.1, 3.1), pressure(metrics.lnHoldDurationP90, 260, 520)), lnInverseHeldGate);
    const lnReleaseWall = minGate(pressure(metrics.holdRatio, 0.85, 0.97), pressure(lnStats.heldWhileReleaseRatio, 0.45, 0.65), pressure(metrics.lnReleasePressure, 32, 46), clamp01((0.5 - lnStats.inverseReleaseRatio) / 0.15));
    const lnReleaseScore = metrics.keyCount === 7 ? lnSubtypeGate * minGate(pressure(metrics.holdRatio, 0.2, 0.46), Math.max(pressure(lnStats.activeReleaseRatio, 0.55, 0.88), lnReleaseWall), pressure(metrics.lnReleasePressure, 2.5, 6), Math.max(minGate(pressure(lnStats.holdDurationP50, 150, 330), Math.max(pressure(lnStats.coordinatedReleaseRatio, 0.34, 0.68), pressure(lnStats.heldWhileReleaseRatio, 0.32, 0.62))), minGate(pressure(lnStats.heldWhileReleaseRatio, 0.45, 0.7), pressure(metrics.holdRatio, 0.6, 0.85), pressure(lnStats.activeReleaseRatio, 0.7, 0.9)), lnReleaseWall)) : 0;
    const lnTechBurst = Math.max(pressure(metrics.fastRowRatio, 0.18, 0.36), pressure(metrics.rowBurstPressure, 16, 26));
    const lnTechCoordination = metrics.keyCount === 4 ? Math.max(pressure(lnStats.tapWhileHoldingRatio, 0.1, 0.25), pressure(lnStats.headTailSwitchRatio, 0.3, 0.55)) : Math.max(pressure(lnStats.tapWhileHoldingRatio, 0.04, 0.11), pressure(lnStats.headTailSwitchRatio, 0.52, 0.72), pressure(metrics.chordSizeChangeRate, 0.55, 0.78));
    const lnTechContentFloor = metrics.keyCount === 4 ? pressure(metrics.holdRatio, 0.2, 0.4) : 1;
    const lnTechScore = lnSubtypeGate * minGate(lnTechBurst, lnTechCoordination, lnTechContentFloor, Math.max(pressure(metrics.techPressure, 4.2, 8.4), pressure(metrics.rowIntervalEntropy, 2.0, 2.45)), clamp01((0.6 - lnStats.inverseReleaseRatio) / 0.34), clamp01((0.66 - lnStats.releaseOnlyRatio) / 0.22));
    const lnGeneralCoverage = Math.max(minGate(pressure(metrics.holdRatio, 0.35, 0.82), pressure(metrics.lnChordPressure, 0.32, 0.66), pressure(lnStats.headTailSwitchRatio, 0.35, 0.62)), minGate(pressure(metrics.lnDensity, 0.12, 0.42), pressure(metrics.lnReleasePressure, 8, 24), pressure(chordRatio, 0.28, 0.62)));
    const lnSpecialtyScore = Math.max(lnInverseScore, lnReleaseScore, lnTechScore);
    const lnGeneralScore = lnSubtypeGate * lnGeneralCoverage * clamp01((0.7 - lnSpecialtyScore) / 0.4);
    candidates.push(hit("ln", metrics.keyCount === 7 ? lnScore * 0.62 : lnScore, dataConfidence, `${compactPercent(metrics.holdRatio)} holds, release pressure ${metrics.lnReleasePressure.toFixed(1)}`));
    if (metrics.keyCount === 4 && metrics.holdRatio >= 0.25) {
        const families = analyzeLnSkillsets(map, {
            rate: getInputRate(input)
        });
        if (families) for (const id of LN_SKILLSET_IDS){
            candidates.push(hit(id, families.scores[id] * lnSubtypeGate, dataConfidence, "4K hold/head/release geometry across LN sections"));
        }
    }
    if (metrics.keyCount === 7) {
        candidates.push(hit("lngeneral", lnGeneralScore, dataConfidence, `${compactPercent(metrics.lnChordPressure)} LN chord rows, ${compactPercent(lnStats.headTailSwitchRatio)} head/tail switches`), hit("lninverse", lnInverseScore, dataConfidence, `${compactPercent(lnStats.inverseReleaseRatio)} short same-column release gaps, p50 gap ${Math.round(lnStats.sameColumnReleaseGapP50)}ms, ${compactPercent(lnStats.inverseWindowCoverage)} of the chart in inverse sections, columns held ${compactPercent(lnStats.heldTimeShare)} of the time`), hit("lntech", lnTechScore, dataConfidence, `${compactPercent(lnStats.tapWhileHoldingRatio)} tap-with-hold rows, burst pressure ${metrics.rowBurstPressure.toFixed(1)}`));
        if (metrics.keyCount === 7) {
            candidates.push(hit("lnrelease", lnReleaseScore, dataConfidence, `${compactPercent(lnStats.activeReleaseRatio)} releases timed on their own, p50 tail ${Math.round(lnStats.holdDurationP50)}ms, ${compactPercent(lnStats.heldWhileReleaseRatio)} released under other holds`));
        }
    }
    if (metrics.keyCount === 4) {
        const jackScore = Math.max(pressure(metrics.jackPressure, 75, 185) * (0.55 + lowChordGate * 0.35), minGate(pressure(metrics.jackPressure, 110, 200), pressure(metrics.fastRowRatio, 0.05, 0.28)));
        candidates.push(hit("jack", jackScore, dataConfidence, `same-lane pressure ${Math.round(metrics.jackPressure)}`), hit("chordjack", chordjackBase, dataConfidence, `${compactPercent(chordRatio)} chord rows, jack pressure ${Math.round(metrics.jackPressure)}`), hit("speedjack", chordjackBase * minGate(pressure(twoNoteRatio, 0.18, 0.42), pressure(metrics.jackPressure, 115, 205), clamp01((0.68 - threePlusRatio) / 0.35)), dataConfidence, `${compactPercent(twoNoteRatio)} two-note rows, light dense jacks`), hit("handjack", chordjackBase * minGate(pressure(threePlusRatio, 0.08, 0.28), pressure(stats.averageChordSize, 2.15, 3.1), pressure(metrics.jackPressure, 95, 180)), dataConfidence, `${compactPercent(threePlusRatio)} 3+ note rows in jack pressure`), hit("tech", techScore, dataConfidence, `pattern change ${compactPercent(metrics.rowPatternChangeRate)}, tech pressure ${metrics.techPressure.toFixed(1)}`), hit("stream", lowChordGate * streamActivity * clamp01((150 - metrics.jackPressure) / 120), dataConfidence, `${compactPercent(chordRatio)} chord rows, sustained flow`), hit("dumpstream", lowChordGate * streamActivity * minGate(pressure(metrics.rowPatternEntropy, 1.8, 3.5), pressure(metrics.rowIntervalEntropy, 1.2, 2.7), clamp01((0.75 - metrics.rhythmMotifRepeatRatio) / 0.45)), dataConfidence, `irregular stream entropy ${metrics.rowIntervalEntropy.toFixed(1)}`), hit("jumpstream", minGate(pressure(twoNoteRatio, 0.14, 0.36), pressure(chordRatio, 0.24, 0.56), pressure(metrics.jumpstreamPressure, 8, 22)), dataConfidence, `${compactPercent(twoNoteRatio)} two-note chord rows`), hit("handstream", minGate(pressure(threeNoteRatio, 0.06, 0.22), pressure(chordRatio, 0.32, 0.62), pressure(metrics.sustainedNps10s, 13, 27), clamp01((175 - metrics.jackPressure) / 120)), dataConfidence, `${compactPercent(threeNoteRatio)} three-note rows in stream`), hit("quadstream", minGate(pressure(fourPlusRatio, 0.015, 0.08), pressure(chordRatio, 0.36, 0.72), pressure(metrics.sustainedNps10s, 12, 25)), dataConfidence, `${compactPercent(fourPlusRatio)} quad rows in stream`));
    } else if (metrics.keyCount >= 6 && metrics.keyCount <= 8) {
        const nonLnFlowGate = clamp01((0.3 - metrics.holdRatio) / 0.22);
        const nonLnPatternGate = clamp01((0.68 - metrics.holdRatio) / 0.56);
        const bracketOverlapGate = clamp01((0.62 - metrics.chordColumnOverlapRatio) / 0.17);
        const bracketWindowRatio = ratio(stats.bracketWindowRows, rowCount);
        const wideChordstream = Math.max(chordstreamGate, minGate(pressure(chordRatio, 0.2, 0.62), pressure(metrics.chordSizeChangeRate, 0.18, 0.52)));
        const singleJack = getSingleJackStats(orderedRows);
        const chordRepeatGate = Math.max(pressure(ratio(stats.multiOverlapChordPairs, Math.max(1, stats.chordPairs)), 0.16, 0.26), pressure(singleJack.jack1Share, 0.16, 0.26), pressure(stats.chordRows / Math.max(1, stats.chordRuns), 4, 8));
        const chordjackScore = nonLnPatternGate * chordRepeatGate * Math.max(chordjackBase, minGate(pressure(chordRatio, 0.34, 0.72), pressure(repeatedChordRatio, 0.04, 0.22)));
        const delayChordjackVeto = clamp01((0.8 - chordjackScore) / 0.05);
        const delayScore = nonLnFlowGate * delayChordjackVeto * pressure(metrics.offGridRowShare, 0.2, 0.5);
        const jackScore = nonLnPatternGate * Math.max(pressure(singleJack.jack1Share, 0.08, 0.28), pressure(singleJack.trillRunShare, 0.03, 0.12));
        candidates.push(hit("delay", delayScore, dataConfidence, `${compactPercent(metrics.offGridRowShare)} rows off the 16th grid (1/6, 1/8, 1/12)`), hit("jack", jackScore, dataConfidence, `${compactPercent(singleJack.jack1Share)} consecutive-row column re-hits, ${compactPercent(singleJack.trillRunShare)} notes in two-row trill runs`), hit("chordjack", chordjackScore, dataConfidence, `${compactPercent(chordRatio)} chord rows, ${compactPercent(repeatedChordRatio)} repeated chord rows`), hit("tech", nonLnPatternGate * Math.max(techScore, wideChordstream * minGate(pressure(metrics.rowPatternChangeRate, 0.38, 0.72), pressure(metrics.fastRowRatio, 0.08, 0.36))), dataConfidence, `chord changes ${compactPercent(metrics.chordSizeChangeRate)}, tech pressure ${metrics.techPressure.toFixed(1)}`), hit("bracket", nonLnPatternGate * bracketOverlapGate * minGate(pressure(chordRatio, 0.28, 0.62), pressure(bracketWindowRatio, 0.18, 0.38)), dataConfidence, `${compactPercent(bracketWindowRatio)} sustained non-jacking chord runs, ${compactPercent(metrics.chordColumnOverlapRatio)} consecutive-chord column re-hits`), hit("chordstream", nonLnPatternGate * wideChordstream * clamp01((165 - metrics.jackPressure) / 130), dataConfidence, `${compactPercent(chordRatio)} chord rows mixed into stream`));
    } else {
        candidates.push(hit("stream", lowChordGate * streamActivity, dataConfidence, `${metrics.keyCount}K low-chord stream flow`), hit("chordstream", chordstreamGate, dataConfidence, `${compactPercent(chordRatio)} chord rows mixed into stream`), hit("chordjack", chordjackBase, dataConfidence, `${compactPercent(chordRatio)} chord rows, jack pressure ${Math.round(metrics.jackPressure)}`), hit("tech", techScore, dataConfidence, `pattern change ${compactPercent(metrics.rowPatternChangeRate)}`));
    }
    const allPatterns = candidates.map((candidate)=>({
            ...candidate,
            score: roundedScore(candidate.score),
            confidence: roundedScore(candidate.confidence)
        })).sort((a, b)=>b.score - a.score || a.label.localeCompare(b.label));
    const visiblePatterns = allPatterns.filter((pattern)=>pattern.score >= 0.2).slice(0, 5);
    const lnPattern = allPatterns.find((pattern)=>pattern.id === "ln");
    const hasLnSignal = lnPattern != null && (lnPattern.score > 0 || metrics.holdRatio > 0);
    const lnAxisPatterns = lnPattern && hasLnSignal && !visiblePatterns.some((pattern)=>pattern.id === "ln") ? [
        ...visiblePatterns,
        lnPattern
    ] : visiblePatterns;
    const subtypeOverflow = allPatterns.filter((pattern)=>LN_SUBTYPE_IDS.has(pattern.id) && pattern.score >= 0.2 && !lnAxisPatterns.some((visible)=>visible.id === pattern.id));
    const patterns = subtypeOverflow.length > 0 ? [
        ...lnAxisPatterns,
        ...subtypeOverflow
    ] : lnAxisPatterns;
    return {
        keyCount: metrics.keyCount,
        primary: patterns[0] ?? allPatterns[0] ?? null,
        patterns,
        allPatterns,
        metrics,
        warnings: features.warnings
    };
}
return { analyzeManiaPatterns }
})()

// classification/jack-demand.ts 1–199
const { chordJackRows, weightedMeanClusterBpm, classifyFourKeyJackDemand } = (() => {
const FOUR_KEY_JACK_DEMAND_VERSION = 1;
const DENSE_CHORD_RATIO_MIN = 0.70;
const DENSE_CHORD_OVERLAP_MIN = 0.58;
const TWO_BACK_REHIT_EXCESS_MIN = 0.30;
const JACKABLE_MAX_CLUSTER_BPM = 230;
const JACK_CLUSTER_SHARE_MIN = 0.60;
const JACK_CLUSTER_CORROBORATED_SHARE_MIN = 0.25;
const JACK_CLUSTER_CORROBORATED_CHORDJACK_MIN = 0.5;
const JACK_CLUSTER_CORROBORATED_PRESSURE_MIN = 150;
const JACK_CLUSTER_PATTERN = "Jacks";
const MARATHON_DURATION_MIN_MS = 240_000;
const MARATHON_JACK_SCORE_MIN = 0.75;
const MARATHON_JACK_PRESSURE_MIN = 175;
const MARATHON_CHORD_RATIO_MIN = 0.45;
const MARATHON_CHORD_OVERLAP_MIN = 0.55;
const CHORD_JACK_MAX_GAP_MS = 200;
const QUICK_ROW_MS = 65;
const CHORD_JACK_ROW_SHARE_MIN = 0.20;
const CHORD_JACK_QUICK_SHARE_MAX = 0.05;
const CHORD_JACK_HOLD_SHARE_MAX = 0.10;
const CHORD_JACK_MIN_NOTES = 300;
function chordJackRows(notes) {
    if (notes.length === 0) return null;
    const sorted = [
        ...notes
    ].sort((a, b)=>a.time - b.time);
    let rows = 0;
    let chordJacks = 0;
    let quick = 0;
    let holds = 0;
    let previous = 0;
    let previousTime = 0;
    for(let index = 0; index < sorted.length;){
        const time = sorted[index].time;
        let mask = 0;
        do {
            mask |= 1 << sorted[index].column;
            if (sorted[index].isHold) holds += 1;
            index += 1;
        }while (index < sorted.length && sorted[index].time === time)
        if (rows > 0) {
            const gap = time - previousTime;
            if (gap < QUICK_ROW_MS) quick += 1;
            if (gap <= CHORD_JACK_MAX_GAP_MS && (mask & previous) !== 0 && (bitCount(mask) >= 3 || bitCount(previous) >= 3)) chordJacks += 1;
        }
        rows += 1;
        previous = mask;
        previousTime = time;
    }
    return {
        notes: notes.length,
        rowShare: chordJacks / rows,
        quickShare: quick / rows,
        holdShare: holds / notes.length
    };
}
function bitCount(mask) {
    let count = 0;
    for(let rest = mask; rest !== 0; rest &= rest - 1)count += 1;
    return count;
}
function patternScore(patterns, id) {
    let score = 0;
    for (const pattern of patterns){
        if (pattern.id !== id) continue;
        const value = Number(pattern.score);
        if (Number.isFinite(value)) score = Math.max(score, value);
    }
    return score;
}
function jackClusterImportanceShare(clusters) {
    let total = 0;
    let jack = 0;
    for (const cluster of clusters){
        const importance = Number(cluster.importance);
        if (!Number.isFinite(importance) || importance <= 0) continue;
        total += importance;
        const bpm = Number(cluster.bpm);
        if (!Number.isFinite(bpm) || bpm <= 0 || bpm > JACKABLE_MAX_CLUSTER_BPM) continue;
        if (cluster.pattern === JACK_CLUSTER_PATTERN) jack += importance;
    }
    return total > 0 ? jack / total : 0;
}
function weightedMeanClusterBpm(clusters) {
    let weight = 0;
    let weighted = 0;
    for (const cluster of clusters){
        const importance = Number(cluster?.importance);
        const bpm = Number(cluster?.bpm);
        if (!Number.isFinite(importance) || importance <= 0) continue;
        if (!Number.isFinite(bpm) || bpm <= 0) continue;
        weight += importance;
        weighted += importance * bpm;
    }
    return weight > 0 ? weighted / weight : null;
}
function classifyFourKeyJackDemand(input) {
    if (input.keyCount !== 4) {
        return {
            version: FOUR_KEY_JACK_DEMAND_VERSION,
            detected: false,
            reasons: []
        };
    }
    const { metrics } = input;
    const reasons = [];
    const denseAlternatingChords = metrics.chordRatio >= DENSE_CHORD_RATIO_MIN && metrics.chordColumnOverlapRatio >= DENSE_CHORD_OVERLAP_MIN && metrics.twoBackColumnRehitExcess >= TWO_BACK_REHIT_EXCESS_MIN;
    if (denseAlternatingChords) reasons.push("dense_alternating_chords");
    const meanClusterBpm = weightedMeanClusterBpm(input.clusters);
    const jackableSpeed = meanClusterBpm == null || meanClusterBpm <= JACKABLE_MAX_CLUSTER_BPM;
    const jackClusterShare = jackClusterImportanceShare(input.clusters);
    const jackClusterDominant = jackableSpeed && meanClusterBpm != null && jackClusterShare >= JACK_CLUSTER_SHARE_MIN;
    if (jackClusterDominant) reasons.push("jack_cluster_dominant");
    const jackClusterCorroborated = !jackClusterDominant && jackableSpeed && meanClusterBpm != null && jackClusterShare >= JACK_CLUSTER_CORROBORATED_SHARE_MIN && patternScore(input.patterns, "chordjack") >= JACK_CLUSTER_CORROBORATED_CHORDJACK_MIN && metrics.jackPressure >= JACK_CLUSTER_CORROBORATED_PRESSURE_MIN;
    if (jackClusterCorroborated) reasons.push("jack_cluster_corroborated");
    const jackMarathon = jackableSpeed && metrics.durationMs >= MARATHON_DURATION_MIN_MS && patternScore(input.patterns, "jack") >= MARATHON_JACK_SCORE_MIN && metrics.jackPressure >= MARATHON_JACK_PRESSURE_MIN && metrics.chordRatio >= MARATHON_CHORD_RATIO_MIN && metrics.chordColumnOverlapRatio >= MARATHON_CHORD_OVERLAP_MIN;
    if (jackMarathon) reasons.push("jack_marathon");
    const rows = input.chordJack;
    const jackThroughChords = reasons.length === 0 && rows != null && rows.notes >= CHORD_JACK_MIN_NOTES && rows.rowShare >= CHORD_JACK_ROW_SHARE_MIN && rows.quickShare <= CHORD_JACK_QUICK_SHARE_MAX && rows.holdShare <= CHORD_JACK_HOLD_SHARE_MAX;
    if (jackThroughChords) reasons.push("jack_through_chords");
    return {
        version: FOUR_KEY_JACK_DEMAND_VERSION,
        detected: reasons.length > 0,
        reasons
    };
}
return { chordJackRows, weightedMeanClusterBpm, classifyFourKeyJackDemand }
})()

// classification/motion-features.ts 1–163
const { motionFeatures } = (() => {
const ROW_EPSILON_MS = 10;
const MIN_GAP_MS = 25;
const MAX_GAP_MS = 400;
const MIN_ROWS = 24;
const PACE_QUANTILE = 0.25;
const PACE_SLACK = 1.6;
const PACE_CONTEXT = 8;
function hand(column) {
    return column < 2 ? 0 : 1;
}
function buildRows(notes) {
    const sorted = [
        ...notes
    ].sort((a, b)=>a.time - b.time);
    const rows = [];
    for (const note of sorted){
        const last = rows[rows.length - 1];
        if (last && note.time - last.time <= ROW_EPSILON_MS) last.columns.push(note.column);
        else rows.push({
            time: note.time,
            columns: [
                note.column
            ]
        });
    }
    for (const row of rows)row.columns.sort((a, b)=>a - b);
    return rows;
}
function weightFor(gap) {
    return 1 / Math.max(gap, MIN_GAP_MS);
}
function atPace(rows) {
    const gaps = [];
    for(let i = 0; i + 1 < rows.length; i++)gaps.push(rows[i + 1].time - rows[i].time);
    const valid = gaps.filter((gap)=>gap > 0 && gap <= MAX_GAP_MS).sort((a, b)=>a - b);
    if (valid.length === 0) return gaps.map(()=>false);
    const pace = valid[Math.min(valid.length - 1, Math.floor(valid.length * PACE_QUANTILE))];
    const limit = pace * PACE_SLACK;
    return gaps.map((_, index)=>{
        const around = [];
        for(let j = Math.max(0, index - PACE_CONTEXT); j <= Math.min(gaps.length - 1, index + PACE_CONTEXT); j++){
            if (gaps[j] > 0 && gaps[j] <= MAX_GAP_MS) around.push(gaps[j]);
        }
        if (around.length === 0) return false;
        around.sort((a, b)=>a - b);
        return around[Math.floor(around.length / 2)] <= limit;
    });
}
function ratioIsMusical(ratio) {
    for (const target of [
        1,
        2,
        0.5,
        1.5,
        2 / 3,
        3,
        1 / 3,
        4,
        0.25
    ]){
        if (Math.abs(ratio - target) <= target * 0.08) return true;
    }
    return false;
}
const round4 = (value)=>Math.round(value * 10000) / 10000;
function motionFeatures(notes, keyCount) {
    if (keyCount !== 4 || notes.length < 32) return null;
    const rows = buildRows(notes);
    if (rows.length < MIN_ROWS) return null;
    const inPace = atPace(rows);
    let pairW = 0, sameHandW = 0, miniJackW = 0, anchorW = 0, chordSwingW = 0;
    let tripW = 0, trillW = 0, crossTrillW = 0;
    let quadW = 0, roll4W = 0;
    let rhythmW = 0, rhythmBreakW = 0;
    for(let i = 0; i + 1 < rows.length; i++){
        const a = rows[i], b = rows[i + 1];
        const gap = b.time - a.time;
        if (gap <= 0 || gap > MAX_GAP_MS || !inPace[i]) continue;
        const w = weightFor(gap);
        pairW += w;
        if (a.columns.length !== b.columns.length) chordSwingW += w;
        if (a.columns.length === 1 && b.columns.length === 1) {
            const ca = a.columns[0], cb = b.columns[0];
            if (ca === cb) miniJackW += w;
            else if (hand(ca) === hand(cb)) sameHandW += w;
        } else if (a.columns.some((column)=>b.columns.includes(column))) {
            const identical = a.columns.length === b.columns.length && a.columns.every((column, k)=>column === b.columns[k]);
            if (!identical) anchorW += w;
        }
    }
    for(let i = 0; i + 2 < rows.length; i++){
        const a = rows[i], b = rows[i + 1], c = rows[i + 2];
        const g0 = b.time - a.time, g1 = c.time - b.time;
        if (g0 <= 0 || g1 <= 0 || g0 > MAX_GAP_MS || g1 > MAX_GAP_MS || !inPace[i]) continue;
        const w = weightFor(Math.max(g0, g1));
        rhythmW += w;
        if (!ratioIsMusical(g1 / g0)) rhythmBreakW += w;
        if (a.columns.length !== 1 || b.columns.length !== 1 || c.columns.length !== 1) continue;
        tripW += w;
        const ca = a.columns[0], cb = b.columns[0], cc = c.columns[0];
        if (ca === cc && ca !== cb) {
            if (hand(ca) === hand(cb)) trillW += w;
            else crossTrillW += w;
        }
    }
    for(let i = 0; i + 3 < rows.length; i++){
        const window = [
            rows[i],
            rows[i + 1],
            rows[i + 2],
            rows[i + 3]
        ];
        const gaps = [
            window[1].time - window[0].time,
            window[2].time - window[1].time,
            window[3].time - window[2].time
        ];
        if (gaps.some((gap)=>gap <= 0 || gap > MAX_GAP_MS) || !inPace[i]) continue;
        if (window.some((row)=>row.columns.length !== 1)) continue;
        const w = weightFor(Math.max(...gaps));
        quadW += w;
        const columns = window.map((row)=>row.columns[0]);
        const steps = [
            columns[1] - columns[0],
            columns[2] - columns[1],
            columns[3] - columns[2]
        ];
        if (steps.every((step)=>step === 1) || steps.every((step)=>step === -1)) roll4W += w;
    }
    const first = rows[0].time, last = rows[rows.length - 1].time;
    const seconds = Math.max(1, Math.ceil((last - first) / 1000));
    const perSecond = new Array(seconds).fill(0);
    for (const row of rows){
        const index = Math.min(seconds - 1, Math.floor((row.time - first) / 1000));
        perSecond[index] += row.columns.length;
    }
    const active = perSecond.filter((count)=>count > 0);
    const mean = active.length ? active.reduce((sum, n)=>sum + n, 0) / active.length : 0;
    const variance = active.length ? active.reduce((sum, n)=>sum + (n - mean) * (n - mean), 0) / active.length : 0;
    const share = (numerator, denominator)=>denominator > 0 ? numerator / denominator : 0;
    return {
        sameHand: round4(share(sameHandW, pairW)),
        miniJack: round4(share(miniJackW, pairW)),
        anchor: round4(share(anchorW, pairW)),
        oneHandTrill: round4(share(trillW, tripW)),
        crossHandTrill: round4(share(crossTrillW, tripW)),
        roll4: round4(share(roll4W, quadW)),
        rhythmBreak: round4(share(rhythmBreakW, rhythmW)),
        chordSwing: round4(share(chordSwingW, pairW)),
        densitySwing: round4(mean > 0 ? Math.sqrt(variance) / mean : 0)
    };
}
return { motionFeatures }
})()

// player/skill-ratings.ts 24–33, 41–45, 60–102, 701–705, 727–775, 934–950, 1207–1246, 984–1012, 1022–1022, 1024–1030, 1032–1045, 1049–1053, 1081–1081, 1084–1086
const { SKILL_RATING_SKILLSETS, RICE_MSD_SKILLSETS, BASE_MSD_SKILLSETS, hasHandstreamEndurance, pickSkillsets, dominantSkillset, readsAsFlow, CLUSTER_SHARE_MIN, PATTERN_TAG_MIN_SCORE, chartSkillInfo4K } = (() => {
const SKILL_RATING_SKILLSETS = [
    "Overall",
    "Stream",
    "Jumpstream",
    "Handstream",
    "Stamina",
    "JackSpeed",
    "Chordjack",
    "Technical"
];
const PATTERN_AXIS_KEY_COUNTS = new Set([
    6,
    7,
    8
]);
function usesPatternSkillAxes(keyCount) {
    return PATTERN_AXIS_KEY_COUNTS.has(keyCount);
}
const PATTERN_TAG_MIN_SCORE = 0.5;
const CHORDJACK_TAG_MIN_SCORE = 0.8;
const DELAY_TAG_MIN_SCORE = 0.25;
function patternTagMinScore(patternId) {
    if (patternId === "chordjack") return CHORDJACK_TAG_MIN_SCORE;
    if (patternId === "delay") return DELAY_TAG_MIN_SCORE;
    return PATTERN_TAG_MIN_SCORE;
}
function chartIsJack(keyCount, chordjackScore, jackScore, jackShare) {
    if (keyCount == null || !usesPatternSkillAxes(keyCount)) return chordjackScore >= CHORDJACK_TAG_MIN_SCORE;
    if (jackScore >= PATTERN_TAG_MIN_SCORE) return true;
    return jackShare != null ? jackShare >= CLUSTER_SHARE_MIN : chordjackScore >= CHORDJACK_TAG_MIN_SCORE;
}
const JACK_TECH_VETO_MIN_SCORE = 0.8;
function jackVetoesTech(keyCount, chordjackScore, jackScore, jackShare) {
    if (keyCount == null || !usesPatternSkillAxes(keyCount)) return chordjackScore >= CHORDJACK_TAG_MIN_SCORE;
    if (jackScore >= JACK_TECH_VETO_MIN_SCORE) return true;
    return jackShare != null ? jackShare >= CLUSTER_SHARE_MIN : chordjackScore >= CHORDJACK_TAG_MIN_SCORE;
}
function chartIsTech(keyCount, techScore, vetoesTech, techCategory, chartReadsLn) {
    const byScore = techScore >= PATTERN_TAG_MIN_SCORE && !vetoesTech;
    if (keyCount == null || !usesPatternSkillAxes(keyCount) || chartReadsLn) return byScore;
    return techCategory ?? byScore;
}
const CHORDSTREAM_CLUSTERS = /chordstream/i;
function chartIsChordstream(keyCount, chordstreamScore, chordstreamShare) {
    if (chordstreamScore < PATTERN_TAG_MIN_SCORE) return false;
    if (keyCount == null || !usesPatternSkillAxes(keyCount)) return true;
    return chordstreamShare == null || chordstreamShare >= CLUSTER_SHARE_MIN;
}
const LN_PATTERN_IDS = new Set([
    "ln",
    ...LN_SKILLSET_IDS,
    "lngeneral",
    "lnrelease",
    "lninverse",
    "lntech"
]);
function readShare(value) {
    if (value == null) return null;
    const share = Number(value);
    return Number.isFinite(share) ? Math.max(0, Math.min(1, share)) : null;
}
function clusterShare(parsed, pattern) {
    const clusters = Array.isArray(parsed?.clusters) ? parsed.clusters : [];
    let total = 0;
    let matched = 0;
    for (const cluster of clusters){
        const importance = Number(cluster?.importance);
        if (!Number.isFinite(importance) || importance <= 0) continue;
        total += importance;
        if (pattern.test(String(cluster?.pattern ?? ""))) matched += importance;
    }
    return total > 0 ? matched / total : null;
}
const JACK_CLUSTERS = /jack/i;
const STREAM_CLUSTERS = /stream/i;
const CLUSTER_SHARE_MIN = 0.4;
const TECH_CLUSTER_CATEGORY = /tech/i;
const FAST_TECH_MIN_CLUSTER_BPM = 165;
const TECH_FLOW_MIN_ROLL_SHARE = 0.04;
function readsAsFlow(clusterBpm, rollShare) {
    return Number(clusterBpm ?? NaN) >= FAST_TECH_MIN_CLUSTER_BPM || Number(rollShare ?? NaN) >= TECH_FLOW_MIN_ROLL_SHARE;
}
const JACK_LABEL_CATEGORY = /jack|quad/i;
const CHORD_JACK_CLUSTER_LABEL = /chordjack|quad/i;
const DUMP_MAX_MINIJACK_SHARE = 0.009;
function jackDemandStands(verdict, clusterCategory, clusters, miniJackShare, rollShare) {
    if (verdict?.detected !== true) return false;
    const reasons = Array.isArray(verdict.reasons) ? verdict.reasons : [];
    if (reasons.length === 1 && reasons[0] === "jack_through_chords") {
        return !readsAsFlow(Array.isArray(clusters) ? weightedMeanClusterBpm(clusters) : null, rollShare);
    }
    if (reasons.length !== 1 || reasons[0] !== "jack_cluster_corroborated") return true;
    if (typeof clusterCategory !== "string") return true;
    if (!TECH_CLUSTER_CATEGORY.test(clusterCategory) || JACK_LABEL_CATEGORY.test(clusterCategory)) return true;
    if (!readsAsFlow(Array.isArray(clusters) ? weightedMeanClusterBpm(clusters) : null, rollShare)) return true;
    const miniJack = Number(miniJackShare);
    if (miniJackShare == null || !Number.isFinite(miniJack) || miniJack >= DUMP_MAX_MINIJACK_SHARE) return true;
    return Array.isArray(clusters) && clusters.some((cluster)=>cluster?.pattern === "Jacks" && typeof cluster.label === "string" && CHORD_JACK_CLUSTER_LABEL.test(cluster.label) && Number(cluster.importance) > 0);
}
const TRILL_CLUSTER_CATEGORY = /trill/i;
const HANDSTREAM_CLUSTER_CATEGORY = /handstream/i;
const JUMPSTREAM_CLUSTER_CATEGORY = /jumpstream/i;
function readMotionFeatures(value) {
    if (value == null || typeof value !== "object") return null;
    const raw = value;
    const keys = [
        "sameHand",
        "miniJack",
        "anchor",
        "oneHandTrill",
        "crossHandTrill",
        "roll4",
        "rhythmBreak",
        "chordSwing",
        "densitySwing"
    ];
    const read = {};
    for (const key of keys){
        const share = Number(raw[key]);
        if (!Number.isFinite(share)) return null;
        read[key] = key === "densitySwing" ? Math.max(0, share) : Math.min(1, Math.max(0, share));
    }
    return read;
}
const RICE_MSD_SKILLSETS = SKILL_RATING_SKILLSETS.filter((skillset)=>skillset !== "Overall" && skillset !== "Stamina" && skillset !== "Handstream");
const BASE_MSD_SKILLSETS = SKILL_RATING_SKILLSETS.filter((skillset)=>skillset !== "Overall" && skillset !== "Stamina");
function hasHandstreamEndurance(values) {
    return dominantSkillset(values) === "Stamina" && dominantSkillset(pickSkillsets(values, BASE_MSD_SKILLSETS)) === "Handstream";
}
function pickSkillsets(values, keep) {
    const picked = {};
    for (const skillset of keep){
        const value = Number(values?.[skillset] ?? 0);
        if (Number.isFinite(value) && value > 0) picked[skillset] = value;
    }
    return picked;
}
function readLengthSeconds(value) {
    const seconds = Math.round(Number(value));
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}
function dominantSkillset(values) {
    let best = null;
    let bestValue = 0;
    for (const skillset of SKILL_RATING_SKILLSETS){
        if (skillset === "Overall") continue;
        const value = Number(values?.[skillset] ?? 0);
        if (Number.isFinite(value) && value > bestValue) {
            best = skillset;
            bestValue = value;
        }
    }
    return best;
}
function chartSkillInfo4K(parsed, values, totalLength) {
    const row = {
        key_count: 4,
        total_length: totalLength
    }, chartMsd = {
        values
    };
    const patternScores = new Map();
    for (const hit of Array.isArray(parsed?.patterns) ? parsed.patterns : []){
        const id = String(hit?.id ?? "");
        if (id) patternScores.set(id, Math.max(patternScores.get(id) ?? 0, Number(hit?.score ?? 0)));
    }
    const rawKeyCount = Number(row.key_count);
    const keyCount = Number.isFinite(rawKeyCount) && rawKeyCount > 0 ? rawKeyCount : null;
    const chordjackScore = patternScores.get("chordjack") ?? 0;
    const jackScore = patternScores.get("jack") ?? 0;
    const jackShare = clusterShare(parsed, JACK_CLUSTERS);
    const isJack = chartIsJack(keyCount, chordjackScore, jackScore, jackShare);
    const vetoesTech = jackVetoesTech(keyCount, chordjackScore, jackScore, jackShare);
    const rawLnRatio = Number(parsed?.lnRatio);
    const lnRatio = Number.isFinite(rawLnRatio) ? Math.max(0, Math.min(1, rawLnRatio)) : null;
    const lnEffectiveRatio = readShare(parsed?.lnEffectiveRatio);
    const chartReadsLn = chartIsLn(keyCount, {
        lnRatio,
        lnEffectiveRatio
    }) === true;
    const techCategory = typeof parsed?.clusterCategory === "string" && parsed.clusterCategory.trim() !== "" ? TECH_CLUSTER_CATEGORY.test(parsed.clusterCategory) : null;
    const isTech = chartIsTech(keyCount, patternScores.get("tech") ?? 0, vetoesTech, techCategory, chartReadsLn);
    const isChordstream = chartIsChordstream(keyCount, patternScores.get("chordstream") ?? 0, clusterShare(parsed, CHORDSTREAM_CLUSTERS));
    const patternIds = [
        ...patternScores.entries()
    ].filter(([id, score])=>id === "tech" ? isTech : id === "chordstream" ? isChordstream : score >= patternTagMinScore(id) && !(LN_PATTERN_IDS.has(id) && !chartReadsLn)).map(([id])=>id);
    if (isTech && !patternIds.includes("tech")) patternIds.push("tech");
    if (keyCount != null && usesPatternSkillAxes(keyCount) && isJack && !patternIds.includes("jack")) patternIds.push("jack");
    return {
        patterns: patternIds,
        lnPatterns: [
            ...patternScores.entries()
        ].filter(([id, score])=>LN_PATTERN_IDS.has(id) && score >= patternTagMinScore(id)).map(([id])=>id),
        jackDemand: jackDemandStands(parsed?.jackDemand, parsed?.clusterCategory, parsed?.clusters, parsed?.motion?.miniJack, parsed?.motion?.roll4),
        clusterBpm: Array.isArray(parsed?.clusters) ? weightedMeanClusterBpm(parsed.clusters) : null,
        jackShare,
        streamShare: clusterShare(parsed, STREAM_CLUSTERS),
        techCategory,
        clusterTrill: typeof parsed?.clusterCategory === "string" && parsed.clusterCategory.trim() !== "" ? TRILL_CLUSTER_CATEGORY.test(parsed.clusterCategory) : null,
        handstreamCluster: typeof parsed?.clusterCategory === "string" && parsed.clusterCategory.trim() !== "" ? HANDSTREAM_CLUSTER_CATEGORY.test(parsed.clusterCategory) : null,
        jumpstreamCluster: typeof parsed?.clusterCategory === "string" && parsed.clusterCategory.trim() !== "" ? JUMPSTREAM_CLUSTER_CATEGORY.test(parsed.clusterCategory) : null,
        handstreamEndurance: keyCount === 4 && !chartReadsLn && hasHandstreamEndurance(chartMsd?.values),
        msdValues: keyCount === 4 && !chartReadsLn && chartMsd?.values && typeof chartMsd.values === "object" ? chartMsd.values : null,
        techScore: vetoesTech ? 0 : patternScores.get("tech") ?? 0,
        chordjackScore: chordjackScore,
        motion: readMotionFeatures(parsed?.motion),
        lnRatio,
        lnEffectiveRatio,
        lengthSeconds: readLengthSeconds(row.total_length),
        keyCount
    };
}
return { SKILL_RATING_SKILLSETS, RICE_MSD_SKILLSETS, BASE_MSD_SKILLSETS, hasHandstreamEndurance, pickSkillsets, dominantSkillset, readsAsFlow, CLUSTER_SHARE_MIN, PATTERN_TAG_MIN_SCORE, chartSkillInfo4K }
})()

// player/dan-clears.ts 12–20, 100–131, 720–748, 753–833, 919–1078
const { danSkillsetBucketsForValues } = (() => {
function chartBelongsToTagBucket(bucket, chart) {
    if (bucket.clusterFamily === "tech") {
        if (chart?.techCategory != null) return chart.techCategory;
    } else if (bucket.clusterFamily != null) {
        const share = bucket.clusterFamily === "jack" ? chart?.jackShare : chart?.streamShare;
        if (share != null) return share >= CLUSTER_SHARE_MIN;
    }
    return (chart?.patterns ?? []).some((tag)=>bucket.tags.includes(tag));
}
const TRILL_JACK_MIN_CHORDJACK = 0.60;
const TRILL_JACK_CORROBORATED_CHORDJACK = 0.55;
const TRILL_JACK_CORROBORATED_SHARE = 0.15;
const TRILL_RUNNER_UP_MIN_LENGTH_SECONDS = 240;
function trillIsJack(chart, values) {
    if (chart?.clusterTrill !== true) return false;
    if (handstreamLedTrill(chart, values) && readsAsFlow(chart.clusterBpm, chart.motion?.roll4)) return false;
    if (chart.chordjackScore >= TRILL_JACK_MIN_CHORDJACK) return true;
    return chart.chordjackScore >= TRILL_JACK_CORROBORATED_CHORDJACK && (chart.jackShare ?? 0) >= TRILL_JACK_CORROBORATED_SHARE;
}
function handstreamLedTrill(chart, values) {
    if (chart?.clusterTrill !== true) return false;
    const read = chart.msdValues ?? values;
    return dominantSkillset(read) === "Handstream" || hasHandstreamEndurance(read);
}
const HANDSTREAM_TECH_MAX_LEAD = 1.5;
const ANCHORED_TECH_MIN_ANCHOR = 0.1;
function anchoredTechHandstream(chart, values) {
    if (chart?.techCategory !== true) return false;
    if (!readsAsFlow(chart.clusterBpm, chart.motion?.roll4)) return false;
    const anchor = chart.motion?.anchor;
    if (anchor == null || !(anchor >= ANCHORED_TECH_MIN_ANCHOR)) return false;
    const read = chart.msdValues ?? values;
    if (dominantSkillset(read) !== "Handstream" && !hasHandstreamEndurance(read)) return false;
    return Number(read?.Handstream ?? 0) - Number(read?.Technical ?? 0) <= HANDSTREAM_TECH_MAX_LEAD;
}
const STAMINA_TILE_JACK_VETO_SHARE = 0.30;
function danSkillsetBuckets(keyCount, side) {
    if (side === "ln") {
        if (keyCount === 4) return LN_SKILLSET_IDS.map((id)=>({
                id,
                tags: [
                    id
                ]
            }));
        if (keyCount === 7) {
            return [
                {
                    id: "lngeneral",
                    tags: [
                        "lngeneral",
                        "ln"
                    ],
                    anchor: true
                },
                {
                    id: "lntech",
                    tags: [
                        "lntech"
                    ]
                },
                {
                    id: "lninverse",
                    tags: [
                        "lninverse"
                    ]
                },
                {
                    id: "lnrelease",
                    tags: [
                        "lnrelease"
                    ]
                }
            ];
        }
        return [];
    }
    if (keyCount === 4) {
        return [
            {
                id: "jack",
                tags: [
                    "chordjack",
                    "speedjack"
                ],
                skillsets: [
                    "JackSpeed",
                    "Chordjack"
                ]
            },
            {
                id: "tech",
                tags: [],
                skillsets: [
                    "Technical",
                    "Jumpstream"
                ]
            },
            {
                id: "speed",
                tags: [],
                skillsets: [
                    "Stream"
                ]
            },
            {
                id: "stamina",
                tags: [],
                skillsets: [
                    "Handstream",
                    "Stamina"
                ]
            }
        ];
    }
    return [
        {
            id: "jack",
            tags: [
                "jack"
            ],
            clusterFamily: "jack"
        },
        {
            id: "tech",
            tags: [
                "tech"
            ],
            clusterFamily: "tech"
        },
        {
            id: "speed",
            tags: [
                "delay"
            ]
        },
        {
            id: "stream",
            tags: [
                "chordstream",
                "bracket"
            ],
            clusterFamily: "stream"
        }
    ];
}
function bucketsForClear(buckets, topSkillset, chart, values, rate = 1) {
    if (chart?.jackDemand === true || trillIsJack(chart, values)) {
        const jack = buckets.find((bucket)=>bucket.id === "jack" && bucket.skillsets != null);
        if (jack) return resolveTilesForClear([
            jack
        ], buckets, chart, values);
    }
    const override = buckets.find((bucket)=>bucket.skillsets != null && bucket.tags.length > 0 && chartBelongsToTagBucket(bucket, chart));
    if (override != null) return resolveTilesForClear([
        override
    ], buckets, chart, values);
    if (anchoredTechHandstream(chart, values)) {
        const tech = buckets.find((bucket)=>bucket.id === "tech" && bucket.skillsets != null);
        if (tech) return resolveTilesForClear([
            tech
        ], buckets, chart, values);
    }
    if (chart?.handstreamEndurance === true && chart.techCategory === false && chart.clusterTrill === false && !jackContaminated(chart.jackShare, headlineSparesJackVeto(chart))) {
        const stamina = buckets.find((bucket)=>bucket.id === "stamina" && bucket.skillsets != null);
        if (stamina) return [
            stamina
        ];
    }
    const contaminated = jackContaminated(chart?.jackShare ?? null, headlineSparesJackVeto(chart));
    const effectiveTop = topSkillset !== "Jumpstream" || chart?.clusterTrill == null ? topSkillset : chart.clusterTrill ? (enduranceSeconds(chart.lengthSeconds, rate) ?? 0) >= TRILL_RUNNER_UP_MIN_LENGTH_SECONDS ? jumpstreamRunnerUp(values, contaminated) : topSkillset : chart.techCategory === true ? jumpstreamRunnerUp(values, contaminated) : contaminated ? jumpstreamRunnerUp(values, contaminated) : "Stamina";
    const riceTiles = chart?.riceTiles;
    const filed = riceTiles != null && riceTiles.some((id)=>buckets.some((bucket)=>bucket.id === id)) ? riceTiles.flatMap((id)=>buckets.filter((bucket)=>bucket.id === id && bucket.skillsets == null)) : buckets.filter((bucket)=>bucket.skillsets ? effectiveTop != null && bucket.skillsets.includes(effectiveTop) : chartBelongsToTagBucket(bucket, chart));
    return resolveTilesForClear(filed, buckets, chart, values);
}
function resolveTilesForClear(filed, buckets, chart, values) {
    if (filed.length !== 1 || filed[0].skillsets == null) return filed;
    const primary = filed[0];
    const add = (id)=>{
        const sibling = buckets.find((bucket)=>bucket.id === id && bucket.skillsets != null);
        return sibling ? [
            primary,
            sibling
        ] : filed;
    };
    if (primary.id === "tech" || primary.id === "speed") {
        if (streamGap(values) > SPEED_TECH_MODEL_MAX_STREAM_GAP) return filed;
        const modelled = speedTechTiles(values, chart?.motion ?? null, chart?.techScore ?? 0);
        if (!modelled) return filed;
        const decided = buckets.find((bucket)=>bucket.id === modelled.primary && bucket.skillsets != null);
        if (!decided) return filed;
        if (!modelled.shared) return [
            decided
        ];
        const other = buckets.find((bucket)=>bucket.id === (modelled.primary === "tech" ? "speed" : "tech") && bucket.skillsets != null);
        return other ? [
            decided,
            other
        ] : [
            decided
        ];
    }
    if (primary.id === "stamina") {
        if (dominantSkillset(values) !== "Stamina") return filed;
        const base = dominantSkillset(pickSkillsets(values, BASE_MSD_SKILLSETS));
        if (base !== "Stream" && base !== "Technical") return filed;
        const modelled = speedTechTiles(values, chart?.motion ?? null, chart?.techScore ?? 0);
        if (!modelled) return filed;
        const lead = Number(values?.Technical ?? 0) - Number(values?.Stream ?? 0);
        if (Math.abs(lead) > SPEED_TECH_MODEL_MAX_STREAM_GAP) return lead > 0 ? add("tech") : filed;
        if (modelled.primary !== "tech") return filed;
        return add("tech");
    }
    return filed;
}
const SPEED_NEAR_TIE_MSD = 1.25;
const TECH_NEAR_TIE_MIN_SCORE = 0.8;
const TECH_NEAR_TIE_MSD_LEAD = 0.35;
const SPEED_TECH_MODEL = {
    bias: -0.4458,
    terms: [
        {
            mean: 0.0509,
            sd: 0.0463,
            weight: 1.0015
        },
        {
            mean: 0.0020,
            sd: 0.0047,
            weight: 0.8832
        },
        {
            mean: 0.0093,
            sd: 0.0120,
            weight: 1.0178
        },
        {
            mean: 0.2453,
            sd: 0.0571,
            weight: 0.2939
        },
        {
            mean: -0.3798,
            sd: 0.7222,
            weight: -0.1484
        },
        {
            mean: 0.3912,
            sd: 0.1990,
            weight: 0.8007
        }
    ]
};
const SPEED_TECH_INPUT_CLIP = 3;
const SPEED_TECH_DUAL_LOW = 0.35;
const SPEED_TECH_DUAL_HIGH = 0.95;
const SPEED_TECH_MODEL_MAX_STREAM_GAP = 1.75;
function streamGap(values) {
    const top = dominantSkillset(values);
    if (top == null) return 0;
    return Number(values?.[top] ?? 0) - Number(values?.Stream ?? 0);
}
function speedTechProbability(values, motion, techScore) {
    if (!motion) return null;
    const inputs = [
        motion.crossHandTrill,
        motion.miniJack,
        motion.anchor,
        motion.sameHand,
        Number(values?.Technical ?? 0) - Number(values?.Stream ?? 0),
        techScore
    ];
    let z = SPEED_TECH_MODEL.bias;
    for(let index = 0; index < inputs.length; index++){
        const term = SPEED_TECH_MODEL.terms[index];
        const input = Number(inputs[index]);
        if (!Number.isFinite(input)) return null;
        const standardised = (input - term.mean) / term.sd;
        z += term.weight * Math.max(-SPEED_TECH_INPUT_CLIP, Math.min(SPEED_TECH_INPUT_CLIP, standardised));
    }
    return 1 / (1 + Math.exp(-z));
}
function speedTechTiles(values, motion, techScore) {
    const probability = speedTechProbability(values, motion, techScore);
    if (probability == null) return null;
    return {
        primary: probability >= 0.5 ? "tech" : "speed",
        shared: probability > SPEED_TECH_DUAL_LOW && probability < SPEED_TECH_DUAL_HIGH
    };
}
const STAMINA_TILE_MIN_LENGTH_SECONDS = 240;
const STAMINA_HOLD_BASE_BAND = 0.5;
const STAMINA_HOLD_RIVALS = [
    "Technical",
    "Jumpstream",
    "Handstream"
];
function staminaHoldRival(values) {
    return Math.max(...STAMINA_HOLD_RIVALS.map((skillset)=>Number(values?.[skillset] ?? 0)));
}
const HANDSTREAM_NEAR_TIE_MSD = 0.95;
function jackContaminated(jackShare, headlineSpared = false) {
    if (headlineSpared) return false;
    return jackShare != null && jackShare >= STAMINA_TILE_JACK_VETO_SHARE;
}
function headlineSparesJackVeto(chart) {
    if (!chart) return false;
    if (chart.handstreamCluster === true) return true;
    if (chart.techCategory !== true && handstreamLedTrill(chart)) return true;
    return chart.jumpstreamCluster === true && chart.techCategory !== true && chart.clusterTrill !== true;
}
function jumpstreamRunnerUp(values, contaminated) {
    const pool = SKILL_RATING_SKILLSETS.filter((skillset)=>skillset !== "Overall" && skillset !== "Jumpstream" && !(contaminated && (skillset === "Stamina" || skillset === "Handstream")));
    return dominantSkillset(pickSkillsets(values, pool)) ?? "Jumpstream";
}
function bucketingSkillset(values, lengthSeconds = null, rate = 1, chartTechScore = 0, chartJackShare = null, chartHandstreamCluster = false, jackVetoSpared = false) {
    const top = dominantSkillset(values);
    if (top == null) return top;
    if (hasHandstreamEndurance(values) && !jackContaminated(chartJackShare, jackVetoSpared)) return "Handstream";
    const stream = Number(values?.Stream ?? 0);
    const endurance = enduranceSeconds(lengthSeconds, rate);
    const demandsEndurance = endurance != null && endurance >= STAMINA_TILE_MIN_LENGTH_SECONDS;
    if (top === "Stamina" && demandsEndurance && staminaHoldRival(values) >= stream - STAMINA_HOLD_BASE_BAND && !jackContaminated(chartJackShare, jackVetoSpared)) return top;
    const best = Number(values?.[top] ?? 0);
    if (top !== "Handstream" && chartHandstreamCluster && !jackContaminated(chartJackShare, jackVetoSpared)) {
        const handstream = Number(values?.Handstream ?? 0);
        if (handstream > 0 && handstream >= best - HANDSTREAM_NEAR_TIE_MSD) return "Handstream";
    }
    const nearTie = top === "Stream" || stream > 0 && stream >= best - SPEED_NEAR_TIE_MSD ? "Stream" : top;
    if (nearTie === "Stream") {
        const technical = Number(values?.Technical ?? 0);
        const techBacked = chartTechScore >= TECH_NEAR_TIE_MIN_SCORE && technical > 0 && technical >= stream - SPEED_NEAR_TIE_MSD;
        const leadBacked = chartTechScore >= PATTERN_TAG_MIN_SCORE && technical > 0 && technical - stream >= TECH_NEAR_TIE_MSD_LEAD;
        return techBacked || leadBacked ? "Technical" : "Stream";
    }
    if (nearTie === "Handstream" && jackContaminated(chartJackShare, jackVetoSpared)) {
        return bucketingSkillset(pickSkillsets(values, RICE_MSD_SKILLSETS), null, 1, chartTechScore, chartJackShare, chartHandstreamCluster, jackVetoSpared);
    }
    if (nearTie !== "Stamina" || lengthSeconds == null) return nearTie;
    if (demandsEndurance && !jackContaminated(chartJackShare, jackVetoSpared)) return nearTie;
    return bucketingSkillset(pickSkillsets(values, BASE_MSD_SKILLSETS), null, 1, chartTechScore, chartJackShare, chartHandstreamCluster, jackVetoSpared);
}
function enduranceSeconds(lengthSeconds, rate) {
    if (lengthSeconds == null) return null;
    const played = lengthSeconds / (Number.isFinite(rate) && rate > 0 ? rate : 1);
    return Math.max(lengthSeconds, played);
}
function danSkillsetBucketsForValues(keyCount, side, values, lengthSeconds = null, rate = 1, chart) {
    const top = bucketingSkillset(values, lengthSeconds, rate, chart?.techScore ?? 0, chart?.jackShare ?? null, chart?.handstreamCluster === true, headlineSparesJackVeto(chart));
    return bucketsForClear(danSkillsetBuckets(keyCount, side), top, chart, values, rate).map((bucket)=>bucket.id);
}
return { danSkillsetBucketsForValues }
})()

export { parseManiaBeatmap, analyzeManiaPatterns, chordJackRows, classifyFourKeyJackDemand, motionFeatures, analyzeEffectiveLn, chartSkillInfo4K, danSkillsetBucketsForValues, SKILL_RATING_SKILLSETS, BASE_MSD_SKILLSETS, pickSkillsets, dominantSkillset }
