# parity-intake-command-session-kinds 実行Summary

- Task: parity-intake-command-session-kinds
- Worker: slot-1
- Attempt: 480a4572-9d0c-4eb5-879b-7cf071b00390
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:55:34.376Z

## 実行結果

通常の /api/runner/v1/commands/claim では、セッション更新前の runner_session_id を持つ旧命令は、指定された新旧両版とも新セッションへそのまま配送されない。判定は旧命令のセッション ID が更新されていない場合に限る。再接続後のこの endpoint に関して、旧版では配送され新版では消えた CommandKind は確認できない。

## 変更Path

- なし

## 検証

- git show 26d9455 の指定範囲、および git show 81a55d6 の指定 Rust ファイルを読み取り: 両コミットの現物を確認。製品・試験ファイルの変更やテスト実行は行っていない。

## Findings

- 報告（未検証）: 【旧 CommandKind】26d9455 の src/control-server/persistence/command-outbox/command-outbox-contract.ts:31-39 は START、STOP、CHECKPOINT、VALIDATE、FINALIZE、RECONCILE、OTHER の7種。RETRY はこの列挙の種別ではない。SENT 行の再配送待機は既定30秒の claim retry であり、CommandKind の RETRY とは区別する必要がある。
- 報告（未検証）: 【共通条件】旧 src/control-server/persistence/command-outbox/command-outbox-delivery.ts:206-228 は、outbox と execution の両 runner_session_id が要求セッションに一致し、両 restore_generation と execution.runner_id が要求に一致することを要求する。PENDING または再試行時刻に達した SENT が候補で、認可後に SENT に更新する。同 task-transport.ts:1112-1137 は認証 principal の sessionId を claimNext に渡す。旧 session に紐づく行は新 session の候補にならない。
- 報告（未検証）: 【新版の共通条件】81a55d6 の crates/awop-control-plane/src/runner_task_command_claim.rs:89-114 も execution と outbox の両 session ID、runner ID、両 generation を要求値に一致させ、PENDING または30秒経過した SENT を選ぶ。runner_session.rs:274-286、store_connection は現在の接続セッションを検証し、接続時に旧 CONNECTED session を閉じ新 session を作成する。対象 claim の候補選択は旧行を新 session に付け替えない。
- 報告（未検証）: 【例外レーン】旧 SQL は __awop_queue.lane が SAFETY の行を通常候補から除外する。新版は __awop_queue キーが存在する行を全て除外し、STOP かつ action または operation の一方だけが CANCEL/cancel の場合を専用 cancel レーンとして通常レーンより先に処理する。どちらの新版レーンにも同じ session 一致条件が適用されるため、cancel STOP も旧 session のままでは配送されない。新版のキー全体の除外は旧版の SAFETY 値だけの除外より広いが、その差から再接続時に失われた特定の実在種別を断定する根拠は指定範囲にない。
- 報告（未検証）: 【種別ごとの新旧結果】START、STOP、CHECKPOINT、VALIDATE、FINALIZE、RECONCILE、OTHER はいずれも、旧 session に紐づく outbox 行について旧版＝候補外、新版＝候補外。STOP の CANCEL 専用レーンも同じ。SENT の再配送も時間経過だけでは session 条件を回避できない。両版とも候補に入ること自体は配送を保証せず、後続の認可などが必要。
- 報告（未検証）: 【未解決事項】別経路による execution・outbox・lease の再束縛や新命令の生成、その結果の配送は依頼対象外であり判定していない。

## Follow-up

- なし
