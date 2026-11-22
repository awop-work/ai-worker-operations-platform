# test-case-audit2-cp-cancel-durable-and-offline 実行Summary

- Task: test-case-audit2-cp-cancel-durable-and-offline
- Worker: slot-2
- Attempt: 2878e032-3ef7-4b3f-a3be-9347c8da849f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:17:37.649Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、指定された41宣言をそれぞれ判定した。32件は残す、4件は削除可、5件は未判定。未判定は、純粋な offline recovery 評価関数から製品動作への接続と、対応する製品経路での代替検証を確認できなかったケースである。読み取り専用で調査し、テストや実DBは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git cat-file -t e093d39b45979b5e05303a6bb7f6600b8e4b0c6f: HEADは指定コミットと一致し、作業ツリーに変更は表示されなかった。
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|102|残す|同じoperationの再送で対象・version・payloadが変わると別意図を既存操作として受理し得る。|src/control-server/persistence/remote-cancel-handoff-repository.ts:154; src/control-server/persistence/remote-cancel-handoff-authority.ts:79: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|126|残す|保存行とsafe parametersの識別情報が食い違う場合、不正な永続recordから別対象への操作が構築され得る。|src/control-server/persistence/remote-cancel-handoff-support.ts:498; src/control-server/persistence/remote-cancel-handoff-support.ts:524: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|159|残す|Deleteが別Taskや別bindingのCloseに依存すると、対象PRのClose確認なしに削除へ進み得る。|src/control-server/persistence/remote-cancel-handoff-authority.ts:306; src/control-server/persistence/remote-cancel-handoff-repository.ts:172: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|201|残す|Review、Task、Execution、Snapshotの状態やversionが変化した後のhandoff作成は、古い取消判断でRemote操作を発行し得る。|src/control-server/persistence/remote-cancel-handoff-authority.ts:185; src/control-server/persistence/remote-cancel-handoff-repository.ts:172: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|238|残す|成功証拠が欠けるResultや未終端Resultを終端化すると、Remote未確認のまま取消完了となり得る。|src/control-server/persistence/remote-cancel-handoff-authority.ts:415; src/control-server/persistence/remote-cancel-handoff-authority.ts:455; requirements/07-conflict-and-gates.md:333: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|253|残す|再試行で安全な対象parametersやdigestが変わると同一操作の再送が衝突し、Close後のDelete順序も損なわれ得る。|src/control-server/task-assignment/cancel-review-remote-handoff.ts:348; src/control-server/task-assignment/cancel-review-remote-handoff.ts:467; src/control-server/persistence/remote-cancel-handoff-repository.ts:154: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|275|残す|正当なslash付きTask branchが秘密値らしい部分文字列を含む場合、過剰拒否すると取消handoffを作れない。|src/control-server/task-assignment/cancel-review-remote-handoff.ts:391; src/control-server/workflow/finalizer/remote-cancel-target-binding.ts:204: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|290|削除可|275行が同じbranch値を実際のhandoff準備から同じbinding検証へ通し、返却対象も検証する。単独での再検証は同じ入力の重複。|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:275; src/control-server/task-assignment/cancel-review-remote-handoff.ts:391: 代替照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|306|削除可|319行が同じ不正branchをhandoff経路から同じbinding検証へ渡し、同じ拒否を確認する。|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:319; src/control-server/task-assignment/cancel-review-remote-handoff.ts:391: 代替照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|319|残す|不正な相対経路風branchを取消対象として受理すると、不正なRemote操作対象がRunnerへ渡り得る。|src/control-server/task-assignment/cancel-review-remote-handoff.ts:391; src/control-server/workflow/finalizer/remote-cancel-target-binding.ts:75: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|331|残す|KEEP判断、対象種別と不一致の操作、改変digestを受理すると意図しないRemote操作または不正再送が成立し得る。|src/control-server/task-assignment/cancel-review-remote-handoff.ts:348; src/control-server/persistence/remote-cancel-handoff-repository.ts:135; requirements/07-conflict-and-gates.md:329: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|351|残す|入力・scope・状態・payloadの拒否を誤分類すると、呼出側が競合や不正入力を適切に扱えなくなる。|src/control-server/persistence/remote-cancel-handoff-authority.ts:144; src/control-server/persistence/remote-cancel-handoff-repository.ts:142: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|363|残す|統合済み変更を未統合と誤認するとClose/Deleteが選ばれ、必要なRevert Requestが作られない。|src/control-server/task-assignment/cancel-review-remote-handoff.ts:467; requirements/07-conflict-and-gates.md:333; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:365: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|383|残す|Deleteの先行操作が欠落・自己参照、またはbindingが別Projectの場合、順序やProject境界を破る操作を作成し得る。|src/control-server/task-assignment/cancel-review-remote-handoff.ts:348; src/control-server/persistence/remote-cancel-handoff-repository.ts:145; requirements/07-conflict-and-gates.md:333: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|406|残す|成功Resultの初回受理や再送で証拠と先行Closeを再確認しないと、Remote未確認のまま終端化し得る。擬似transactionのrollback確認は実DB検証の代わりではない。|src/control-server/persistence/remote-cancel-handoff-repository.ts:214; src/control-server/persistence/remote-cancel-handoff-authority.ts:455; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:328: 読取照合
- CASE|tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts|529|残す|不正なbranch末尾や秘密値らしい対象が保存bindingからRemote操作へ流れると、不正対象の操作や秘密値の露出につながり得る。|src/control-server/workflow/finalizer/remote-cancel-target-binding.ts:75; src/control-server/persistence/remote-cancel-handoff-support.ts:294: 読取照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|109|未判定|認可・version・Project不一致のrecovery拒否は必要だが、この評価関数の製品呼出しを確認できない。実取消経路の各不一致と代替assertionの照合が必要。|src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022; src/control-server/task-assignment/cancel-state-machine.ts:1141; requirements/07-conflict-and-gates.md:352: 製品経路の代替検証が不足
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|136|未判定|offline時のClaim・Lease解放とQueue待ち回避は必要だが、純粋なrecovery評価結果が実操作に接続される証拠が不足。実取消とRunner制御の代替テストの照合が必要。|requirements/07-conflict-and-gates.md:360; src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022; tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:297: 製品経路の代替検証が不足
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|153|未判定|無効Executionからの遅延Result・再開拒否は必要だが、この評価関数の出力が製品経路で使われる証拠が不足。実Result・resume入口の代替検証との照合が必要。|requirements/07-conflict-and-gates.md:323; src/control-server/task-assignment/cancel-state-machine.ts:768; tests/unit/awop-07-11-c0-cancel-state-machine.test.ts:179: 製品経路の代替検証が不足
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|171|未判定|差分未確定のReview中に所有権を誤って解放すると取消判断前の状態を失い得る。この純粋評価の製品接続と、実Review経路で同じ条件を検証する代替が未確認。|requirements/07-conflict-and-gates.md:327; src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022; tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:411: 製品経路の代替検証が不足
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|186|未判定|終端効果の二重適用は避ける必要があるが、このテストは順次の純粋評価で実競合を起こさない。永続終端適用の同一条件を検証する代替の詳細照合が必要。|src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022; tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:318; tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts:145: 永続終端の代替検証が不足
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|208|削除可|純粋なterminalApplicationとterminalEffectの組は186行の適用・適用済みケースで確認し、reviewなしの組と派生フラグは製品呼出しを確認できない評価結果に限られる。実永続終端の競合検証は別途必要。|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:186; src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022: 近接ケースと製品参照を照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|224|残す|cleanup失敗時の試行上限、待機、手動再試行とAvailability制限は仕様上必要。純粋評価だけでは実Runner動作の証明にならず、別途製品経路の確認が必要。|requirements/07-conflict-and-gates.md:360; requirements/13-decisions.md:84; src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022: 仕様照合。製品経路の代替は未確認
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|395|残す|取消Auditの対象・actor・安全なmetadataが誤ると追跡性を失い、秘密値やpathが保存され得る。|src/control-server/task-assignment/cancel-state-machine.ts:1623; src/control-server/task-assignment/cancel-audit-boundary.ts:383; tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:297: 読取照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|476|残す|cancelReasonとreasonの両方が与えられたとき未選択側を未検証で通すと、不正入力を許す境界の退行を検出できない。|src/control-server/task-assignment/cancel-state-machine.ts:848; src/control-server/task-assignment/cancel-state-machine.ts:1141: 読取照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|492|残す|不正Audit metadataをappendしたりappend失敗を握りつぶしたりすると、秘密情報の保存や取消だけのcommitが起こり得る。実DB側のrollbackテストはこの境界の直接検証とは異なる。|src/control-server/task-assignment/cancel-audit-boundary.ts:426; tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:378: 読取照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|534|残す|Audit検証失敗時に診断observerが例外を投げると、元の失敗が置換される退行を検出できなくなる。取消transactionは失敗を外へ伝える必要がある。|src/control-server/task-assignment/cancel-state-machine.ts:1641: 読取照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|548|残す|rollbackエラー置換、再入、serialization retry時に古いAudit診断を報告すると、実際の失敗原因を誤認し得る。|src/control-server/task-assignment/task-state-repository.ts:1536; src/control-server/task-assignment/task-state-repository.ts:1563: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|16|残す|外側transaction所有のresumeで競合を内部変換・再試行すると、外側がtransaction全体を再試行できず整合性を損ない得る。|src/control-server/task-assignment/task-state-repository.ts:1639; src/control-server/task-assignment/task-state-repository.ts:1660; tests/integration/awop-06-08-resume-priority-execution.test.ts:767: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|29|残す|単独resumeのserialization競合で新しいtransactionを使わないと、一時的競合から回復できず、失敗分類も変わり得る。|src/control-server/task-assignment/task-state-repository.ts:1625: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|43|残す|caller-owned resumeの通常エラーやunique違反を競合として再試行・漏出すると、外側の失敗処理が変わり得る。|src/control-server/task-assignment/task-state-repository.ts:1639; tests/integration/awop-06-08-resume-priority-execution.test.ts:789: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|53|残す|独自transaction runnerを指定しただけでcaller-owned扱いにすると、単独resumeの競合再試行が失われる。|src/control-server/task-assignment/task-state-repository.ts:1625; src/control-server/task-assignment/task-state-repository.ts:1660: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|63|残す|不正な識別子が状態更新境界を越えると、誤ったExecutionやactorの履歴を作成し得る。境界値とtransaction開始前拒否を確認する。|src/control-server/task-assignment/task-state-repository.ts:292; tests/unit/awop-04-task-state-repository-guards.test.ts:63: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|90|残す|入力プロパティのgetterが検証中に実行されると、副作用や検証時と使用時の値の差が生じ得る。|tests/unit/awop-04-task-state-repository-guards.test.ts:90; src/control-server/task-assignment/task-state-repository.ts:1625: 境界テストを確認。通常HTTP入力でのgetter到達性は未確認
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|108|残す|restore時に不正なTask状態・version・scopeを受け入れると、誤Taskや不正状態のExecutionをWAITINGへ移し得る。|src/control-server/task-assignment/task-state-repository.ts:1237; tests/integration/awop-06-08-resume-priority-execution.test.ts:542: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|121|削除可|Prismaの保存行として通常返らないgetterの読取順だけを検証する。外部Project行の拒否と書込みなしは108行が確認する。|tests/unit/awop-04-task-state-repository-guards.test.ts:108; tests/unit/awop-04-task-state-repository-guards.test.ts:121: 代替照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|132|残す|担当者・actor・旧Execution・待機条件の変更後に古いresumeを許すと、権限のない再開や異なる待機条件の解除が起こり得る。|src/control-server/task-assignment/task-state-repository.ts:1398; tests/integration/awop-06-08-resume-priority-execution.test.ts:731: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|159|残す|他のErrorから複製したmetadataを正規のrepository failureと誤認すると、呼出側が失敗を誤分類し得る。|src/control-server/task-assignment/task-state-repository.ts:1573; tests/unit/awop-04-task-state-repository-guards.test.ts:159: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|174|残す|待機理由と無関係な解除操作を受理すると、条件を満たさないTaskが再開可能になり得る。|src/control-server/task-assignment/task-state-lifecycle.ts; tests/unit/awop-04-task-state-repository-guards.test.ts:174: テストと対象moduleを照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|186|残す|WAITINGでないTask、別Execution、古いrestore generationをresume候補にすると、不正な再開や旧Executionの再利用が起こり得る。|src/control-server/task-assignment/task-state-repository.ts:756; tests/integration/awop-06-08-resume-priority-execution.test.ts:633: 読取照合
- CASE|tests/unit/awop-04-task-state-repository-guards.test.ts|232|削除可|Prisma行に通常存在しないgetterの読取順だけを検証する。別ProjectのTaskを拒否しExecutionを読まない条件は186行が確認する。|tests/unit/awop-04-task-state-repository-guards.test.ts:186; tests/unit/awop-04-task-state-repository-guards.test.ts:232: 代替照合

