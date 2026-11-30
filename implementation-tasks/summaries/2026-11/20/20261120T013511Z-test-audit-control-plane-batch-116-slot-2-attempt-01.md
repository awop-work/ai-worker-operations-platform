# test-audit-control-plane-batch-116 実行Summary

- Task: test-audit-control-plane-batch-116
- Worker: slot-2
- Attempt: 46b8f08d-1d36-4a6d-aa1f-91efefbb1af1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:35:11.852Z

## 実行結果

静的監査: 対象ファイルの test 宣言17件、通常登録される実行時テスト17件。ループはテストを追加登録せず、各テスト内で複数入力を検証する。主分類は A 15件、U 2件、B/C/D/E/F 各0件。実行状態と検出価値は独立して重なり得るため、CIに登録されていることは成功や価値の証明ではない。baseline 926772ffe2e8b13644de942190671860012db6c7 は依頼時の提示値で、現在のHEADは独立確認していない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象test、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled test runner、database gate filter、正式ticket: 実施。テスト実行・外部接続・ファイル変更は依頼により実施せず。

## Findings

- 報告（未検証）: 根拠: spec の implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R2-authoritative-remote-target-binding.md:14-16,32-36,46-59 はserver-owned target、cross-scope拒否、stale、retry、秘密値を要件とする。以下のパスはcontrol-plane相対。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:139 — A: replay時のbindingId・createdAt変更許容、18の権威的identity差分を拒否するidempotency比較。projectId不一致時にtaskId getterを読まない短絡順序のassertionは低価値な実装詳細であり、主分類と分けて扱う。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:160 — A: 512文字受理、513文字や空白・パス・credential風文字列等の拒否、project scope別エラー、秘密値をerrorに含めないことを検証。内部ループは8値×2フィールドとbranch不正6値で、個別テスト登録ではない。Error prototype等のassertionは実装詳細を含む。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:181 — A: 長い正当なtask branchをbinding作成・再認可まで受理し、credential風branch 3値を拒否。秘密値と正当識別子の境界に関わる。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:201 — A: Finalizerの正常5状態、Evidenceの正常6状態×source 3種、失敗5状態でのstale優先、未知source・statusの拒否を検証。状態名の互換性は別途契約確認が必要だがstale拒否の価値は明確。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:229 — A: caller指定targetを採用せず、権威的sourceからPR番号・branch等を固定し、参照へ変換する。複数assertionがserver-owned境界を検知する。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:267 — A: 別project、invalidated snapshot、別task evidenceをそれぞれ拒否し、scope・stale・source一致を守る。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:296 — A: 要求IDとFinalizer Result IDまたはEvidence IDの不一致を別々に拒否する。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:315 — A: Finalizer側targetのbranch欠落をsource missingとして拒否。名前は両sourceを要求すると述べるが、このケースで直接欠落させるのはFinalizer targetのbranchのみ。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:339 — A: integrated commitの2 sourceからINTEGRATED bindingを作り、PR番号・remote branchをnullにする重要なtarget境界。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:385 — U: sourceTargetのkind alias分類と未知値拒否。未統合4値 UNINTEGRATED, UNINTEGRATED_CHANGE, PULL_REQUEST, REMOTE_BRANCH、統合5値 INTEGRATED, INTEGRATED_CHANGE, BASE_BRANCH, COMMIT, INTEGRATION_CONFIRMATION。各aliasの公開・互換契約と同一故障を検出する代替の有無は未確認。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:400 — U: kind未指定時のPR/commit推論、integrated flag、明示kind優先、数値kind拒否を検証。入力alias・推論の互換要件が未確認のため必須性や不要性は断定しない。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:410 — A: 2つの権威的target間でbaseCommitSha、contentIdentifier、pullRequestNumber、remoteBranchName、integratedCommitSha、remoteCommitShaの各不一致を拒否。6反復は単一テスト内。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:429 — A: 統合・未統合2種のbindingについて、target kind aliasとrepositoryId、baseBranch、baseCommitSha/baseCommit、contentIdentifier/contentDigest、pullRequestNumber/prNumber/number、remoteBranchName/branchName/name/ref、integratedCommitSha/integratedCommit、remoteCommitSha/remoteCommit、kind依存のcommitShaを正値受理・誤値拒否。明示undefinedの先行alias優先もassertするが、この個別挙動の契約上の必要性は未確認。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:469 — A: FinalizerとEvidenceのstatus欠落を各々拒否し、PR headのcommitShaを統合済みcommitと誤認しない。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:527 — A: 保存bindingに対するproject/task/snapshot/repository/operation指定での再認可と、callerによるPR番号差替え拒否。:429と一部重なるが同一入力・結果・故障の完全代替は未確認。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:555 — A: in-memory repositoryでretryが同じbindingへ収束し、readのproject/binding/operation/task/snapshot/repository不一致はnull、resolve成功、同一task snapshotの別operationをduplicate拒否。6 mismatchは一つのテスト内。
- 報告（未検証）: tests/unit/awop-07-12-r2-remote-target-binding.test.ts:611 — A: mock transactionで統合cancel revert bindingの既存identity 11項目の衝突、0件・複数件・疎配列、target不完全4種を拒否。insert/read順序のassertionはC相当の実装詳細が混在し、このmockは実DBのatomicityや競合を証明しない。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:3-5,17-39 はPRと手動実行のcheckで npm run check、package.json:43-45,51-55 はcompile後 test:run:regular、tsconfig.control-plane-tests.json:69 は対象unitを含む。scripts/quality/run-compiled-tests.ts:44-60,71-87,98-122 はcompiled .test.jsを発見してnode --testで実行し、scripts/quality/database-gate-test-paths.ts:11-13,126-152 の除外はintegration pathに限定される。ビルド・先行ステップ成功時に実行対象であり、実際のCI履歴・成功は未検証。Dを裏付けるskip条件は対象ファイルにない。
- 報告（未検証）: B/Eは境界・結果・故障が一致する具体的な代替テストを確認できず付与しない。Fも互換性・動的参照を十分確認しておらず付与しない。Aは対象テストの検出価値に基づく暫定判断であり、全repositoryに同等テストが存在しないことの証明ではない。

## Follow-up

- Uの2件について、source kind aliasと推論の現在の公開・永続互換契約、および同一故障を検出する代替テストを確認する。
- 厳密な重複排除を行う前にA各件を候補代替テストと入力境界・観測結果・故障単位で照合する。
