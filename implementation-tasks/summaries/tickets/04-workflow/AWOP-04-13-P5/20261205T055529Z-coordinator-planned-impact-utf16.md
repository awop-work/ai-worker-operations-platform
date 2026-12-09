# AWOP-04-13-P5 Planned ImpactのUTF-16互換性を確認

- Worker: coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-05T05:55:29Z

## 実行結果

Planned Impactの公開パーサーに、UTF-16を保持するJSON文字列の入口を追加した。不対サロゲートとNULを許容する状態を検証し、旧TypeScriptと同じJSONに出力する。既存の `Value` APIは維持した。[Workerの報告](20261205T055159Z-slot-1-attempt-01.md)

## 検証

- オフラインで現行Rustをビルドし、旧TypeScript `11c5bc6` のパーサーと19ケースを比較した。成功10件は出力バイト列が一致し、拒否9件は両方で拒否した。深さ、状態の個数、バイト数、ProjectとEvidenceの照合を含む。
- Workerの対象Rust試験は、既存 `Value` APIの成功・拒否を含めて成功した。対象2ファイルの `git diff --check` も成功した。

## Follow-up

Runnerの新規会話結果で任意状態のキー順を保持する作業は継続中。PostgreSQLへの保存と配布版での挙動はこの検証の対象外。
