# Runner未署名配布物の現行検証

- Worker: coordinator
- Outcome: unsigned distribution validation passed; formal acceptance pending
- Execution Repository: runner、protocol
- Updated At: 2026-11-18T01:40:22Z

## 検証

- Runner入力 `1f01e706b42c21dc2961b4da8e4fe6d8df28fc42bc9c5803328da276f39f7700` とProtocol入力 `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` に対応するNativeビルドから、未署名DMGを作成した。
- 作成処理内でDMGのチェックサム、読み取り専用マウント、内容、解除を検証し、展開済み配布物も別途検証した。DMGのSHA-256は `6942b56be60a74f917181fac1b2df10a09ff7691623aed8b856858a68b7376c7`。
- 最初の試行は、書き込みを検証用コピーに限定した隔離設定でmacOSのディスクイメージ作成が拒否された。小さな一時イメージで原因を切り分け、外部通信を遮断したまま作業用の新しい出力先で再実行した。

## 留保

- 署名、公証、公開、実Guest、Hosted CIおよび正式受入の成功を示す結果ではない。
