# port-proof-task-assignment 実行Summary

- Task: port-proof-task-assignment
- Worker: slot-2
- Attempt: d7198edd-f291-4b97-b58f-f524386850b8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:15:47.581Z

## 実行結果

指定37ソースを機能群に整理し、既存の照合結果と一部の呼出元を確認した。未判定の全機能について新旧の分岐と保存結果まで追跡できていないため、移植完了の判定はできない。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455 81a55d6: 指定コミットの一部ソースと呼出元を読み取り。Gitは一時キャッシュ作成の権限警告を出したが、確認対象の内容は表示された。
- source-behavior-index.tsv および関連する既存調査記録の読取り: 既知の受領・待機・再開・表示名の比較結果を確認。新しい環境やテストは作成していない。

## Findings

- 報告（未検証）: 対象37ソースの機能群：取消し・終端5件（cancel-audit-boundary、cancel-offline-race-recovery、cancel-review-remote-handoff、cancel-terminal-transaction-contract、cancel-terminal-transaction-input）；受領予約6件（claim-reservation配下のadmission、contract-fence、replay、transaction-contract、transaction-input、waiting-resume）；CLI受領・判定8件（cli-task-principal、cli-task-production-options、cli-task-read-production、cli-task-read、cli-task-receipt、eligibility-facts、eligibility-input-predicate、eligibility-reasons-contract）；実装完了事実1件（implementation-done-fact-repository）。
- 報告（未検証）: 残る機能群：キュー・待機7件（queue-repository-contract、queue-repository-operations、queue-scheduler、waiting-lease-release-policy、waiting-lease-release、waiting-resume、waiting-task-authoritative-state）；Runner選択1件（runner-selection）；担当割当・グループ表示4件（task-assignee-operation、task-group-dashboard-display-producer、task-group-dashboard-display-source、task-group-production-factory）；状態3件（task-state-contract、task-state-repository、task-state-transition）；Web本人受領2件（web-receipt-provenance、web-self-task-receipt）。
- 報告（未検証）: 既知の通常サービス上の比較は、spec側 docs/migrations/rust/2026-11-30-parity/waiting-other-task-and-queue-tests.md、resume-claim-and-waiting-events.md、assignment-web-handover.md、queue-admission-and-slots.md を参照。初回計画のグループ表示名保存漏れと、保存済み表示名の読取り比較は initial-plan-task-group-display.md に記録済み。これらの記録の対象外まで一致と推定できない。
- 報告（未検証）: 旧26d9455の eligibility-reasons-contract.ts:487 は入力スナップショットから判定理由を組み立て、child-task-receipt-transaction.ts:381 が呼び出す。同:531 の admissionRejectionToEligibilityReason は今回のgit grepでは他のsrc/testsから呼出しを確認できなかった。前者の子タスク受領経路の公開到達性とRust側の理由・保存結果、後者の単独APIの対応は未判定。
- 報告（未検証）: 旧26d9455の runner-selection/runner-selection.ts:439 の選択関数は、同:466–485で重複Runnerまたは共通文脈・版の不一致を拒否し、適格候補をID順に選ぶ。今回のgit grepではその関数名の旧製品呼出元を確認できなかった。Rustの候補と思われる箇所の存在だけでは対応と判断できず、別名による間接呼出と単独APIの対応確認が必要。
- 報告（未検証）: 担当変更のRust 81a55d6 browser_assignment_change.rs:138–184 はタスクをロックし、版不一致・開始済み・無効担当を拒否し、受領済みなら未開始実行を解放する。旧 task-assignee-operation.ts は同:38–49でread/change契約と形状検査を定義する。通常の割当・本人受領の保存結果は既存 assignment-web-handover.md を参照し、今回読んだ契約だけから他の分岐の同等性は判定できない。
- 報告（未検証）: 旧版の単独機能と通常サービスの区別について、spec側 standalone-capabilities.md:25、:37、:46 はそれぞれ取消し単独シーケンサーとHTTP、同時受領の公開API、Cancel Reviewの保存層と製品handoffの違いを記録している。対象ソース全体の到達性の判定は未完了。

## Follow-up

- 各ソースの source-branch-observations.tsv、source-symbol-uses.tsv および対応する機能別記録を読み切り、既知範囲を除外する。
- 未判定の取消し、予約リプレイ、キュー永続化エラー、状態保存、子グループの各操作について、旧26d9455の実際の入口からDB mutationまでとRust 81a55d6の対応経路を追い、条件・応答・保存結果を行番号付きで対照する。
- Runner選択と受領理由について間接呼出・公開到達性を確認し、通常サービスの機能と旧単独APIを分けて判定する。
