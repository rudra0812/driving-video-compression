# Driving video · Task-aware compression

[Interactive study](https://rudra0812.github.io/driving-video-compression/) · [Benchmark](https://github.com/commaai/comma_video_compression_challenge) · [Rudra Pratap Singh](https://www.linkedin.com/in/rudra0812singh/)

Can a compact scene description preserve the decisions of two vision models? The hybrid scored 0.7552 on a local 600-pair CPU evaluation. The personal goal was 0.065. Here is where the remaining error came from.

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

## 04 / The decision to stop

At zero distortion the target allows 97,618 archive bytes. Each additional wrong label consumes the same score as approximately 1.27 bytes. The best lossless map stream already exceeds that ceiling by 23,549 bytes before adding the renderer or motion.

A separate all-pair training experiment still missed 389,182 labels, costing about 0.330 points. The ten-pair latent prototype also missed its budget. I stopped this design because size and accuracy each independently ruled it out. The study covers one clip and makes no claim about other architectures or drives.

## 05 / Rate–distortion budget

For N = 117,964,800 labels and E disagreements, S = E/N. At fixed motion error P, the limiting archive size is B = (37,545,489 / 25) × (0.065 − 100E/N − √(10P)). A strict pass requires fewer bytes than this limit. One extra wrong label lowers the limit by 1.273 bytes. This exchange rate applies to predictions measured after reconstruction.

![Rate–distortion budget](figure-model.svg)

Analytical limits for the 0.065 target. The dashed line shows the smaller budget at nonzero motion error. The recorded 131,138-byte archive exceeds both limits.

## Research status

Independent local study with AI-assisted implementation and analysis. No leaderboard submission. The interactive example uses recorded aggregates or a scoring formula. Research code and experimental inputs remain private.
