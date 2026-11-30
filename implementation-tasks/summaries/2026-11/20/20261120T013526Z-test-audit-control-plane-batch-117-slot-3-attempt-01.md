# test-audit-control-plane-batch-117 実行Summary

- Task: test-audit-control-plane-batch-117
- Worker: slot-3
- Attempt: c2742d42-399c-47ee-88d0-77a740f18aed
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:35:26.151Z

## 実行結果

静的監査: 17 test宣言、登録されるNode testは17件（R4 8件、R5 9件）。主分類はA 15、U 2、B/C/D/E/F 0。ループは既存test内の反復であり、追加test登録ではない。Aは要件上の重要な検出を根拠とする保持推奨であり、リポジトリ全体に同等検出が絶対に存在しないという証明ではない。テスト実行なし。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象ファイル、テスト収集・CI設定、関連Ticket・要件と一部integrationを確認。テスト・コマンド実行なし。

## Findings

- 報告（未検証）: 根拠: spec の requirements/07-conflict-and-gates.md:321-333、implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R4-atomic-cancel-terminal.md:31-59、AWOP-07-12-R5-integrated-cancel-revert-binding.md:31-58。Remote確認前の保持、identity整合、retry、Revert evidenceは重要。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:18-39 → package.json:51-53 → tsconfig.control-plane-tests.json:68-70 の unit glob → scripts/quality/run-compiled-tests.ts:44-60,80-86,98-125。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationだけなので対象unitは除外されない。ビルド・先行step成功が前提であり、実際のCI実行結果ではない。テストファイルにskip条件はない。実行状況と価値分類は独立して重なり得るため、未実行をもってDとはしていない。
- 報告（未検証）: R4 tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:41 A — reason未指定のpendingとデフォルト値、危険なcancelReasonのfield付き拒否。
- 報告（未検証）: R4 :70 A — CANCELINGかつ版一致のみ許可、stale版・IN_PROGRESS・既にCANCELEDをそれぞれ別reasonで拒否。
- 報告（未検証）: R4 :105 A — 同一terminal identity一致、delete evidence digest差異の不一致、およびremote情報のままintegrated kindに変更した入力拒否。実際のDB重複処理の検証ではない。
- 報告（未検証）: R4 :136 A — P2034を最初のtransactionで注入し、2回目でWAITINGに到達する回復を検査。試行回数も検査し、実DB競合そのものは検査しない。
- 報告（未検証）: R4 :179 A — P2034/P2002/23505の各DBエラーをRETRYABLE_CONFLICTに写像し、内部詳細が戻り値へ漏れないことを検査。1 test内3反復。
- 報告（未検証）: R4 :194 A — insert row count 0/2を各々拒否し、失敗後の再読込を抑止。行数検証は永続化成功の偽認防止、read/write回数の一部は内部実装詳細。1 test内2反復。
- 報告（未検証）: R4 :211 A — 非競合P9999を固定メッセージの失敗へ変換し、errorとcauseにDB詳細を露出しないことを検査。
- 報告（未検証）: R4 :226 U — 発行済みidentity-conflict errorの同一オブジェクトとretryable属性をtransaction境界で維持。エラー伝播は観察できるが、同一性まで維持することの外部契約・独自価値は確認不足。
- 報告（未検証）: R5 tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:217 A — server-owned bindingのsource等とPENDINGを検査し、direct revert、callerTarget上書き、remote commit不一致を拒否。:270とのremote commit重複だけを理由に全体をBにはできない。
- 報告（未検証）: R5 :270 A — request subject/targetの独立不一致11種をSOURCE_MISMATCH、field integrationTargetで拒否。1 test内の引数: target project、request project、source task、source snapshot、repository、base branch、remote commit、integrated commit、integration method、content、pull request。
- 報告（未検証）: R5 :297 A — evidence未指定、confirmation未指定、evidence欠落、nested evidence、method不一致、done未再確認、正常READYとsnapshotをまとめて検査。nested wrapperの対応も含むため単一否定例ではない。
- 報告（未検証）: R5 :356 U — selector不足のエラーmetadata、既発行errorの同一性、P2002→DUPLICATE、P2003/P2034→MISMATCH、未知error伝播。1 test内のDB code 3反復。エラー変換は実際に観察されるが、これらmetadataと同一性の契約上の独自価値は未確認。
- 報告（未検証）: R5 :401 A — in-memory repositoryのcreate retry収束、異なるoperation拒否、validated post evidence保存、duplicate version維持、不一致拒否、別project read/write制限。末尾のOTHER_TASK_ID.length > 0はfixtureのみの低価値assertionであり、全testを無価値にはしない。
- 報告（未検証）: R5 :464 A — source identityを変えたoperation/source evidence/remote targetを各々拒否し、保存versionとpost evidenceが不変。1 test内3反復。
- 報告（未検証）: R5 :484 A — 再確認で8つの保存済みpost identityを1つずつ変更するとPOST_MISMATCH。1 test内のフィールド: postRevertEvidenceId、postRevertSnapshotId、postRevertEvidenceDigest、postRevertContentIdentifier、postRevertRemoteCommitSha、postRevertIntegratedCommitSha、postRevertBaseBranch、postRevertMethod。
- 報告（未検証）: R5 :507 A — ready bindingを正常受理し、9つの保存フィールドを各々nullにするとPOST_REQUIRED、doneConditionsRechecked=falseも拒否。1 test内のフィールド: postRevertSnapshotId、postRevertEvidenceId、postRevertEvidenceDigest、postRevertContentIdentifier、postRevertRemoteCommitSha、postRevertIntegratedCommitSha、postRevertBaseBranch、postRevertMethod、postRevertConfirmedAt。
- 報告（未検証）: R5 :538 A — 別taskを参照するpost snapshotをPOST_MISMATCHで拒否。tests/integration/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:412-427にも類似例があるが、こちらはin-memory validator直接呼出し、あちらはDB repository境界で異なるerrorなので完全なBではない。
- 報告（未検証）: 動的なtest登録は対象2ファイルにない。上記ループはtest callback内にあるため、各パラメータは個別登録・個別CI結果にならず、先行反復の失敗で後続反復は実行されない。
- 報告（未検証）: B/Eには同じ入力境界・結果・故障を検出する具体的代替が必要だが確認できず、分類なし。D/Fも不成立の証拠不足。U 2件の再評価にはerror contractの利用側と重複テストの追加照合が必要。
- 報告（未検証）: Coordinator指定baselineは926772ffe2e8b13644de942190671860012db6c7。提供された開始時git statusでは直近commitが926772fでclean；現時点のHEADや差分を独立に照合する手段は使用しておらず、後続変更の有無は未検証。

## Follow-up

- U 2件について、error metadata・同一性の利用側と同じ故障を検出する代替テストを追加照合する。
- 削減前にはAの各assertionについて同一境界・結果・faultを検出する代替を特定し、特に専用DB保証を残す。
