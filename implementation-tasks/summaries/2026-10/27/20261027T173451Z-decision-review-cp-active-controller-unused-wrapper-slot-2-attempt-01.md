# decision-review-cp-active-controller-unused-wrapper 実行Summary

- Task: decision-review-cp-active-controller-unused-wrapper
- Worker: slot-2
- Attempt: 5f342826-1c3d-408b-86ef-335da28e04cd
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T17:34:51.554Z

## 実行結果

作業ツリー上の対象ファイルと指定された旧ソースを比較した限り、削除は未使用の型・factory・aliasに限定され、ロック境界に変更はありません。指定された両コミットは現在のリポジトリで参照できず、コミット同士の比較は未確認です。対象変更の受入判定は行っていません。

## 変更Path

- なし

## 検証

- diff -u 指定旧ソース src/control-server/workflow/active-controller.ts: 旧ソースとの差分は ActiveController 型、createActiveController、runWithActiveController の削除のみ。残る実装は一致。
- 登録済み4リポジトリ、指定要件・Ticket、および package.json の静的検索: 現在の作業ツリーでは削除された3名称の利用箇所や公開契約は見つからなかった。外部の未登録利用者や指定コミット時点の全リポジトリは確認できていない。
- git cat-file -t 1b521ee5d328; git diff 52f9dfe16589 1b521ee5d328 -- src/control-server/workflow/active-controller.ts: 指定オブジェクトを参照できず失敗。現在の HEAD は指定 current と異なる。旧ソースについても指定されたファイルの内容のみを比較した。
- 対象 unit・DB integration test の静的確認: unit は不正なロック結果と競合時のエラーを確認する。DB integration は2クライアントの同時実行拒否を確認し、RUN_DATABASE_INTEGRATION と TEST_DATABASE_URL が必要。依頼に従いテスト・DBは実行していない。

## Findings

- 報告（未検証）: 確認した範囲で削除により影響を受ける呼び出し元はない。control-plane/package.json は private で、該当する exports、main、types の宣言はない。仕様上は requirements/10-deployment-and-quality.md:39 と AWOP-04-02-D0 Ticket が単一 Active Controller を要求するが、削除された名前を公開契約として指定していない。
- 報告（未検証）: 観察したファイル間では src/control-server/workflow/active-controller.ts:98 の withActiveController とエラー定義・入力検証は変更されていない。Serializable transaction 内で transaction-scoped advisory lock 40202 を取得し、失敗時のエラーと callback の実行順序も同一。
- 報告（未検証）: src/control-server/workflow/controller-restart-reconciliation.ts:513 は withActiveController を使用し、D0 の unit・integration test も同関数を直接使用する。静的比較は実際のDB競合、rollback後の解放、型検査の成功を証明しない。

## Follow-up

- 指定コミット 52f9dfe16589 と 1b521ee5d328 を参照できる対象スナップショットで比較を完了し、別途対象の受入と必須DB検証を行う。
