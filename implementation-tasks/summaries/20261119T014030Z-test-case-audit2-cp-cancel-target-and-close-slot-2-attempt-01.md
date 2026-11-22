# test-case-audit2-cp-cancel-target-and-close 実行Summary

- Task: test-case-audit2-cp-cancel-target-and-close
- Worker: slot-2
- Attempt: bf85db1b-6676-49c5-b690-c0dd9ff1ffcf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:40:30.893Z

## 実行結果

指定52宣言を固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で確認した。通常の取消・Revert経路で必要な検証と、人工的なgetterや内部表現だけを検査するケースを区別した。一部は現行productionとの対応または代替テストの同等性を確認しきれず未判定とした。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|139|残す|再送時に対象の権威ある識別子が変わった場合、別対象を同一操作として扱うと誤ったPRやBranchを操作し得る。getterの短絡部分は独立した必要性を示さない|src/control-server/persistence/remote-cancel-target-binding-repository-storage.ts:373: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|160|残す|外部由来の識別子やBranchに不正値や秘密情報らしい値が入った場合、安全な拒否とエラーの非漏洩が必要|src/control-server/workflow/finalizer/remote-cancel-target-binding-support.ts:125; tests/unit/awop-07-12-remote-cancel-contracts.test.ts:415: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|181|残す|通常のTask Branchを拒否すると取消が停止し、秘密情報らしいBranchを許すと対象情報を扱う境界が壊れる。160はこの具体的な正常形を検証していない|src/control-server/workflow/finalizer/remote-cancel-target-binding-support.ts:145; tests/unit/awop-07-12-r2-remote-target-binding.test.ts:160: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|201|未判定|入力statusとsourceの各別名が実際に永続化されたデータから到達可能か、また失敗優先順位が利用者に必要かを確認できていない|src/control-server/workflow/finalizer/remote-cancel-target-binding.ts:164; src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:361: 到達可能な保存データの形と代替検証の照合が不足
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|229|残す|Finalizer ResultとRemote Evidenceから対象を固定できなければ、呼出側の指定によって無関係なPRやBranchを操作するおそれがある|src/control-server/workflow/finalizer/remote-cancel-target-binding.ts:164; src/control-server/runner-transport/remote-cancel-transport.ts:121: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|267,296,315|残す|異なるProject、失効Snapshot、不一致または欠落した元Evidenceで対象を確定すると、別TaskのRemote操作や古い結果の採用につながる|src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:361; requirements/07-conflict-and-gates.md:323: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|339|残す|統合済みCommitを未統合Branchと誤認すると、必要なRevert Requestに進めず取消対象を誤る|src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:113; requirements/07-conflict-and-gates.md:333: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|385,400|未判定|対象種別の別名や省略時推定を誤るとClose/DeleteとRevertの分岐を誤るが、列挙された全入力形が実データから到達するかは未確認|src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:113; requirements/07-conflict-and-gates.md:333: 実際の入力形と近接テストの照合が不足
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|410|残す|二つの権威ある対象情報のCommit、内容、PRまたはBranchが不一致のときに結合すると誤対象を操作し得る|src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:231: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|429|残す|呼出側対象の別名を照合せず操作を許すと保存済み対象とは異なるPR、BranchまたはCommitを指定できる|src/control-server/workflow/finalizer/remote-cancel-target-binding.ts:204; tests/unit/awop-07-12-remote-cancel-contracts.test.ts:337: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|469|残す|成功状態のないEvidenceを採用する、またはPR headのCommitを統合済みと誤認すると誤った取消分岐に進む|src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:113; requirements/07-conflict-and-gates.md:333: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|527|残す|保存済み対象の再認可が壊れると、取消時に別PRを指定できる。正常な参照と不一致拒否を一緒に検証している|src/control-server/workflow/finalizer/remote-cancel-target-binding.ts:204; src/control-server/runner-transport/remote-cancel-transport.ts:121: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|555|削除可|base Commit、内容、Remote CommitおよびCommit別名の不一致拒否は429の同じ認可関数への表形式ケースで検証されている|tests/unit/awop-07-12-r2-remote-target-binding.test.ts:429; tests/unit/awop-07-12-r2-remote-target-binding.test.ts:577: 代替を照合済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|595|残す|再送を同じBindingへ収束できない、または別操作を同一Snapshotに結び付けると重複処理や対象混同を招く|src/control-server/persistence/remote-cancel-target-binding-repository-storage.ts:437; tests/unit/awop-07-12-r2-remote-target-binding.test.ts:612: 確認済み
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|651|残す|統合済み取消の再送で既存Bindingの対象識別子が食い違う場合、別の変更にRevertを結び付ける危険がある。productionの取消Reviewトランザクションから呼ばれる|src/control-server/persistence/integrated-cancel-revert-readiness.ts:96; src/control-server/persistence/cancel-review-repository.ts:691: 確認済み
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|161,189|未判定|dispatch失敗や対象不一致で誤操作を防ぐ検証だが、このsequencerのdispatchは現行production compositionから参照されていない。productionのhandoffで同等の失敗と対象検証があるかの個別照合が不足|src/control-server/workflow/finalizer/remote-cancel-close-delete-dispatch.ts:38; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 現行経路の代替検証が不足
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|214,255,270|統合後削除可|Closeの結果とRemote確認が揃う前のDelete、先行観測、順序外Resultを誤って進めるとBranchを早期削除し得る。現行handoffの結果・観測の両到着順と順序外Resultを対象に置き換える必要がある|src/control-server/persistence/remote-cancel-handoff-repository.ts:342; tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:157; requirements/07-conflict-and-gates.md:333: 既存integrationは同じsequencerとメモリStoreを使い、production経路の代替とは確認できない
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|287,506,521|統合後削除可|重複、別TaskまたはBindingのResult・観測、競合Evidenceを誤採用すると別対象の操作や誤った取消完了につながる。production handoffで同一条件を検証してから削除する|src/control-server/persistence/remote-cancel-handoff-repository.ts:219; tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:242: 代替に必要な条件を特定したが、既存productionテストとの完全な同等性は未確認
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|308,366,405,425,451|未判定|通知喪失、Runner切断、認証失効、Remote失敗と回復時に早期Deleteや取消完了を防ぐ必要がある。ただし列挙された通知別名と再試行signalが現行handoffに対応するか未確認|src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138; tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:220; requirements/07-conflict-and-gates.md:333: 通常の失敗時に到達する現行経路と代替テストの照合が不足
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|486|削除可|人工的なgetterの読取回数と例外の伝播だけを固定しており、通常の永続化状態やRemote失敗を再現していない。実際のblocked状態で処理を止める検証は451にある|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:451; src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts:419: 代替を照合済み
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|540|統合後削除可|再起動後に未送信Deleteを送信済みと誤認すると取消が停滞し、逆にClose確認前に進むと早期削除し得る。productionの永続handoff再読込で両状態を確認するテストが必要|src/control-server/persistence/remote-cancel-handoff-repository.ts:342; tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:157: 既存integrationのStoreはメモリ実装
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|583|統合後削除可|CloseとDeleteの操作別Evidenceが不足したまま終端を許すと、Remote未確認でReservationを解放する。productionの終端トランザクションで両Evidenceの欠落を拒否する検証が必要|requirements/12-acceptance-scenarios.md:247; tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:583; tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts:205: 終端トランザクションの既存テストとの個別同等性は未確認
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|306,384|残す|Revert対象のTask、Snapshot、Repository、Commitや内容を元Evidenceと照合しなければ別変更を取り消す危険がある|src/control-server/workflow/finalizer/cancel-revert-evidence.ts:87; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 確認済み
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|359|未判定|直接Revert拒否そのものは306が検証するが、発行済みエラーの識別情報が実際のエラー分類と安全な応答に必要か、別モジュール・Proxyのケースが到達するか未確認|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:306; src/control-server/workflow/finalizer/cancel-revert-evidence.ts:333: エラー識別の利用側と通常到達性の照合が不足
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|411|残す|Revert後のEvidence、統合確認または再検査が不足・不一致のまま完了するとReservationが早期解放される|src/control-server/workflow/finalizer/cancel-revert-evidence.ts:273; src/control-server/persistence/integrated-cancel-revert-readiness.ts:365; requirements/07-conflict-and-gates.md:333: 確認済み
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|470|削除可|getterが任意の偽エラーをthrowする人工状態だけを使い、通常のDB・Remote失敗を再現していない。実際のEvidence不足や不一致でpendingに留まる条件は411が検証する|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:411; tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:470: 代替を照合済み
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|481,590|未判定|保存Evidenceの外側IDやSQL列名を取り違えると、別TaskのEvidenceを受け入れるか正当なRevertが進まない。各nested形とprefix形がproductionの実クエリから到達するかの照合が不足|src/control-server/persistence/integrated-cancel-revert-readiness.ts:365; tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:481: 実際のSQL返却形と代替テストの照合が不足
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|620|未判定|複数selectorの不一致を無視すると別Bindingを返す危険があるが、対象はin-memory repositoryであり、productionのSQL readと利用側で同じselectorが使われるか未確認|src/control-server/persistence/cancel-revert-binding-repository.ts:1106; tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:620: production readと代替テストの照合が不足
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|643|未判定|DBエラーを誤分類すると競合や保存失敗の扱いが変わる可能性があるが、このreadで模擬する各Prismaコードが到達可能か、利用側が分類を使用するか未確認|src/control-server/persistence/cancel-revert-binding-repository.ts:1106; tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:659: 実際のDBエラー経路と利用側の照合が不足
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|688,751,771,794|残す|再送の収束、元Bindingの識別子、Revert後Evidenceの不一致や欠落を誤処理すると、別操作の結果を採用して取消を完了し得る。in-memoryの検証だけではproduction永続化の保証にはならない|src/control-server/persistence/cancel-revert-binding-repository.ts:1195; src/control-server/workflow/finalizer/cancel-revert-evidence.ts:236; src/control-server/persistence/integrated-cancel-revert-readiness.ts:365: 検証の必要性を確認。productionを通る追加検証の有無は未確認
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|825|未判定|別Taskや解放済みReservationを終端可能と判定すると安全な取消状態を破るが、この評価関数が現行の終端トランザクションで使われるか、同等条件が別経路で検証されるか未確認|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:825; requirements/12-acceptance-scenarios.md:249: production利用と代替テストの照合が不足
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|867|残す|別TaskのRevert後Snapshotを採用すると対象TaskのRevertが未確認でも完了し得る|src/control-server/workflow/finalizer/cancel-revert-evidence.ts:273; src/control-server/persistence/integrated-cancel-revert-readiness.ts:365: 確認済み
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|887,943|未判定|durable Bindingなしの発行やRevert確認前の終端は危険だが、このC1 APIはproduction compositionからの呼出を確認できず、現行のreadiness・handoff経路とテスト条件を一対一に対応できていない|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:106; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 現行経路での同等な発行前拒否と終端条件の検証が不足
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|1015|未判定|不正なbase Branchは拒否が必要だが、このテストは別の不正Commitも同時に渡しエラー優先順位を固定している。単独の不正Branchを現行経路で拒否する代替との照合が不足|src/control-server/workflow/finalizer/cancel-revert-evidence-input.ts:220; tests/unit/awop-07-12-remote-cancel-contracts.test.ts:452: 同一入力境界の単独異常ケースとの照合が不足

## Findings

- 報告（未検証）: 現行production compositionは取消Review repository、Remote Cancel transport、integrated Revert readinessを接続する。対象のClose/Delete sequencerとC1 Revert APIの単体テストだけでは、そのproduction経路の動作を保証できない（src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:96）。
- 報告（未検証）: 要件はRemote確認までCANCELINGとReservationを維持し、未統合ではPR CloseとBranch削除、統合済みではRevert Requestの統合を要求する。Worktreeの自動削除は取消後のローカル整理に含めない（requirements/07-conflict-and-gates.md:327、333、350、362）。
- 報告（未検証）: Close/Deleteのintegrationと命名された近接テストはメモリStoreとsequencerを直接使用するため、それ自体をproductionの永続handoff検証の代替とは扱っていない（tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:157）。

## Follow-up

- 未判定の宣言について、productionの保存データ形、利用側のエラー分類、および実DBを用いる既存テストとの同等性を照合する。
- 統合後削除可とした宣言は、記載した故障条件をproduction handoff・終端トランザクションのテストへ移してから削除する。
