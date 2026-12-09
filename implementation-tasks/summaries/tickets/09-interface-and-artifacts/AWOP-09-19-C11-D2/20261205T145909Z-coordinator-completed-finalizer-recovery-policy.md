# AWOP-09-19-C11-D2 切断前に完了したFinalizer操作の扱い

- Worker: Coordinator
- Attempt: 再開時に完了した操作を繰り返さない条件の確認
- Outcome: partial
- Execution Repository: spec、runner、control-plane
- Updated At: 2026-12-05T14:59:09Z

## 実行結果

利用者は、切断しても完了を確認できた操作は繰り返さない方針を示した。手動Finalizerの要件も、再開時にRunner、Worktree、検証Snapshot、Remoteを照合して未完了の最初の段階から進めると定めている。切断前のExecutionによる状態更新やGit報告を拒否するAC-08も適用する。

## 変更Path

- 製品コードと公開契約の変更なし。

## 検証

- `requirements/04-workflow.md@291ed0e1:176–192` と `requirements/12-acceptance-scenarios.md@5cc2046c:85–97` を照合した。
- Runnerの `finalizer.rs@7d3e0b9f:132–167` は同じ認可済み命令を再受領したとき、確定済み結果を返すか、Gitに書き込まずに状態を照合する。通常のFinalizer取得は `runtime/installed_finalizer.rs@dd308607:303–341` で復旧待ち中に停止する。Control Planeの `runner_finalizer_queue.rs@1b68eac3:395–435` は現Sessionと旧割当のSessionが違う場合、通常の結果報告を拒否する。

## Findings

- 結果が失われたPushは、例えば同一Repositoryの対象refが命令のコミットと一致する場合に完了として扱える。対象不一致や確認不能の場合は保留する。結果の記録には再開前に現Sessionを旧操作の対象と結び付ける認可が要る。[再開前の照合記録](20261205T144855Z-coordinator-pre-resume-finalizer-recovery.md)

## Follow-up

- 再開前に完了を確認できた操作だけを旧操作と結び付ける。確認できない操作は保留し、未確認のために過去のGit書き込みを反復しない。受入では、対象の照合、旧Executionの拒否、結果報告の再送、Git書き込みが増えないことを確認する。
