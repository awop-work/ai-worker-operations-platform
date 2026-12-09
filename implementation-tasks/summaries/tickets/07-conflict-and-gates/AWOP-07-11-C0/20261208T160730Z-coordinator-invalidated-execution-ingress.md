# 取消し後に旧Executionから届く操作を拒否

- Task: AWOP-07-11-C0
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v26`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T16:07:30Z

## 実行結果

既存の取消し試験に、Claim済みの担当者の所属失効、取消し後に同じ最新版を指定した再取消し、旧Executionからの認証付き操作の拒否を追加した。

## 変更Path

- `crates/awop-control-plane/src/cancel_repository_test.rs`

## 検証

- `cancellation_admission_is_atomic_and_preserves_pending_safety` を専用PostgreSQLで実行した。取消し前は進捗通知とLease照合に成功し、取消し後は同じExecutionで状態通知、通常Result、Git報告、Artifact、再開を拒否した。新しいEvent、Result、Artifact、監査は生じず、旧Executionの工程を消去し、Claim・Leaseの解放時刻を記録した。最終実行は1件成功、失敗・スキップ0件。
- 初回の追加試験は再取消しの理由コードを固定した箇所で失敗した。旧版との差が状態変化の有無にあるかを確認できるよう、拒否と状態不変を検証し、取消し試験1件だけを再実行した。

## Findings

- 固定した旧版の `evaluateTaskCancelExecutionAccess` はUnit試験とDB試験から呼ばれていた。本番経路では各処理の認可が別に存在する。Rustの新規Finalizer開始と復旧候補のSQLはREVIEWまたはWAITINGに限定し、CANCELINGを対象から外す。今回の専用DB試験は新規のFinalizer命令を発行していない。

## Follow-up

- C0の旧DB試験は条件付き撤去候補。G1受入と統合版の必須Rust DB CI成功後に撤去する。
