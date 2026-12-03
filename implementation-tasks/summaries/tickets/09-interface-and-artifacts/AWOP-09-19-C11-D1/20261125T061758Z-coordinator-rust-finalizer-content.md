# AWOP-09-19-C11-D1 Rust Finalizer のステージ済みツリー照合候補

- Worker: Coordinator
- Attempt: 旧版との内容識別子の照合
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T06:17:58Z

## 結果

`src/finalizer/process-ports.ts` と `src/repository/manual-integration-verification.ts` を根拠に、Git index と tree から通常の v3 識別子と、固定基準からのワークフロー変更識別子を求める Rust 候補を作成した。Git entry mode、パス、オブジェクト ID、ワークフローの変更種別とファイル内容を照合し、JavaScript と同じパス順序と JSON フィールド順序を使用した。

## 検証

- 旧版と同じアルゴリズムから作った検証値に双方が一致した。Git の mode だけの変更、追加と削除、不正な index stage、予約チャネルの混入のケースを確認した。
- 使い捨ての実 Git でステージ内容を tree に書き出し、両方の識別子が一致することを確認した。外部接続や実プロジェクトの Git 操作は不要だった。
- 隔離した Cargo target で Finalizer テスト12件が通過した。候補パッチの適用前検査と空白確認が成功した。

## 引継ぎ

候補は共通基盤の `runner-finalizer-content-candidate-20261125.patch` に保存した。SHA-256 は `7a3e41131820caafbbe5cdac57aec3c2de61e83cc419d8f98a4356288767430f`。Runner の常駐起動には組み込んでいない。

実行には現在の Worktree capability、固定基準 Commit、読み取った blob の Git object ID 照合、Commit 前後の状態確認を組み込む必要がある。新規 Commit、Push、Draft PR の実行はこの記録の受入範囲に含まれない。
