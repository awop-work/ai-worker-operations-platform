# runner-worktree-validation-gap-review-20261106 実行Summary

- Task: runner-worktree-validation-gap-review-20261106
- Worker: slot-1
- Attempt: e65edf6c-5f40-4561-a780-630eaac32580
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-06T14:50:14.842Z

## 実行結果

既存コードと指定テストを読み取り専用で照合した。動作変更を伴う実装上の欠陥は確立していないが、計画の選択範囲には binding と Git 副作用後の失敗を直接確認する証拠が不足する。提示された revision 8 の説明には、選択された実 Git の3ケース名と除外されたケース名がないため、選択内容の完全な評価はできない。

## 変更Path

- なし

## 検証

- 静的調査: 指定された src、tests、package.json、Runner 要件、choose-effective-tests を参照: 実施。テスト、型検査、Git 操作、外部接続は実行していない。テストの存在とアサーションは確認したが、現 snapshot での成功は未確認。

## Findings

- 報告（未検証）: 観測: src/repository/task-worktree-lifecycle-support.ts:66-71,111-128,259-262 に outcome を tagged TaskWorktreeLifecycleError へ変換する relay が残る。src/repository/task-worktree-lifecycle.ts:130-166 の boundary assertion と path resolution、および同:617 の設定検証がこれを使う。同:635-657 の repository binding source も検証失敗を throw する。prepare、get、getExecutionBoundary、complete、cancel 自体は outcome を返す。予期しない例外を outcome と同じものに扱う変更は、tests/unit/task-worktree-prepare-outcomes.test.ts の「prepare returns input failures before calling Git and preserves unknown exceptions」で保護される現動作と異なる。
- 報告（未検証）: 観測: workflow host は src/runtime/task-workflow-host.ts:267,302-318,325-343 で capability と各 channel path を反復検証する。src/execution/runner-task-ingress.ts:735-752 は dispatch 前後の current session と Worktree を検証し、src/execution/task-execution-gate-preparation.ts:215-225 は明示的な Worktree 失敗を worktree-boundary-unavailable、予期しない throw を process-isolation-unavailable に分ける。tests/unit/awop-05-08-runner-boundary-composition.test.ts:103 の「classifies Worktree callback failures separately from untrusted shape throws」は stale、偽装 throw、入力 getter の throw を区別し、開始されないことと秘密らしい文字列が結果へ出ないことを確認する。この分類を保つことは新機能ではなく、今回の挙動維持に必要。
- 報告（未検証）: 観測: path と capability は tests/unit/task-worktree-input-outcomes.test.ts:10 の「lifecycle input outcomes retain validation order and path safety」が相対・NUL・symlink 等と入力順序を、同:53 の「worktree root rejects a .git ancestor and allows missing entries」が Git 祖先を検証する。tests/unit/awop-05-08-process-isolation.test.ts:175 の「worktree validation rejects forged capabilities, traversal, symlinks and changed identity」は traversal、symlink、偽 capability を拒否し、偽 callback が実行されず cancel 後は terminal になることを確認する。tests/unit/task-worktree-prepare-outcomes.test.ts:186 の「only the lifecycle can register an execution boundary」も同じ偽装を確認するため、同じ検査の追加は重複する。
- 報告（未検証）: 観測: tests/unit/task-worktree-prepare-outcomes.test.ts:68,76,97,105,205 の各ケースは、branch 競合で add しないこと、消えた既発行 Worktree を再作成しないこと、add 前の root 置換で停止すること、成功を返した add の直後の root 移動で record を発行しないこと、準備後の Worktree 置換で capability を発行しないことを確認する。未検証の具体例: add が実際に副作用を起こした後に失敗 outcome または throw を返した場合の prepare と再試行。src/repository/task-worktree-lifecycle.ts:425-449 は add 失敗を直ちに返すため、選択 unit に副作用を残す fake Git を追加・更新し、record が成功扱いされず、再試行が既存 listing／branch を確認して二度目の add を行わないことを確認する価値がある。これは現実の不具合の断定ではない。
- 報告（未検証）: 観測: task／repository binding は src/repository/task-worktree-lifecycle.ts:206-255,340-384,635-657 と src/finalizer/task-worktree-binding.ts:43-80 で照合される。選択された prepare テストは正常 binding を fixture に使うが、同一 task に異なる binding／repository を与えた場合や binding source に別 task の issued capability を渡した場合の拒否と副作用なしを直接確認していない。該当経路を outcome 化するなら、既存 fixture を使ってその public boundary と Git／publication の呼出し有無を確認するケースを追加または既存ケースに組み込む必要がある。tests/unit/local-repository-identity.test.ts は関連する独立した安全網だが、選択された8ファイルには含まれず、それだけで lifecycle 経路の検証とは言えない。
- 報告（未検証）: 観測: src/finalizer/task-worktree-binding.ts:43-104 は lookup、binding、capability、active state の失敗を SAFE_STOPPED／PRECONDITION_UNMET に変換し、観測の前後に再検証する。tests/finalizer/git-finalizer.test.ts:578 の「Worktree resolver rejects invalid lifecycle and fails closed before Git」は lookup 失敗、偽 capability、hostile getter で停止し Commit／Push が呼ばれないことを、同:437 の「revoked Worktree capability prevents fake Finalizer operations」は取消後の再検証と Journal の失敗記録を確認する。同:301,399 の explicit failure／uncertain result ケースも分類と重複書込み防止を扱う。これらと同一条件の追加テストは不要。
- 報告（未検証）: 観測: src/runtime/task-checkpoint-host.ts:163-205 は観測前後に session、task、repository、runner、Worktree を照合し、失敗時は保存しない。tests/unit/awop-04-13-host-checkpoint.test.ts:16,48,63 は不正入力、期限、worker 失敗・timeout で保存しないことを確認する。ただし session-change の負例は resolveWorktree が null でもあり、発行済み capability で Git 観測後に状態が stale になるケースを直接立証しない。assertCurrent または lifecycle が観測途中で失効する場合に保存・Receipt が作られない既存ケースを更新することを推奨する。実 Git の成功経路は tests/integration/awop-04-13-host-checkpoint.test.ts:35 の「Host checkpoint uses real Binding/Git/Journal, save/read-back and rejects changed storage」が保存、read-back、Receipt と変更後の拒否を扱うが、提示された3ケースの対象とは確認できない。
- 報告（未検証）: 実 Git ケースの観測: tests/integration/awop-04-13-runner-workflow.test.ts:257 の「content observation matches Manual Integration and rejects forged Implementation or changed Validation」は一時 repository に baseline commit を作り、実 content digest、偽 output、変更・復元、削除と mode を確認する。同:340 の「read-only Claude and inconsistent START worktree identity fail before channel creation」は local clone で read-only stage と worktree ID／branch 不一致を channel 作成前に拒否する。同:374 の「P2 consumer reuses a pre-migration golden Worktree and preserves Checkpoint Git bytes」は実 Worktree を2回再利用し、固定 ID、branch、base と checkpoint bytes を比較する。同:412 の「IMPACT_REVIEW concrete Host keeps measured content and rejects review-time source edits」は実 Host の content 保持とレビュー中の変更を扱う。
- 報告（未検証）: 除外候補の観測: tests/integration/awop-04-13-runner-workflow.test.ts:444 の「workflow Snapshot content authorizes real Finalizer Commit and rejects stale content」は baseline と Finalizer の一時 Git commit を作り、stale content で HEAD 不変、staging の競合で commit 前停止、成功 replay で commit 1件、commit 後 drift で安全停止と replay 時の二重 commit 防止を確認する。fake Finalizer ケースでは実 Git の index／tree／commit のこの組合せを代替できない。これが意図された除外ケースなら、今回の計画はその実境界の証拠を持たず、別途許可された grouped final verification まで未検証として明示する必要がある。なお同:257 も一時 baseline commit を作るため、「一時 commit を作る1件を除外」という説明だけでは実行対象を一意に特定できない。
- 報告（未検証）: 提案: unit では既存8ファイルと production／test typecheck を実装後に実行し、上記 binding、Git 副作用後の失敗、観測中の失効を今回変更される経路に合わせて補う。integration では3ケースの正確な名前と副作用を確定し、実 Worktree の生成・再利用、Host path、Checkpoint／Finalizer のいずれが検証されるか記録する。Git 外部作用や復旧を fake のみで済ませず、除外される実 Commit ケースは grouped final verification の明示的な未完項目とする。package.json の npm test は unit と finalizer 等を対象とし、integration は別 script なので、unit の成功を integration 成功として報告できない。
- 報告（未検証）: 手動／外部: この変更について、提示資料から新たな browser、実サービス接続、署名や native 手動操作の必要性は確立しない。OS／native と browser は計画どおり grouped final verification に分けられるが、実施の有無を結果として報告すること。GitHub 等への接続は今回許可されておらず、上記ローカル fixture の確認に必要ではない。requirements/05-local-runner.md:98-125,155 は停止後の Checkpoint／Worktree／操作履歴照合と Task Worktree への変更限定を要求する。提示された計画自体との仕様上の矛盾や、不要な custom error を除去する目的そのものへの矛盾は確立していない。

## Follow-up

- revision 8 で選択した実 Git integration の3件と、除外した一時 commit ケースの正確なテスト名または選択コマンドを提示してほしい。これにより、各ケースの検証対象と未検証の実境界を確定できる。
