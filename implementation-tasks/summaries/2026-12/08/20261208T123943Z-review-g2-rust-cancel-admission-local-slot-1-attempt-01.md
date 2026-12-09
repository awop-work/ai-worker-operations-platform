# review-g2-rust-cancel-admission-local 実行Summary

- Task: review-g2-rust-cancel-admission-local
- Worker: slot-1
- Attempt: 8e9525ae-b041-403e-aeea-91249b222e59
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:39:43.364Z

## 実行結果

Rust の Cancel admission にはトランザクション内の実装と専用 DB テストが存在する。実際の Safety consumer に届く条件付き経路は確認できた一方、Production からの呼び出しと、Safety marker を作れない実行中 Task の停止にギャップがある。指定 source は Git checkout ではなく、33ffa83c との同一性は確認できなかった。

## 変更Path

- なし

## 検証

- git show --stat --oneline 33ffa83c（指定 source 内）: 失敗。指定 source は Git repository ではなく、commit との同一性を確認できなかった。提供された patch と source を静的に確認した。
- git show 26d9455:src/control-server/task-assignment/cancel-state-machine.ts: 旧 Cancel admission の対象コードを確認した。
- 静的レビュー: Rust admission、専用テスト、Safety consumer、要件 12.5 を確認した。契約に従いテストや DB は実行していない。

## Findings

- 報告（未検証）: [P1] 実行中でも Safety marker を作れず Cancel を確定できる — [local path omitted] Execution に repositoryId を持つ PENDING、SENT、ACKNOWLEDGED の非 Safety command がなければ、command は None となり、Execution の無効化と Claim・Lease の解放は commit されるが Cancel marker は作成されない。接続中 Runner への STOP を生成する consumer は marker を入力とするため、この経路では強制停止が依頼されない。要件 12.5 は接続中 Runner の旧 process の強制終了を要求する。旧 TS にも同様の seed 条件があるため、新規回帰ではなく残存する契約ギャップである。最小修正は、信頼できる Execution・Repository・Session の結び付きを使って必要な marker を必ず作るか、結び付きを確定できない場合に acceptance をロールバックすること。
- 報告（未検証）: [P1] Admission が実際の呼び出し経路に接続されていない — [local path omitted] Rust source 内で cancel_task の呼び出しは専用テストだけで、lib.rs の公開も関数を実行する接続ではない。したがってこの patch 単体では認証済み利用者の Cancel を永続化できない。最小修正は認証済み actor と project scope を解決する既存入口から呼び出し、拒否と競合を適切に返すこと。入口の移植が別工程なら、統合前の未完了事項として扱う。
- 報告（未検証）: 確認できた事実: cancel_repository.rs:137 は ACTIVE かつ未退出の membership を共有ロックし、Claim 前は Requester または Project Admin、Claim 後は Assignee または Project Admin を認可する。Task 行ロックと version 比較があり、専用テストは stale version、同時 READY Cancel、Audit 挿入失敗時の DB 状態のロールバックを検証する。
- 報告（未検証）: 確認できた事実: cancel_repository_test.rs:152 は生成 marker を実際の cancel_safety_outbox::run に渡し、STOP が保存されることを確認する。ただしテストが確認するのは STOP outbox の生成までであり、Runner への配送や process の消滅ではない。
- 報告（未検証）: 未直接検証: Project Admin の許可、退出・失効 membership と Cancel の競合、offline 時の marker 保持と再接続、対象 command がない実行中 Task、古い Result・Artifact・Finalizer の各実 consumer による拒否。提供されたテスト成功結果は依頼文の報告として扱い、このレビューでは再実行していない。

## Follow-up

- 33ffa83c と提供 patch／source の一致を、Git metadata を持つ checkout または検証済み差分で確認する。
- Production 入口からの Cancel と、marker が存在しない経路、offline・再接続、失効・競合、stale Result の実 consumer を専用 DB で検証する。
