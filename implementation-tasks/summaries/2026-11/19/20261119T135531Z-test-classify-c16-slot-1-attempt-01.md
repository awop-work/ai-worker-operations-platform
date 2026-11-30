# test-classify-c16 実行Summary

- Task: test-classify-c16
- Worker: slot-1
- Attempt: e739a20d-fb36-4543-a652-e50048d9fefd
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T13:55:31.149Z

## 実行結果

読み取り専用の予備調査のみ実施。107件の分類表と分類別集計は未作成で、受入条件は満たしていない。現在の作業ツリーを静的検索したところ、対象14ファイルには指定された宣言パターンが108行あり、依頼記載の107件と食い違った。固定コミットとの一致は未確認のため、差異の原因は断定できない。

## 変更Path

- なし

## 検証

- 対象14ファイルの test(・it(・t.test( の宣言パターンを静的検索: 14ファイルで108件の一致。宣言の個別分類、固定コミット照合、要件・代替テストとの照合は未実施。
- テスト実行: 未実施。

## Findings

- 報告（未検証）: 対象14ファイルでの宣言パターン検索件数は、role-permission-mutation 13、run-compiled-tests 9、runner-availability-module-boundary 7、runner-availability 11、runner-registration-removal 8、runner-repository-setup 9、runner-self-revocation 10、runner-task-read-context-conflict 7、runtime-configuration 5、structured-logging 6、task-contract-repository-boundaries 3、task-contract-schema 7、version-guard 7、web-self-task-receipt 6、合計108。これは検索一致数であり、固定コミット上の宣言数としては未検証。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:23 は3種類の status を反復するが、契約上は宣言行1件として数える。
- 報告（未検証）: 通常PRのCIは .github/workflows/ci.yml:39 から npm run check を呼び、package.json:52 は test:run:regular を呼ぶ。scripts/quality/run-compiled-tests.ts:44 はコンパイル済みテストを探索し、同:98 はDB Gateの除外を処理する。各対象テストが実際にこの入口に含まれるかは未照合。

## Follow-up

- 固定コミット 926772ffe2e8b13644de942190671860012db6c7 上の宣言数を確認し、108件との差異を特定した上で、全宣言の分類・根拠・実行入口・集計を完成させる必要がある。
