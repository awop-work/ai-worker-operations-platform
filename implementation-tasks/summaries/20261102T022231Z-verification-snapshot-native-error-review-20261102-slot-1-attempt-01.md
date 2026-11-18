# verification-snapshot-native-error-review-20261102 実行Summary

- Task: verification-snapshot-native-error-review-20261102
- Worker: slot-1
- Attempt: 205278cc-7893-4297-a06d-55f75d5c196b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T02:22:31.999Z

## 実行結果

指定範囲では、本番処理が binding・content のエラー種別を分岐に使う箇所は確認されなかった。固定メッセージの組み込み Error と外側の一律サニタイズに集約できる。ただし、指定範囲外に存在し得る本番 consumer は調査できないため、全 consumer の確認は未完了。

## 変更Path

- なし

## 検証

- 指定 read scope 内の rg、対象コードおよび requirements の読み取り: 完了。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:35-137 は INPUT_INVALID、VERSION_INVALID、VALIDATION_INVALID、EVALUATOR_INVALID、IMPACT_INVALID、NOT_PASSING、IDENTITY_MISMATCH、TARGET_MISMATCH、RESULT_ID_REQUIRED の各コード、限定された field、固定メッセージを Error に付け、family identity で判定する。外側の catch は同 family だけを再送出し、その他を INPUT_INVALID に変換する（同:1120）。
- 報告（未検証）: 観察: src/control-server/workflow/verification-snapshot/verification-snapshot-content-contract.ts:21-98 は INPUT_INVALID、VERSION_INVALID、DIGEST_INVALID、IDENTITY_MISMATCH、REFERENCE_MISMATCH、PATH_DUPLICATE と限定 field を付ける。normalize と compare の外側 catch は同 family を再送出し、未知の例外を INPUT_INVALID に変換する（同:448、564）。parseSnapshot の内部 catch は意図的に snapshot エラーへまとめ、isVerificationSnapshotContentMatch は全例外を false にする（同:471、573）。
- 報告（未検証）: 観察: binding の本番入口 verification-snapshot-acceptance.ts:250-267 は family、code、field を読まず、全例外を固定の accepted-result エラーに変換する。task-workflow-production-continuation.ts:457-472 は受理後に transaction 内で activate と状態遷移を行い、同:597 の再開処理は失敗した Result を pending に保つ。repository は binding の値と型を利用するが、このエラー family を参照しない。
- 報告（未検証）: 観察: content の指定範囲内の本番 consumer verification-snapshot-invalidation-contract.ts:524-548 は normalize と compare の例外を固定の content エラーへ変換し、成功時の identity と matches を使う。code、field、family identity は読まない。requirements/04-workflow.md:158、176-178 は Snapshot の内容照合と不一致時の停止を要求する。
- 報告（未検証）: 観察: task-transport.ts:317-330、2715-2725、2781-2789 は許可リストにある code と workflow cause を診断・永続化失敗の分類に使う。binding/content のコードはその許可リストにない。binding 失敗は acceptance の固定 Error に変換され、transaction conflict や Validation Result persistence failure の専用判定とは区別される。未知の workflow 失敗は ingress rejection、該当する永続化失敗は unavailable になる。
- 報告（未検証）: 観察: tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts:251-261 は family identity と複数の binding code を検証し、tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:173-203 は family identity と reference、identity、duplicate-path の各 code を検証する。指定範囲で確認した production consumer はこれらの細分を消費しない。
- 報告（未検証）: 提案: 両 contract の family 定義と code・field ベースの throw helper を除き、各拒否箇所で固定文言の new Error を直接 throw する。公開 validator の外側 catch は caught Error を判別・再送出せず、固定の一般的な入力エラーを新たに throw する。既存の内部 catch、全 validation、trusted binding の WeakSet、比較結果、transaction と retry の境界は維持する。詳細分類を維持する必要が後から確認された場合は、例外の message や付与可能な property を分類せず、内部の明示的な typed result で運ぶ。
- 報告（未検証）: 危険な置換: 外側 catch を削除する、catch したすべての Error を再送出する、または message/code で既知エラーを判定すると、入力由来の getter・Proxy や依存処理が投げた任意メッセージを露出したり、偽装された値を既知失敗として扱ったりする。content の parseSnapshot と false 変換も削除しない。
- 報告（未検証）: 検証提案: 上記の D1・D2 unit tests を family metadata ではなく拒否、固定の安全なメッセージ、成功・不一致の結果に合わせて更新し、例外を投げる Proxy 等の未知エラーが秘匿されることを確認する。既存の acceptance、invalidation、continuation と transport の対象テストで、受理拒否、transaction rollback、pending 維持、ingress rejection と unavailable の区別を確認する。computeVerificationSnapshotContentDigest は直接公開され、normalize の外側 catch を通らないため、呼び出し契約を変更せず別途確認する。

## Follow-up

- 全 production consumer と公開 export の互換性を断定するには、現在の read scope 外の実際の import・呼び出し元を調査する許可が必要。特に content contract の直接 consumer と、エラーメッセージや code を観測する境界を確認する。
