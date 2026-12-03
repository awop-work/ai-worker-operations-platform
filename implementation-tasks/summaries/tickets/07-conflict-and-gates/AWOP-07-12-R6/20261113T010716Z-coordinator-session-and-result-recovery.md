# Remote Cancel の Session 切り替えと結果再送

- Task: AWOP-07-12-R6
- Worker: coordinator
- Outcome: 修正・局所検証済み。タスク全体の受入は未完了。
- Execution Repository: runner

## 変更

共有 Session の切り替え、Runner・Generation の変更、停止を、取得・Journal・外部処理・送信の境界で再確認する。開始済みの処理は停止したとみなさず、その完了後に新たな操作や送信を開始しない。送信済みの要求に対する確定応答は記録する。

中断後の新しい Claim で保存した Result は、元の指示との識別情報を検証してから保存済みの試行番号で再送する。保存済み Result と異なる観測を送信済みとして扱わない。期限切れ応答は応答本文の正確なコードで識別し、他の競合、認証失敗、タイムアウト、サービス障害と区別する。

## 検証

- Runner 本体とテストの TypeScript 型検査、関連する HTTP・Finalizer・Loop・Production Host の125件、`git diff --check` が成功した。
- テストでは模擬 HTTP・外部処理と一時 Journal を使用し、再接続、停止、送信中、異なる試行、保存済み UNKNOWN と後続の MERGED 観測を確認した。
- 検証した本体ファイルの SHA-256: `remote-cancel-finalizer.ts` は `47352d9da6c36458c6e1b0ada382c1c8706f5879c64ea9601fc6770bed61be31`、`remote-cancel-http.ts` は `0c25e018e350eabcab864a1ec59e66489b09e9ff925cb67c37c4d5b5dd5323d5`、`remote-cancel-loop.ts` は `b76e7541f31859522863342cbae87f8fdb46e464d0c17eab6f40e707d4637a11`。

## 未完了

送信応答が失われた後に Claim が期限切れになった場合、現行の応答だけでは Control Plane への受理済みと未受理を区別できない。結果を保持したままにしており、自動復旧は未検証。Control Plane 実 DB との結合検証、および最後にまとめるブラウザ・Native・実 Git の検証は未実施。
