# native-error-intake-cross-review-20261103 実行Summary

- Task: native-error-intake-cross-review-20261103
- Worker: slot-1
- Attempt: 43191163-1221-42c3-811a-a14e4e97aa6f
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-02T16:28:23.918Z

## 実行結果

候補には具体的なSchema項目エラーが失われる箇所があるため、現状のまま適用することは推奨できません。全候補と現行実装の完全な照合は未了です。

## 変更Path

- なし

## 検証

- 読み取り専用の候補・現行差分と指定Ticketの確認: 実施。テスト、DB、IPC、ネットワーク接続は実行していません。依頼文に記載された過去の成功結果は独立に検証していません。

## Findings

- 報告（未検証）: 要修正: Control Planeの候補 task-contract-repository-input.ts:249-251 と task-contract-version/store.ts:351-353,385-387 は、Task Contractの失敗コードと具体的な項目を捨て、一律に field=contract の入力エラーへ変換します。現行実装は検証エラーを伝播し、例えば SCOPE_CONFLICT/scope を呼出側が識別できます。候補の integration/awop-03-04-task-contract-scope-evidence.test.ts:666-674 は別途validatorを呼んで詳細を確認するため、Repositoryから詳細が失われることを隠しています。AWOP-03-04-D0-task-contract-schema.md:31,44 は項目単位のエラーを要求します。安全な既知コード・項目をRepository境界でも伝え、実際に返るエラーをテストしてください。
- 報告（未検証）: 要修正: Protocol候補 runner-api/request-intake-contract.ts:265-274 は構造化結果にSchema項目を保持しますが、同:310-317、runner-conversation-contract.ts:1601-1606,1718-1725 の既存throwing parserはそれを汎用Errorへ変換します。現行では入れ子のTask Contract検証エラーが伝播するため、公開parserの利用者は不正な goal 等を特定できなくなります。ユーザーが許可したコンストラクタ互換性の破壊とは別に、必要な項目詳細を保持する方式と、各公開入口の否定テストが必要です。
- 報告（未検証）: 確認済みの限定事項: Protocol候補 task-contract-schema.ts:660-682 の直接validatorは失敗コードと既知の項目を結果として保持し、throwing入口も既知項目をメッセージに含めます。Runner候補 local-cli-adapter.ts:783-785,821-836 はintakeの構造化失敗をPAYLOAD_INVALIDへ渡し、同:707-818 はworkspaceをfinallyで解放します。ただし、全入力・エラー順序・例外経路の等価性を確認できたわけではありません。
- 報告（未検証）: 例外偽装について、Runner候補 tests/unit/conversation-failure-diagnostics.test.ts:94 以降は外部コールバックが既知メッセージを投げてもPROCESS_FAILEDになることを確認する設計です。一方、既存の項目詳細の伝播テストが置換されているため、正当な検証失敗の詳細を実際の各入口で保持する回帰テストが必要です。
- 報告（未検証）: 実DBでは、Project・Repository・Evidenceの認可、書込み途中の失敗時のTransaction rollback、Versionとdigestの整合性が候補Snapshotで未検証です。実IPCでは、認証済みRunnerの結果送達、停止・中断時のprocess cleanupと一時workspace解放が未検証です。候補の偽DBによるtransaction開始前拒否テストは、実DBのrollbackを証明しません。

## Follow-up

- 具体的なSchema項目と失敗種別を公開・永続化入口で保持する修正案を再レビューしてください。
- 残りの候補差分とテストをすべて照合し、適用後の同一Snapshotで専用DBの非skip統合テストと実IPC・process cleanupの検証を実施してください。
