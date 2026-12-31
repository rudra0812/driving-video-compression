# Driving video · Task-aware compression

[Interactive study](https://rudra0812.github.io/driving-video-compression/) · [Benchmark](https://github.com/commaai/comma_video_compression_challenge) · [Rudra Pratap Singh](https://www.linkedin.com/in/rudra0812singh/)

Can a compact scene description preserve the decisions of two vision models? The hybrid scored 0.7552 on a local 600-pair CPU evaluation. Segmentation contributed 0.4286 points, the largest part of the score.

[Measurements](measurements.csv) · [Experimental protocol](#experimental-protocol)

## Read the result in three steps

1. Open the [score calculator](https://rudra0812.github.io/driving-video-compression/) at the measured settings.
2. Reduce only the archive size. Even a hypothetical zero-byte archive leaves about 0.668 points from label disagreement and motion error.
3. Restore the measured settings and change the error terms. A real encoder can change all three terms together.

| Measurement | Where it enters the calculation |
| --- | --- |
| 131,138 archive bytes | Rate penalty |
| 0.00428576 label disagreement | Fraction of pixels whose predicted class changes |
| 0.00572887 motion MSE | Pose penalty after the square-root transform |

### Recalculate from the published measurements

Run this in the repository root with Python 3. It reads the rounded CSV values and needs no video or model weights.

```python
import csv
from math import sqrt

with open("measurements.csv", newline="") as source:
    run = {r["metric"]: float(r["value"]) for r in csv.DictReader(source)
           if r["experiment"] == "hybrid" and r["variant"] == "archive"
           and r["pairs"] == "600"}
score = 100 * run["disagreement_fraction"] + sqrt(10 * run["pose_mse"]) + 25 * run["bytes"] / 37545489
print(round(score, 4))
```

[Page](index.html) · [Calculator](demo.js) · [Measurements](measurements.csv). The arithmetic reproduces the reported score to four decimals. A fresh model evaluation would require the original inputs and evaluator.

## 01 / What the evaluator sees

The encoder extracts scene labels. A compact renderer rebuilds the second frame of each pair. A motion model generates the first using expansion or a learned displacement field. SegNet compares labels on the second frame and PoseNet measures changes in predicted motion across the pair.

The objective is J = 100S + √(10P) + 25B / 37,545,489. S is the fraction of labels that disagree, P is motion mean squared error and B is total archive bytes. Lower scores are better. This objective does not measure visual fidelity.

![01 / What the evaluator sees](figure-1.svg)

Rounded contributions. Even eliminating all archive bytes leaves approximately 0.668 points.

## 02 / A lossless intermediate stream

Reading maps by columns reduced the stream by 26,615 bytes relative to raster order. A 96 → 64 → 32 → 1 online predictor updated every 256 selected samples. The decoder learns from previously decoded symbols, so the stream carries no predictor weights.

Mode 19 mixed neural and context log odds at 60/40. Decoding reproduced 117,964,800 labels byte for byte in about 31 seconds on the test Mac. Block displacement instead added 1,104 bytes over mode 13. The tests establish local repeatability only.

![02 / A lossless intermediate stream](figure-2.svg)

Only the label stream is measured here. The complete hybrid archive occupied 131,138 bytes.

## 03 / The price of fewer weights

On a separate 12-pair screen, moving from half precision to four-bit weights saved 23,992 bytes with a small change in label disagreement. Ternary weights saved another 4,944 bytes but more than doubled disagreement relative to four-bit weights.

The renderer trained on 50 pairs from the same drive. The screen used disjoint pairs. Replicating coarse labels at stride two or four increased error. A learned upsampler remains an open question.

![03 / The price of fewer weights](figure-3.svg)

Bytes in the first three rows refer to renderer weights alone. These are diagnostic runs.


| Component | Evaluator input | Score contribution |
|---|---:|---:|
| Semantic disagreement | 0.00428576 | 0.42858 |
| Pose MSE | 0.00572887 | 0.23935 |
| Archive | 131,138 bytes | 0.08732 |

For two encodings of the same clip, the exact change in score is

$$
\Delta J = \frac{100(E_2-E_1)}{117964800}+\sqrt{10P_2}-\sqrt{10P_1}+\frac{25(B_2-B_1)}{37545489}
$$

A negative change favors the second encoding. The square root applies to each aggregate pose error before subtraction.

## 04 / Independent constraints on rate and accuracy

At zero distortion the target allows 97,618 archive bytes. Each additional wrong label consumes the same score as approximately 1.27 bytes. The best lossless map stream already exceeds that ceiling by 23,549 bytes before adding the renderer or motion.

A separate all-pair training experiment still missed 389,182 labels, costing about 0.330 points. Even with perfect motion and zero archive cost, that label error exceeds the 0.065 research target. The study covers one clip and makes no claim about other architectures or drives.

## 05 / Rate–distortion budget

For N = 117,964,800 labels and E disagreements, S = E/N. At fixed motion error P, the limiting archive size is B = (37,545,489 / 25) × (0.065 − 100E/N − √(10P)). A score below 0.065 requires fewer bytes than this limit. One extra wrong label lowers the limit by 1.273 bytes. This exchange rate applies to predictions measured after reconstruction.

![Rate–distortion budget](figure-model.svg)

Analytical limits for the 0.065 target. The dashed line shows the smaller budget at nonzero motion error. The recorded 131,138-byte archive exceeds both limits.

## 06 / Motion correction on held-out pairs

> **P = mean((predicted pose − reference pose)²)**

A learned 18 × 24 displacement field stores horizontal and vertical corrections in half-pixel steps. Fitting on ten pairs and evaluating on ten different pairs reduced pose MSE by 50.4%.

![Motion correction on held-out pairs](figure-6.svg)

A small motion-only comparison on the same drive. These errors belong to a different experiment from the complete archive.

## 07 / What survives reconstruction?

> **ΔJ = 100ΔS + 25ΔB / 37,545,489   (fixed P)**

A lookup table learned from 50 examples used 2 × 2 neighborhoods to restore coarse maps. On 550 other examples, phase-zero map errors fell from 666,489 to 538,355. A separate 12-pair rendering test shows how much of that gain reached the vision model.

![What survives reconstruction?](figure-7.svg)

Compared with full resolution, the lookup table added 0.2108 score points in label error. Saving 62,296 bytes recovered only 0.0415 points, even before table storage.

## 08 / Motion precision and archive capacity

> **Bₘₐₓ = floor((0.065 − √(10P)) × 37,545,489 / 25)**

Holding label predictions perfect isolates the rate cost of motion. At P = 0.0001, motion alone uses nearly half the objective. Reducing that error to 0.000001 frees more than 42,000 bytes at the same score.

![Motion precision and archive capacity](figure-8.svg)

Calculated ceilings for zero label error. These are upper bounds, not measured archive sizes.

## Experimental protocol

The local CPU evaluation used batches of three pairs. The reference revision was 2c1e5b2cc22e94802a75e233250007b3477af8f3. The 12-pair screen sampled indices 5, 55, …, 555. The training subset sampled every twelfth pair starting at zero. Both subsets came from the same clip.

[Download selected measurements (CSV)](measurements.csv)

## Evaluation scope

Independent local evaluation. No leaderboard submission. The interactive example uses recorded aggregates or a scoring formula. Research code and experimental inputs remain private.
