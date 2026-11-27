# rust-r4-installed-maintenance-review 実行Summary

- Task: rust-r4-installed-maintenance-review
- Worker: slot-1
- Attempt: 772f175a-68cd-454b-9565-7504f7783470
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T05:08:41.436Z

## 実行結果

TypeScript の保守ループと Rust の既存ポートを照合した。Rust のインストール済みランタイムには通常 Task の Session lane がある一方、確認した範囲では remote cancel、Finalizer 通知、再接続照合を起動する配線を確認できなかった。各分岐の権限確認と実行経路を完全には追跡できていないため、レビューは部分完了とする。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 84ab9b88b281af2aac237c1239f0b1e0951f273a

## Findings

- 報告（未検証）: 観測: TypeScript は接続後に再接続照合が IDLE または RESUMED であることを確認し、保留中の Finalizer 結果を再送してから保守ループを開始する。再接続時にも照合と再送を行い、終了時は AbortController で停止して各処理を待つ（src/runtime/main.ts:719、src/runtime/main.ts:747、src/runtime/main.ts:759、src/runtime/main.ts:775）。
- 報告（未検証）: 観測: TypeScript の remote cancel は現在の Session と restore generation を確認し、未通知 Journal を先に処理し、結果送信済みの Revert 確認を送ってから新規 claim する。結果送信後に通知済みを記録し、失敗時は待機して再試行する（src/runtime/remote-cancel-loop.ts:115、src/runtime/remote-cancel-loop.ts:144、src/runtime/remote-cancel-loop.ts:192）。
- 報告（未検証）: 観測: TypeScript の remote cancel は操作意図を Journal に記録してから処理する。Close は PR の head、base、OID と状態、Delete は branch の期待 OID を確認し、実行後も再観測する。Revert は統合元と既存 Revert を確認し、open の間は結果確定を待つ。リプレイ時は変更を許さず観測結果と保存結果を照合する（src/cancel/remote-cancel-finalizer.ts:460、src/cancel/remote-cancel-finalizer.ts:493、src/cancel/remote-cancel-finalizer.ts:533）。
- 報告（未検証）: 観測: TypeScript の Finalizer polling は未通知 command を先に配送し、その後 claim する。ACCEPTED または DUPLICATE 以外では通知済みにせず再試行する（src/runtime/finalizer-production-loop.ts:87、src/runtime/finalizer-production-loop.ts:137）。インストール済み host は Finalizer、Journal adapter、配送と両保守ループを組み立てる（src/runtime/remote-cancel-production-host.ts:1559、src/runtime/remote-cancel-production-host.ts:1594、src/runtime/remote-cancel-production-host.ts:1617）。
- 報告（未検証）: 観測: Rust は Session 接続後に TaskClaim、ResultSender、SessionLane を作るが、確認した接続経路には保守 lane または再接続 reconciler の起動がない。停止時には Session を切断し lane を drain する（crates/awop-runner/src/runtime.rs:1048、crates/awop-runner/src/runtime.rs:1084、crates/awop-runner/src/runtime.rs:1146）。
- 報告（未検証）: 観測: Rust の remote cancel HTTP claim・result・confirmation は production transport に既存だが、インストール済みループへの接続を確認できなかった（crates/awop-runner/src/transport/production.rs:511）。Journal adapter と Close／Delete の判断ロジックも存在するが、後者は注入された authority、receipt、観測、変更に依存し、CREATE_REVERT_REQUEST を受け付けない（crates/awop-runner/src/cancel/remote_journal.rs:16、crates/awop-runner/src/cancel/remote_finalizer.rs:66、crates/awop-runner/src/cancel/remote_finalizer.rs:133）。従って既存 transport と Journal の未接続、および本番 effect／Revert 実装の不足は別の課題である。
- 報告（未検証）: 観測: Rust の Finalizer は durable Journal adapter と execute／deliver の orchestration が存在するが、本番の Effects と Delivery、および claim polling への接続を確認できなかった（crates/awop-runner/src/transport/finalizer.rs:36、crates/awop-runner/src/runtime/operations.rs:14、crates/awop-runner/src/finalizer/ports.rs:103）。
- 報告（未検証）: 観測: Rust の reconnect は旧 identity、checkpoint、binding、旧 process の停止、Git、Journal、外部操作の確認を検証する純粋な判断境界として存在する。Cancel cleanup も PAUSED、最大4回、5秒間隔、手動再試行、確認後の AVAILABLE を表現するが、インストール済み runtime の呼び出しと本番観測ポートを確認できなかった（crates/awop-runner/src/recovery/reconnect.rs:42、crates/awop-runner/src/recovery/reconnect.rs:73、crates/awop-runner/src/recovery/cancel_cleanup.rs:41、crates/awop-runner/src/recovery/cancel_cleanup.rs:93）。要件は Cancel 済み Task の整理完了まで新規受領と AVAILABLE を拒否する（requirements/07-conflict-and-gates.md、12.5）。
- 報告（未検証）: 提案: まず Session の失効・停止に連動する保守 lane と、再接続照合完了前の受領／availability gate を設ける。次に共有 durable Journal と現 Session の identity を通して未通知配送を claim より先に行う。これは fake transport と fake effects を使ってローカル検証できる。実際の remote effect は独立した authority、binding、直前の再確認、結果照合、および Revert の実装が整うまで接続しない。
- 報告（未検証）: 提案: 最小検証は fake clock・transport・effects で、保存済み結果の再送と ACCEPTED／DUPLICATE 後の通知記録、送信失敗・Session 変更・停止時の中断、既存 receipt の再実行禁止、Cancel cleanup の4回上限と手動再試行、照合失敗時の受領拒否を確認する。実 Git 操作や live Runner は不要。

## Follow-up

- 未解決: TypeScript の各 remote action における Control Plane authority の実際の検証箇所、Finalizer の各 effect 分岐、および Rust の対応する本番 HTTP・reconnect 呼び出しをさらに追跡し、欠落と未接続を確定する必要がある。
