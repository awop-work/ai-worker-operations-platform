# draft-explicit-outcomes-candidate-review-20261103 実行Summary

- Task: draft-explicit-outcomes-candidate-review-20261103
- Worker: slot-1
- Attempt: c55e4d24-dc66-425e-be53-3fcb32290a80
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T05:34:31.136Z

## 実行結果

候補パッチの静的レビューでは、明確な実装上の回帰は確認できませんでした。不完全な Draft の修正再送は、候補コード上は受理可能です。ただし、CAS・挿入失敗を Supervisor 経由で再送しない検証と、実 PostgreSQL での確認が不足しており、受け入れ条件を完了とは判定できません。

## 変更Path

- なし

## 検証

- shasum -a 256: staged patch and three pre-worker files: 指定された4件の SHA-256 はすべて一致。候補2ファイルと現行ファイルの差分も staged patch と一致。
- Read-only diff and source inspection: 3ファイルの pre-worker snapshot、現行コード、候補コード、対象 Ticket と要件を照合。制約に従いテスト、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: 事実: 候補の [local path omitted] は preparation を transaction 開始前に行い、例外のプロパティを読まず INVALID として返す。Supervisor は明示的な PRE_WRITE_REJECTED をキャッシュしないため、同一 Operation の修正 Result は再処理される。pre-worker の同名テストも修正再送の成功を期待していた。
- 報告（未検証）: 事実: transaction 内の明示的な拒否は transaction runner の完了後に返る。CAS、挿入、commit などの例外は外へ伝わり、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:336 で例外の code を読まずに失敗を Operation 単位でキャッシュする。requester の不一致、状態・version、既存 Operation の比較は保存前に検査される。
- 報告（未検証）: 事実: src/control-server/persistence/request-repository.ts:379 は OPEN Question を確認してから状態更新を行う。候補の通常 save は明示的な拒否を従来の repository error に変換し、transaction-bound API は Supervisor ingress を公開しない。候補の unit test は OPEN 拒否、通常 save の挿入失敗時の rollback、外側 transaction への拒否伝播をメモリ実装で確認している。
- 報告（未検証）: 提案: [local path omitted] 以降に、Supervisor 経由で CAS の失敗と Draft 挿入失敗を注入し、同一および修正 Result の再送時に永続化 Port が再実行されないことを検証するケースが必要。現状の挿入失敗テストは通常 save の rollback のみを検査し、commit 失敗テストは書込み前の拒否後だけを扱う。
- 報告（未検証）: 提案: 同テスト:601 の修正再送テストは pre-worker が検証していた readCurrent の Draft ID を件数確認に置き換えている。正しい Draft が current として読めることも維持すると、誤った行の保存を検出できる。
- 報告（未検証）: 未解決: 対象 Ticket は専用 PostgreSQL で有効 Draft、OPEN Question、stale Request、拒否時の永続化なしを要求する。今回の許可された read scope に integration test は含まれず、DB 実行も禁止されているため、実 DB の rollback・競合・commit 挙動および既存 integration coverage は確認できていない。

## Follow-up

- CAS・挿入・書込み後 commit 失敗の Supervisor 再送テストを追加し、専用 PostgreSQL で対象 Ticket の必須検証を実施する。