## Findings

- 報告（未検証）: 取消用の永続handoffは単なる記録ではなく、再送時の意図照合と成功Result後のRemote証拠・先行操作の確認に使われる。src/control-server/persistence/remote-cancel-handoff-repository.ts:154、src/control-server/persistence/remote-cancel-handoff-repository.ts:214。
- 報告（未検証）: 通常PRのcritical DB gateには取消C0/C2が含まれるが、remote cancelのR2/R3/R4/R6を含むproduct DB gateはworkflow_dispatch時のmatrixである。DB integrationを無効にした通常checkだけや、手動gateの存在だけをPR上の代替成功と扱えない。.github/workflows/ci.yml:33、.github/workflows/ci.yml:41、.github/workflows/ci.yml:150、.github/actions/run-product-database-gates/action.yml:55。
- 報告（未検証）: offline recovery評価関数とExecution access評価関数の直接参照は、調査した製品sourceでは定義以外に確認できなかった。cleanup関連moduleへの型等の参照だけでは、評価結果が製品動作を制御する証拠にならない。src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022、src/control-server/task-assignment/cancel-state-machine.ts:768。
- 報告（未検証）: 指定された取消テストと通常のTask状態更新テストは異なる経路を保護する。取消はAudit appendを含む一方、resumeはcaller-owned transactionの競合伝播と単独transactionの再試行を区別する。src/control-server/task-assignment/cancel-state-machine.ts:1623、src/control-server/task-assignment/task-state-repository.ts:1625。

## Follow-up

- 未判定5件について、実取消・Result・resume・Review・永続終端の各入口からDB mutationまでを追い、同じ条件と影響を確認する既存テストのassertionを照合する。
- 224行のcleanup仕様について、純粋評価に加え、実際のRunner Availability制御と再試行の製品経路を確認する。
