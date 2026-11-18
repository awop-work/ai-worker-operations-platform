# native-error-cp-next-safe-review-20261103 実行Summary

- Task: native-error-cp-next-safe-review-20261103
- Worker: slot-2
- Attempt: 616e3e54-b828-4e22-818e-ec4f88e12a96
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T02:09:16.127Z

## 実行結果

読み取り専用で候補を調査したが、generic error mapping と間接呼び出しを含めた確認が完了していないため、安全に置換できるファイル群は確定できなかった。

## 変更Path

- なし

## 検証

- rg による src、tests のエラー定義・guard・呼び出し元の検索、および requirements/03-request-contract.md の確認: 実施。テスト、DB、外部サービスへの接続は契約に従い実行していない。

## Findings

- 報告（未検証）: 反例: src/control-server/conflict/conflict-input.ts のエラーは、src/control-server/conflict/conflict-snapshot.ts:371 で guard、code、field を使って Project scope 等のエラーに変換される。単純な native Error への置換は不可。
- 報告（未検証）: 反例: src/control-server/workflow/verification-snapshot/verification-snapshot-finalizer-guard.ts のエラーは、src/app/api/runner/v1/finalizer/route.ts:299 で guard と code を使い HTTP 409 と応答内容を決める。単純な置換は不可。
- 報告（未検証）: 反例: src/control-server/analysis/generic-analyzer-contract.ts のエラーは、src/control-server/analysis/incremental-analysis.ts:199 や generic-analyzer-analysis.ts などで分類に使われる。guard の削除はエラー伝播を変え得る。
- 報告（未検証）: 調査候補: src/control-server/analysis/map-change-approval-evaluation-input.ts:55 の family は同ディレクトリの map-change-approval.ts:94 からも発行される。guard の本番参照は見つかった範囲では再 export だが、authoritative reader、gate repository、および汎用マッピングを通る例外伝播の確認が不足しており、安全な置換対象とは判定できない。関連 unit test は tests/unit/awop-08-09-c0-map-change-approval.test.ts。置換する場合も Project scope、入力拒否、authoritative state 不可、stale 判定を維持する必要がある。
- 報告（未検証）: 調査候補: src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:1121 と verification-snapshot-content-contract.ts:449,565 は、それぞれ発行済みエラーを内部 catch で再送出する。guard の単純な削除や instanceof Error への置換は、未知の例外の正規化と区別が変わるため安全とは確認できない。関連 unit test は tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts と tests/unit/awop-04-08-d2-content-digest-comparison.test.ts。

## Follow-up

- 候補について、各公開関数から production composition・route・callback・汎用 code/message mapper まで例外経路を追跡し、リテラル比較と再送出を確認してから置換対象を確定する。
- 候補確定後、対象 unit test の拒否条件と正常系を維持し、永続化や transaction 経路に影響する場合は対応する専用 DB integration test を確認する。現時点では必要な DB 検証を確定できない。
