# runner-binding-persistence-review-20261107 実行Summary

- Task: runner-binding-persistence-review-20261107
- Worker: slot-2
- Attempt: 5eeb7a39-7585-4b23-932a-86e63202e765
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-07T02:52:15.168Z

## 実行結果

保存された Binding だけから、未認可の Remote Cancel 効果や候補による回帰は立証されない。一方、Runner の Remote Cancel 処理には Session 照合後の非同期境界で現在性が変わり得る既存の競合があり、旧 Session で claim された処理がその後も外部操作へ進む可能性は否定できない。この競合が保存された Mapping によって実際に発生したという証拠はない。候補の受入判断は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 .runner-worktree-combined-review-20261107.patch: ddf95fb6225635f10c17d71260acc2033a472a2bce5fc31534090222ad11b9eb。指定された候補のハッシュと一致。
- 指定範囲のソース、パッチ、要件、Probe と証拠の静的確認: 読み取り専用で実施。アプリケーション、テスト、ネットワーク、Git 操作は実行していない。

## Findings

- 報告（未検証）: 確認事実: 候補パッチの .runner-worktree-combined-review-20261107.patch:11 は公開前に有効な Worktree と Task ID を検査し、同:258 は発行元 Lifecycle、Task、Project、Repository を照合する。runner/src/repository/task-worktree-lifecycle.ts:563 の Binding は Lifecycle の記録から Repository ID、Repository Runner Binding ID、ローカル Root、remote を導出する。候補は同:30 で公開後にも Session を確認するが、開始済みの公開は取り消さない。現行 runner/src/execution/runner-task-ingress.ts:670 にも公開前確認と非同期公開があるため、公開中に失効して保存が完了する順序は候補固有ではない。
- 報告（未検証）: 確認事実: runner/src/cancel/remote-cancel-repository-binding-state.ts:469 は全４項目の一致を要求し、同:510 は排他的作成と既存値照合により同一公開を冪等に扱い、異なる値への上書きを拒否する。同:540 の解決は Repository ID と Binding ID を照合するが、Session、Generation、Task は保存・照合しない。したがって Mapping は永続的なローカル解決情報であり、それ自体は Remote Cancel の認可証明ではない。
- 報告（未検証）: Probe と証拠の範囲: spec/.runner-binding-stale-store-review-20261107.ts:17 は通常、切断、再接続、Generation 変更を公開途中に注入し、同:65 で失効条件では Task 起動 Port が呼ばれず、同:68 で保存済み Mapping の解決、別 Repository の拒否、同一再保存、異なる Root の拒否を検査する。spec/.runner-binding-stale-store-evidence-20261107.md:3 は４条件の成功を報告する。HTTP と起動 Port は模擬され、結果は提供された報告であり本調査で再実行していない。この Probe は Remote Cancel の claim、Journal replay、外部操作、失効と操作の競合を検証しない。
- 報告（未検証）: Claim 経路: control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:496 は対象 Runner の保留・期限切れ handoff を選び、同:554 で現在の権限と handoff の根拠を検査してから claim を記録する。control-plane/src/control-server/persistence/remote-cancel-handoff-runtime.ts:209 は有効な Credential、Runner、接続中 Session、現在 Generation、Membership、許可された Project／Repository／Runner Binding、Task と Execution の整合を照合する。Result 受領時も repository.ts:623 で identity、claim 期限と現在権限を再検査する。現在の Session で正当に claim された Cancel が同じ Mapping を使うことだけでは、旧 Task Session の指示が認可されたことにはならない。
- 報告（未検証）: 既存の非同期競合: 本番接続は runner/src/runtime/remote-cancel-production-host.ts:1993 で Binding store と Task Session source を loop に渡す。runner/src/runtime/remote-cancel-loop.ts:183 は反復の先頭で Session を照合するが、pendingCommands、onSession、claim の await 後や send 内の finalizer 実行前には再照合しない。そのため claim が有効だった後、応答待ちや Binding 解決・Journal 処理中に Session が変わっても、runner/src/cancel/remote-cancel-finalizer.ts:523 から外部操作へ進む経路が静的に存在する。Result の Server 側拒否は、既に実行された外部操作を取り消さない。これはコード上の競合可能性であり、実際の stale Session 効果の発生は提示証拠から確定できず、候補パッチが新設したものでもない。
- 報告（未検証）: Pending 経路: runner/src/cancel/remote-cancel-finalizer.ts:567 は未通知の Journal intent を列挙し、loop.ts:190 は新規 claim より先に実行する。finalizer.ts:539 は Journal を照合し、同:552 は NEW の場合に限って close、branch delete、revert 作成を許可する。既存記録の再照合でも remote probe は実行され、統合済み revert の確認では同:426 の git fetch があり得る。Session の変更はこれらの await 中にも起き得るため、pending 経路を全面的に副作用なし、または常に現在 Session で検査済みとは言えない。
- 報告（未検証）: 要件との照合: spec/implementation-tasks/05-local-runner/tickets/AWOP-05-05-C0-transport-session.md:22、:28、:29、:63 は旧 Session の無効化、Command／Result の拒否、および認証・Generation 照合完了前の外部副作用禁止を定める。spec/requirements/05-local-runner.md:102 は Cancel 後のローカル整理を要求し、同:106 はその整理中の Worktree 自動削除や PR Close 等を禁止する。保存された Mapping は旧 Session の後続操作を単独で証明しないため、これらへの違反を Mapping の存在のみで認定できない。
- 報告（未検証）: 先行観察との関係: spec/implementation-tasks/summaries/2026-11/07/20261107T020729Z-runner-binding-prepublish-v5-review-20261107-slot-1-attempt-01.md は公開後に Mapping が残る既存競合と後続利用の未確認を指摘した。本調査は利用経路とその制約を特定したが、旧 Session の Remote Cancel 効果が実際に起きたことや、候補に起因する回帰は立証していない。

## Follow-up

- 実行権限のある担当者は、claim 応答待ち、pendingCommands 待ち、Binding 解決または Journal 待ちの各時点で Session／Generation を変更する制御可能な検証を行い、実際に起動した remote probe・fetch・変更操作と Result の受領可否を区別して確認する。
- 残存 Mapping が異なる正当な Session の認可済み handoff と組み合わされた場合、および権限失効後に pending Journal を処理する場合の期待動作を、対象 Remote Cancel 要件と照合する。
