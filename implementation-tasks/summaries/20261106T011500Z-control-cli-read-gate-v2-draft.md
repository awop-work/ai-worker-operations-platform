# CLI Task読み取りの認可拒否の整理案・再検討

- Worker: Coordinator
- Outcome: partial（実ソース反映済み、最終検証・受入未完了）
- Execution Repository: Control Plane
- Updated At: 2026-11-06T01:15:00Z

## 実行結果

最初の案で見つかったtransaction終了時の拒否理由の変化を修正した。認可判定は拒否理由を値として返し、拒否されたtransactionは組み込みErrorで中断する。中断したErrorと拒否理由はその読取り操作の内部だけで対応付け、外部からの既存形式のError分類も維持する。

## 検証

- 変更前と再検討後の案について、認可拒否の優先順位、拒否後の読取り停止、予期しないDB例外、成功時に加え、拒否時のtransaction中断と終了失敗の注入を含む14件が双方とも成功。
- Session、Runner所有者、Binding、Membership、権限の256通りの組合せを変更前後で比較し、返却結果、DB読取りの順序、transaction中断が一致。
- 異なる拒否理由の2つの同時読取りについて、それぞれの理由が混ざらず両transactionが中断することを変更前後で確認。
- 利用中のPrisma Client実装が、transaction callbackの例外をrollback後に同じ例外として再送出することを静的に確認。実DBの実行結果ではない。
- 仮想適用した本体・全対象テストの型検査と対象2ファイルのLintが成功。
- ユーザーの明示的な承認を受けて実ソースへ反映し、反映先が検証済みの差分案と一致すること、本体・全対象テストの型検査、対象Lint、対象14件、`git diff --check`の成功を確認。
- 専用PostgreSQLの認可・失効テストは、ユーザーの指示どおり最終検証へ残している。
- 独立した設計確認では、既存DB競合テストが最初の読取り前にSessionを失効させており、RepeatableReadのsnapshot確定後の失効は直接確認していないことを特定。設計確認は候補差分そのものを対象にしておらず、差分の独立確認は未完。

## Follow-up

- 実ソースの独立レビュー、実DB検証、正式受入が必要。
