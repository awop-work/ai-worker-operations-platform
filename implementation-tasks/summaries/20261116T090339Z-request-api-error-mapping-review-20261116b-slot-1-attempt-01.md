# request-api-error-mapping-review-20261116b 実行Summary

- Task: request-api-error-mapping-review-20261116b
- Worker: slot-1
- Attempt: 9abb2e58-6580-4c67-9857-2bcea60d1727
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T09:03:39.483Z

## 実行結果

候補パッチには型検査を通らない欠陥が1件あります。その他の変更箇所では、エラー分類、認可、Transaction境界、Mutation順序の変更は確認されませんでした。

## 変更Path

- なし

## 検証

- 候補パッチと指定された現行実装・要件・テストの読み取り比較: 実施。指定に従い、パッチの適用、テスト、DBアクセスは行っていません。

## Findings

- 報告（未検証）: [P1] 候補は mapRepositoryError を requestRepositoryErrorCode に置き換えますが、src/control-server/request/request-api.ts:581 と同ファイル:663 の呼び出しを残しています。適用後は未定義の識別子となり型検査に失敗します。実行された場合も、両読取処理で repository.read が例外を投げると ReferenceError が元のエラーを置き換え、not-found の null 変換や未知エラーの伝播を損ないます。両箇所をコード分類に合わせて更新し、入力不正の発行と not-found の null 変換を維持する必要があります。
- 報告（未検証）: 観察: repository、approval、reapproval の各 switch の対応コードは現行と一致します。WeakSet による発行元の識別、Error の name・message・code・field、既存 Request API エラーの再送出、および他の未知エラーの再送出も、上記の残存呼び出しを除き現行と同じです。根拠: src/control-server/request/request-api.ts:117、:360、:413 と src/shared/error-family.ts。
- 報告（未検証）: 観察: 候補は認可判定や承認・再承認の Transaction、Mutation、Audit の順序を変更していません。Requester のみが承認でき、Approval と APPROVED 遷移を原子的に確定する要件は implementation-tasks/03-request-contract/tickets/AWOP-03-05-D1-requester-approval-transaction.md に記載されています。
- 報告（未検証）: 未確認: 候補は未適用で、指定された読み取り専用スコープ外の利用箇所や、修正後の型検査・実DBでの挙動は確認していません。

## Follow-up

- 残存する2箇所の呼び出しを修正した候補について、型検査と対象の読取エラー分類を検証してください。
