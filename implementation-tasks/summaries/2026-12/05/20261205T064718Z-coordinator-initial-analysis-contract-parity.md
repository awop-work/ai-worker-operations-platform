# 初期解析の進捗と影響提案の契約照合

- Worker: coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T06:47:18Z

## 実行結果

旧Protocol `11c5bc6` の進捗と初期影響提案のテスト2ファイルを、現行Rustの共有ケース、単体試験、合成入力と照合した。IDと連番の検証、進捗の受理と再送、提案の許容項目・識別子・nonce、ダイジェスト計算を確認した。アクセサ、配列の疎な要素、Proxy、オブジェクトの凍結はTypeScriptの既存試験で確認した。[Workerの報告](20261205T064520Z-g2-protocol-legacy-contract-coverage-slot-1-attempt-02.md)

## 変更Path

なし。

## 検証

- 固定版のTypeScriptを既存のコンパイラでメモリ上で変換し、元のテスト10件を実行した。10件成功。
- 現行Rustの `progress_order_and_replay` と `digest_excludes_only_root_fields` は各1件成功。Workerの合成プローブはビルド中に中断した。Coordinatorが既存のライブラリで再リンクし、未確認のID、連番上限、状態、理由、提案の拒否、ダイジェストの同値を確認した。

## Findings

- 不対サロゲートを含む文字列で、旧TypeScriptのダイジェスト関数はハッシュを返し、現行Rustは `serde_json::Value` の入力時に拒否した。これは共有ヘルパー境界の観測結果。
- Runnerの `analysis/draft.rs` とControl Planeの `runner_initial_analysis_draft.rs` は構造化された草案をダイジェストに渡す。この入力が通常の草案の生成・保存まで届く条件は未確認。G2の既存集計は維持した。

## Follow-up

通常草案の生成元、公開受領の入力処理、永続化の境界を照合し、今回の入力差が移植修正を要するか判断する。
