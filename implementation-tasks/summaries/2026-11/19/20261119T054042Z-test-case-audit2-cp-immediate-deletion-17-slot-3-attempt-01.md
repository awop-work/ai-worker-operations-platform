# test-case-audit2-cp-immediate-deletion-17 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-17
- Worker: slot-3
- Attempt: 49e95919-1d89-49bc-b9f4-61e61425fa8c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:40:42.454Z

## 実行結果

指定の29宣言を固定コミット上で静的に照合した。削除可22件、残す7件。旧台帳の移設条件は、新設を削除の前提とせず、各テストが現行製品経路を観測できるかと通常CIでの実行条件を踏まえて再判定した。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f。一致。読み取り専用の静的調査を行い、テスト、DB、実機は実行していない。
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|169|削除可|Snapshotも観測もない純粋評価を検査するが、現行srcに評価関数の呼出元はなく、製品の取消経路を観測しない。157行もSnapshot欠落によるREVIEWを検査するが入力は異なるため同等代替とは扱わない。|src/control-server/task-assignment/cancel-review-state-machine.ts:316,338; tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:157,169: 静的照合
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|278|削除可|偽DBでNO_DIFF時の履歴と予約解放を観測するが、現行srcにはfinalizeの呼出元も、その入力となる信頼済み評価の生成呼出元もない。実DBの316行は履歴を検査しないため同等代替とは扱わない。|src/control-server/persistence/cancel-review-repository.ts:416; src/control-server/task-assignment/cancel-review-state-machine.ts:316; tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:316: 静的照合
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|299|削除可|偽DBで差異時のOPEN Reviewと予約保持を検査するが、現行srcにfinalizeと評価生成の呼出元がない。実DBの346行は近接する観測を持つが手動DBゲートであり、通常CIの同等代替とは扱わない。|src/control-server/persistence/cancel-review-repository.ts:416,448; tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:346; .github/workflows/ci.yml:150: 静的照合
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|355|残す|担当者以外の決定を拒否した後もReviewがOPENであることを通常CIで検査する。実DBの404行は拒否を検査するが、その直後のReview状態を確認せず、手動ゲートである。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:355; tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:404,436; src/auth/server-runtime-owner.ts:892; .github/workflows/ci.yml:33,150: 静的照合
- CASE|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts|372|残す|通常Workflowへの引継ぎ先がないKEEP_CHANGESを拒否した後、TaskのCANCELINGとReviewのOPEN・versionを通常CIで確認する。実DBの404行はTask状態のみを確認する。|tests/unit/awop-07-11-c1-cancel-diff-review.test.ts:372; tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:444; src/control-server/persistence/cancel-review-repository.ts:698; .github/workflows/ci.yml:33,150: 静的照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|109|削除可|認可・版・Projectの結果は旧純粋recovery関数の返却値であり、現行srcにその関数の呼出元がないため実際の取消を止める観測ではない。|src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022; tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:109: 静的照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|136|削除可|Offline時のClaim・Lease解放、Queue待機、停止要求は未接続の純粋関数のフラグであり、実際の解除や停止を観測しない。|src/control-server/task-assignment/cancel-offline-race-recovery.ts:1017; tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:136: 静的照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|153|削除可|実行アクセス評価の結果を未接続recoveryに渡し、その拒否フラグだけを確認する。遅延Resultの実受付や再開を止める観測ではない。|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:153; src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022: 静的照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|171|削除可|Review評価を未接続recoveryに渡して所有権解放フラグを検査するだけで、製品のTask・予約の変更を観測しない。|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:171; src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022: 静的照合
- CASE|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts|186|削除可|逐次に渡したterminalApplied値に対する未接続recoveryの派生フラグを検査し、実際の競合・履歴・Audit・予約解放は観測しない。208行も同じ旧関数を呼ぶため固定代替の根拠にしない。|tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:186,208; src/control-server/task-assignment/cancel-offline-race-recovery.ts:1017: 静的照合
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|201|残す|ResultまたはEvidenceが失敗・未確定の場合や出所が異なる場合のBinding拒否を検査する。canonical DB sourceは実際にこのBinding生成へ渡され、誤受理は誤対象へのRemote操作につながる。同じ入力と拒否を通常CIで検査する代替は確認できなかった。|src/control-server/persistence/remote-cancel-target-binding-repository-storage.ts:284,315,326,513; src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:353; tests/unit/awop-07-12-r2-remote-target-binding.test.ts:201: 静的照合
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|385|残す|保存済みsafeSummary由来の対象種別を統合済み・未統合へ分類する入力を検査する。誤分類はRevertとClose/Deleteの経路選択を誤らせる。各保存表現の同等代替は確認できなかった。|src/control-server/persistence/remote-cancel-target-binding-repository-storage.ts:315,326; src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:113,144; src/control-server/persistence/cancel-review-repository.ts:656,677: 静的照合
- CASE|tests/unit/awop-07-12-r2-remote-target-binding.test.ts|400|残す|種別省略時のCommit・PR情報からの推定と明示種別の優先を検査する。safeSummaryから現行Bindingに到達する入力で、誤分類は取消対象の処理を変える。同条件の代替は確認できなかった。|src/control-server/workflow/finalizer/remote-cancel-target-binding-resolution.ts:144,158,164; src/control-server/persistence/remote-cancel-target-binding-repository-storage.ts:315,326; tests/unit/awop-07-12-r2-remote-target-binding.test.ts:400: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|161|削除可|例外と不正receiptを旧dispatchへ注入しDeleteが出ないことを検査するが、dispatchは製品compositionから呼ばれない。実transportの不正結果拒否をこのテストが保証するわけではない。|src/control-server/workflow/finalizer/remote-cancel-close-delete-dispatch.ts:38; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:314: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|189|削除可|旧sequencer生成時のBinding・command不一致を検査するが、その生成とdispatchは現行製品から呼ばれない。|src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts:220; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|214|削除可|旧メモリsequencerのClose結果と独立観測後のDelete計画を検査するが、現行transportはこのsequencerを使わない。R6の実経路は別実装であり、独立観測の同等代替ではない。|src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts:419; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:293: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|255|削除可|独立観測が結果より先に届く旧メモリsequencerの状態遷移で、現行transportの呼出経路では使われない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:255; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|270|削除可|順序外Delete ResultとClose sequenceを旧メモリsequencerへ渡す検査で、現行transportの永続状態を変更・検査しない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:270; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:314: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|287|削除可|重複・別Task・競合Resultに対する旧sequencerの状態を検査する。現行transportとは別経路であり、R6の不一致拒否と重複受理を同一入力の代替と主張しない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:287; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:314,346: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|308|削除可|通知喪失・Offline・認証期限切れを旧sequencerの人工状態へ渡す。実transportの切断や実DBの予約保持を観測しない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:308; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|366|削除可|通知状態の別名と分類・再配信を旧sequencerの戻り値で比較する。現行transportには接続されていない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:366; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|405|削除可|旧sequencerに通知喪失と独立観測を与えた際の回復を検査するが、製品の再照合や永続状態を通らない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:405; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|425|削除可|旧sequencerの明示回復シグナルと再試行計画を検査するが、現行Runner接続やtransportの再試行を呼び出さない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:425; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|451|削除可|旧sequencerのblocked分類・理由とメモリ状態を検査する。現行transportの失敗処理やDB状態への接続はない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:451; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|506|削除可|別Bindingの独立観測を旧sequencerが拒否する検査で、現行のResult受付にはこのsequencerを経由しない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:506; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:318: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|521|削除可|受理済み観測と競合する独立観測を旧sequencerへ渡す検査で、製品の永続Evidence更新を観測しない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:521; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|540|削除可|手作りhandoffから旧sequencerを復元する検査であり、現行の永続handoff再読込や再起動を通らない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:540; src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts:238; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts|583|削除可|Evidence欠落時の旧sequencerのterminalEvidenceを検査するが、現行の終端transactionを呼ばない。実DBのR4を同一入力の代替と断定しない。|tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:583; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138; tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts:205: 静的照合
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|239|削除可|内部エラー生成器に直接、全codeとfieldを組み合わせて逐語メッセージを検査する。nullや未知codeは型外の人工入力であり、この表自体に製品故障を検出する固有の観測は確認できない。DB詳細の秘匿は224行が実repositoryの失敗で検査する。|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:21,224,239; src/control-server/task-assignment/cancel-terminal-transaction-contract.ts:56: 静的照合

## Findings

- 報告（未検証）: 旧offline recovery関数と旧Close/Delete sequencerの純粋評価は、現行srcの製品呼出元を確認できなかった。これらのテストを削除可とする判断は、対応する製品上の競合・切断・順序保証が検証済みであるという意味ではない。
- 報告（未検証）: Cancel Reviewのfinalizeと差分評価は、現行src内の呼出元を確認できなかった。一方、Review決定repositoryは本番compositionから公開されているため、決定後の状態を検査する355行と372行は残す。
- 報告（未検証）: 通常CIはRUN_DATABASE_INTEGRATION=0で実行され、対象の製品DBゲートは手動実行である。手動DBテストを通常CIの同等代替として数えていない。

## Follow-up

- なし
