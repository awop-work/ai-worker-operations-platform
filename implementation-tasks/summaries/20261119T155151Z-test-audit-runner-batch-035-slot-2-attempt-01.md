# test-audit-runner-batch-035 実行Summary

- Task: test-audit-runner-batch-035
- Worker: slot-2
- Attempt: 15ec7607-6982-408e-a7d3-1dc0714335ff
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:51:51.718Z

## 実行結果

読み取り専用の独立監査。対象には静的な test 呼び出し21箇所、実行時には親を含む31件、リーフ30件が登録される。一次分類は実行時 A=31、B=C=D=E=F=U=0。これは個々の保護対象を根拠とした暫定評価であり、リポジトリ全体の代替テストの不存在を証明するものではない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連テスト・要件: 完了。テスト実行なし。CI実行の実績および全代替テストの網羅的不存在は未検証。

## Findings

- 報告（未検証）: 実行条件: package.json:15,21-22 と tsconfig.test.json:4-8 により対象はコンパイルされ unit glob に入る。.github/workflows/ci.yml:17-18,72-76 は macOS ARM64 で unit を実行する。前段成功などが前提であり、実際のCI成功や実行履歴は未確認。D と価値分類は重なり得るが、条件未成立または無効な assertion の証拠は発見していない。
- 報告（未検証）: 基準: .git/refs/heads/main は指定された ceec19caf5a86c11c8bd5c9709473338aa5586ae と一致。作業ツリーの差分はツール制限により別途検証していない。要件根拠: requirements/05-local-runner.md:102,119,125,155 は stale・再接続・安全な再開・Worktree 分離を要求する。以下のパスはすべて runner 内。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:103 A — Worktree callback / untrusted shape 分類。1ケース内で stale、偽造例外、別Task、getter throw、空shapeを検査し、2時点の失効、credential環境、依存例外、実際に発行した boundary の finalizer 失効まで検証。秘密や偽造内容を返さず起動を拒否する。これらは独立登録ではない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:262 A — provider decision と snapshot の identity 一致。projectId、runnerOwnerUserId、providerId、adapterId、accountId の5フィールドをそれぞれ改変して DENIED、policyVersionKey 不整合も拒否し、正常値は許可。ループは同一テスト内。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:293 A — provider prestart の DENIED、別account、余分な秘密フィールドと不正snapshotを固定エラーに正規化し、正常decisionを許可。ループは同一ケース。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:314 A — AI実行時の不一致 provider decision が authorization-denied に正規化され、process未起動・active空・秘密非露出となる。gate呼び出し数だけではなく公開結果と起動防止を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:367 A — OS boundary の startup/result channels と timeout の完全性・上限を確認。正常ケースに加え11個の不正パラメータを同一テスト内で拒否。部分的な readTaskResult 単独拒否は tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:128-150 にもあるが、残る組合せ・上限までは代替しない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:406 A — ENFORCED 宣言だけで OS-owned start がない capability を拒否。containment の fail-closed 契約。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:424 A — containment 未提供の AI task が開始前に disabled となり、active空、command/pathと引数の秘密が結果に出ない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:460 A — path型 taskId を含む不正入力の結果が taskId/path を返さない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:480 A — Task 入力から Owner environment・egress policy を注入する試みを拒否し、resolver も呼ばない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:587 A — 認証済みと扱う transport stub から composed ingress を経て安全な disabled result と active空を返す。実認証の試験ではない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:656 A — generated 'different task': 別Task capability の binding publication を拒否し、正しい capability は公開。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:656 A — generated 'different worktree': 同じ識別子でも別発行 Worktree を拒否し、正しい capability は公開。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:656 A — generated 'different project': project 不一致の publication を拒否し、正しい request は公開。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:656 A — generated 'different repository': repository 不一致の publication を拒否し、正しい request は公開。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:700 A — generated 'different task': ingress が別Task Worktree を拒否し publication/start なし、FAILED journal と再送時の非再実行を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:700 A — generated 'forged': コピー偽造 Worktree について同じ拒否、FAILED journal、再送安全性を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:700 A — generated 'stale': cancel 済み Worktree について同じ拒否、FAILED journal、再送安全性を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:749 A — generated 'none': publication 中に session/generation 変化がなければ start まで到達する陽性対照。テスト名とは異なり start=1 を確認し、start stub は例外を投げる。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:749 A — generated 'session': publication 中の session 変更で stale 例外、未起動、UNKNOWN journal と復元後 replay の非再実行を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:749 A — generated 'generation': publication 中の restore generation 変更で不一致例外、未起動、UNKNOWN journal と replay の非再実行を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:816 A — resolver より前に STARTED intent が永続化され、disabled の terminal FAILED と通知状態・result が保存される。write回数だけに依存しない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:855 A — generated 'session': resolution 中の session 変更が UNKNOWN を記録し binding せず、session 復元後も resolver を再実行しない。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:855 A — generated 'generation': resolution 中の generation 変更について同様に拒否、UNKNOWN、非再実行を確認。publication 中の変更とは異なる競合時点。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:897 A — producer の偽装 stale 例外を信頼済み transport rejection と誤分類せず、process-start-rejected と UNKNOWN を返す。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:919 A — effect 未実行の journal stub が偽の classified rejection を返しても信頼せず、process-start-rejected とする。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:936 A — intent の最初の永続化失敗時、resolver 未実行・journal unavailable・recordなし。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:963 A — terminal result の2回目の書き込み失敗を成功とせず、既存 STARTED と result未保存を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:993 A — 親テスト。ローカル Git clone/worktree と実 child process を含む3つの stop シナリオをホストし、after で child と process group の終了を確認。parent 自体も node:test 登録件数に含める。実際の OS 仮想化境界ではなく start/stop/result は fixture。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:1034 A — subtest 'cleanup': result観測後 cleanup stop、最初の stop の共有、child終了、guest completion と result読取を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:1034 A — subtest 'lease': lease loss が最初の stop として INTERRUPTED/37ms を保持し、後続 cancel と共有、child終了を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-boundary-composition.test.ts:1034 A — subtest 'cancel': cancel が最初の stop として CANCELED を保持し、後続 lease loss と共有、child終了を確認。
- 報告（未検証）: 動的登録パラメータ: :655 [different task, different worktree, different project, different repository]; :699 [different task, forged, stale]; :748 [none, session, generation]; :854 [session, generation]; :1033 [cleanup, lease, cancel]。:139、:154、:279、:302、:397 は assertion 内の反復であって追加登録ではない。
- 報告（未検証）: A は保護すべき重要な契約・認可・回復・整合性を示す一次判定であり、数件の内部呼出数や順序 assertion が含まれることを否定しない。B/E を選ぶには同じ入力境界・観測結果・故障を検出する具体的代替が必要で、上記の部分一致だけでは不足。実 child/Git の重複削減も実境界保証の代替を確認できず E としない。

## Follow-up

- なし
