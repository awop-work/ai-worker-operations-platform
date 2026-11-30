# control-recovery-decision-inventory-20261116 実行Summary

- Task: control-recovery-decision-inventory-20261116
- Worker: slot-1
- Attempt: cca183e8-16d9-4728-910f-63052c90d513
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T13:24:54.318Z

## 実行結果

5ファイルの条件を調査し、状態・復旧・識別・バージョンが交差する候補を確認した。ただし出力の切り詰めにより4ファイルを全行確認できておらず、完全な棚卸しではない。変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 未実行（検証結果の報告なし）

## Findings

- 報告（未検証）: 観察: src/control-server/workflow/finalizer/remote-cancel-close-delete-state.ts:381 の recordResultInternal は、既存Resultとの一致を確認した後、通知障害を優先し、その次に復旧待ちと成功状態の両方を確認して retryBlockedBy を解除する。stateWithPatch は新しい状態の version を増やす。分離する場合も通知障害の優先順位、重複時の判定、および解除時だけの状態更新を維持する必要がある。
- 報告（未検証）: 観察: src/control-server/workflow/finalizer/remote-cancel-close-delete-state.ts:451 の recordObservationInternal は、重複Observationについて復旧待ち、成功Result、期待するremote状態、evidenceの存在を順に満たした場合だけ復旧ブロックを解除する。同じ条件は新規Observationの処理にも現れ、後者は条件が不成立でもObservationを記録してversionを進める。条件の命名や共通化は候補だが、この副作用の差を保つ必要がある。
- 報告（未検証）: 観察: src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:412 の commandValue は、remote referenceのrepository識別と、operationに対応するreference種別を同じ条件で拒否する。いずれも同じ入力エラーであり、remoteRefの解析後、凍結されたcommandの生成前に評価される。識別とoperation種別を別の判定として読めるようにする候補だが、既存のエラーと評価順序を変える根拠はない。
- 報告（未検証）: 観察: src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:785 の reconcileRemoteCancelResult は、DELETE操作、完了操作リストの存在、先行操作の完了をまとめて判定する。Resultの識別、重複、sequence判定の後、通知喪失・認証失効・失敗・remote状態の判定より前に OUT_OF_ORDER を返す。純粋な分類処理であり、順序を変えると複数条件が重なる入力の分類が変わり得る。
- 報告（未検証）: 観察: src/control-server/persistence/cancel-revert-binding-repository.ts:818 の revalidateSourceRecord は、executionの失効状態とtask表示状態を組み合わせてsourceのstale判定を行う。snapshotとrepositoryの状態確認後、identity照合や保存済みevidenceの再検証前に判定する。先行するDB読取以外にこの条件自体のmutationはない。状態ごとの意味を明示する候補だが、CANCELING/CANCELEDの例外や失敗順序を変えてはならない。
- 報告（未検証）: 観察: src/control-server/persistence/cancel-revert-binding-repository.ts:1221 の recordPostRevertEvidence は、ロック下のsource再検証とidentity照合に続き、期待versionの照合、その後に既存evidenceの重複判定を行う。新規記録時はversionを条件にUPDATEし、versionを増加させる。versionと冪等性は独立した判断として読めるが、現在は古い期待versionが重複判定より先に失敗する。インメモリ実装も同じ順序を持つ（同ファイル:1360）。
- 報告（未検証）: 観察: src/control-server/task-assignment/cancel-offline-race-recovery.ts:727 の recoveryForCleanup は、アクセス拒否、task状態、cancel判定、既適用状態を組み合わせ、stale Result拒否、Claim/Lease解放、旧プロセス停止要求を計算する。アクセス拒否をcancel拒否より先に返し、前者では解放と停止要求を明示的に無効化する。この関数は決定値を返し、実際のQueue・Runner・DB操作は行わない。各判断の命名は候補だが、返却フラグと優先順位の維持が必要。
- 報告（未検証）: 観察: src/control-server/task-assignment/cancel-offline-race-recovery.ts:908 の recoveryForCleanup は、手動retry操作、cleanup失敗、attemptの存在を組み合わせる。cleanup完了時の分岐より後、試行上限による分岐より前に評価され、受理時は次の試行を1、遅延を0として返す。分離する場合も上限到達時を含む既存の優先順位と返却値を維持する必要がある。
- 報告（未検証）: 観察: src/control-server/backup/backup-restore.ts:467 の cloneAndValidatePayload は、取得済みsnapshotの存在と整合性を短絡評価する。後者はchecksum、サイズ、snapshot識別、version、consistency pointを検証する。これは復旧対象payloadの一まとまりの入力整合性検証であり、単に複数条件があること自体は分離の理由にならない。検証は安全マーカー作成やDB復元より前に行われる。
- 報告（未検証）: 観察: src/control-server/backup/backup-restore.ts:580 の restoreBackupGenerationManually は、安全contextの取得済み状態と完了状態を組み合わせ、失敗時の markRestoreUnsafe 呼出しを決める。DB復元、artifact処理、generation更新、完了処理のいずれかで失敗した後の分岐であり、呼出し自体が外部ポートへの副作用を持つ。contextの有無と完了状態は区別できるが、fail-closedの挙動やエラー処理を変える提案ではない。

## Follow-up

- 出力が切り詰められたため、remote-cancel-result-reconcile.ts、cancel-revert-binding-repository.ts、cancel-offline-race-recovery.ts、backup-restore.ts は全行を確認できていない。完全な棚卸しには、これらを範囲ごとに再読する必要がある。
- 要件・ADR・正式Ticketの該当箇所は契約内で特定されておらず、確認していない。候補は現行コードの振る舞いに基づく保守性上の観察であり、仕様違反の指摘ではない。
