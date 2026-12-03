# AWOP-09-09 Artifact の送信再試行

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T08:57:49Z

## 実行結果

旧版の既定値に合わせ、検査済みの同一 Artifact に対して、未送信と確認できた場合に限り最大3回送信する。試行ごとに承認を照合する。応答が不明、または承認・Session が失効した場合は再送しない。同一 ID の内容・Digest 変更は拒否する。

## 検証

- Artifact 関連23件が成功。未送信時の上限、試行間の承認失効、結果不明時の保留、正しい応答後の二重送信拒否を確認した。
- Runner 最終作業ツリーの固定依存 Workspace テスト273件が成功。

## Findings

- 旧版の `sendArtifact` は認証と検査を経る輸送メソッドとして存在する。登録済み Runner ソースからそのメソッドを呼ぶ自動 Artifact の発行元は確認できなかった。Rust の送信境界は合成入力で検証した。
