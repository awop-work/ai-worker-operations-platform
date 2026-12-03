# review-request-plan-error-consumers-dec02 実行Summary

- Task: review-request-plan-error-consumers-dec02
- Worker: slot-2
- Attempt: 9f483c8d-540e-4764-8c59-79ea367ccd40
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:12:41.522Z

## 実行結果

旧26d9455と配布81a55d6の改訂経路では、整数値を表す小数・指数表記の扱いに差がある。10種類の旧内部コードとHTTP変換を確認したが、通常の計画作成・再承認を含む全製品経路の配布版との対応は確定できていない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両固定版のコミットを確認。既存資料と指定範囲のGit履歴を読み取り専用で調査した。実測やテスト環境操作は行っていない。

## Findings

- 報告（未検証）: 改訂APIのexpectedPlanVersionまたはbaseRevisionに、整数値を表す小数・指数表記を渡すと、旧版は200 SENTで命令を保存し、配布版は400 REQUEST_REQUEST_INVALIDで保存しない。既存比較資料 docs/migrations/rust/2026-11-30-parity/task-plan-revision.tsv のdecimal-version、exponent-version、decimal-revision、exponent-revisionで確定済み。旧26d9455の src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:64 はJSON解析後の数値をNumber.isSafeIntegerで判定し、配布81a55d6の crates/awop-control-plane/src/request_plan_revision.rs:24 はi32としてデシリアライズする。

## Follow-up

- 計画作成と再承認の各入口から配布版のDB mutationまでを追加で静的照合し、INPUT_INVALID、AUTHORIZATION_DENIED、PROJECT_SCOPE_VIOLATION、RUNNER_UNAVAILABLE、STALE、DUPLICATE、CONFLICT、UNAVAILABLEの各発生条件とHTTP結果を確定する。現時点で追加実測が必要なコードは特定できないため、未照合箇所の静的確認後に限定する。
- 旧版のCONFLICTについて、初期計画提案の同一ID・異なる内容または依存グラフの経路が通常のRunner結果受理から到達する条件と、配布版の対応を確認する。
