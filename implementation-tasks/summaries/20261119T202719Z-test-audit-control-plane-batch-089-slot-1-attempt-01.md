# test-audit-control-plane-batch-089 実行Summary

- Task: test-audit-control-plane-batch-089
- Worker: slot-1
- Attempt: b8d0f9e4-0152-48f2-8929-3ff3e21e1372
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:27:19.361Z

## 実行結果

静的監査: 4ファイルに宣言16件、登録されるケース16件、動的生成・パラメータ展開なし。暫定分類はA 13、U 3、B/C/D/E/F 0。Aは重要な検出内容に基づく暫定判断であり、全テストとの重複不存在を証明したものではない。テスト実行・ファイル変更・外部接続なし。全代替テストの同等性と現在のGit HEADは確認できていないためpartial。

## 変更Path

- なし

## 検証

- 静的読取: 対象4 test、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled-test runner、関連要件・ticket・比較テスト: 完了。実行・ビルド・CI結果取得は契約により実施せず。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:3-5,18-39 のPR／手動実行のcheckが npm run check を呼び、package.json:43-45,51-55 と tsconfig.control-plane-tests.json:69 が対象4ファイルをコンパイルし、scripts/quality/run-compiled-tests.ts:44-60,71-86,98-125 が .test.js を探索して実行する。DB gate除外を行うが、.github内で対象ファイルのgate指定は見つからず、対象ファイルにskip条件もない。これは静的な実行予定であり、実際のCI実行・成功の証明ではない。実行状況とテスト価値は別軸であり、実行されることはAを意味しない。
- 報告（未検証）: 要件根拠: requirements/04-workflow.md:206-245 はRemote統合、内容照合、Evidence、DONE全条件、Offline時REVIEWを要求。implementation-tasks/04-workflow/tickets/AWOP-04-11-D0-integration-evidence-content.md:27-41、AWOP-04-11-D1-done-condition-contract-gates.md:23-40、AWOP-04-11-D2-integration-confirmation-waiting.md:24-39 は各境界を補足。implementation-tasks/04-workflow/tickets/AWOP-04-13-C7-assigned-task-self-receipt.md:12-28,35-38 は割当後の現在性と本人受領を要求。以下のチケットパスはいずれも同じspec内ディレクトリ。
- 報告（未検証）: tests/unit/awop-04-11-d0-integration-evidence-content.test.ts:154 — U — compares Snapshot, implementation Commit, and Remote content while retaining commit traceability: in-memory保存後のRemote／実装SHA、両digest、method、およびmanifest比較結果を検査。正のEvidence追跡契約として価値はあるが、これら全観測の独自性は未確認。
- 報告（未検証）: tests/unit/awop-04-11-d0-integration-evidence-content.test.ts:186 — U — retains the Runner-observed integration confirmation time separately from persistence time: 固定confirmedAtをseed後にreadできることのみ確認。別の永続化時刻は設定・比較しておらず、名前が主張する両時刻の分離は直接検出しない。timestamp保持の独自性も未確認。
- 報告（未検証）: tests/unit/awop-04-11-d0-integration-evidence-content.test.ts:206 — A — rejects Remote content that differs from the verified Snapshot even when the Commit SHA is valid: 有効SHAでRemoteファイルdigestだけを変え、readがnullとなる検証済み内容不一致拒否。tests/integration/awop-04-11-d3-done-negative-integration.test.ts:528-538に同じin-memory入力境界とnullの検査があるが、同ファイルは確認したtsconfig.control-plane-tests.jsonのincludeに見当たらず、CI上の安定した代替と認定しない。
- 報告（未検証）: tests/unit/awop-04-11-d0-integration-evidence-content.test.ts:222 — A — keeps legacy scalar Evidence storable but never treats it as verified integration: scalar readはnull、bind後baselineはintegration-required、rich EvidenceのremoteContent欠落とDRAFTも拒否。互換性と偽の統合完了防止の複合検査であり、単一assertだけで削除判断しない。
- 報告（未検証）: tests/unit/awop-04-11-d0-integration-evidence-content.test.ts:282 — A — uses content manifest identity for both targets, including base Commit and Snapshot references: commit manifestのsnapshotId不一致をseed時拒否し、Remote filesのdigest再計算を検証。ただしbase Commit不一致や両targetの各ID違反はこのケースでは直接入力していない。
- 報告（未検証）: tests/unit/awop-04-11-d1-done-condition-contract-gates.test.ts:21 — A — rejects incomplete, incorrectly typed, and single-flag condition input: baseline欠落でparser throw、verifier文字列と単一doneフラグでfalse、taskKind IMPLEMENTの単一フラグもfalse。複数の入力境界を一宣言にまとめたDONE偽装防止。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:113 — A — presents concrete candidates and required Evidence while waiting: 候補IDと必要Evidenceコード、WAITING reason／担当／解除操作、非DONEを確認。提示される候補は入力済み候補であり自動探索の検査ではない。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:134 — A — confirms the selected target only with matching Evidence and rechecks DONE: 一致する選択・EvidenceでCONFIRMED、選択SHA、確認時刻、DONE再検査とtransition actionを確認する正規フロー。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:153 — A — rejects content or target mismatch instead of treating a claim as confirmed: Evidence scalar contentDigest改変でmismatch errorと公開field等を確認。error型判定の偽object／Proxy拒否も含むが、target mismatch自体はこの入力では試していない。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:174 — A — keeps an Offline Runner in REVIEW and never forces DONE: Evidence・候補が揃ってもOFFLINEならREVIEW、offline code、waitingInfo null、doneEligible false。tests/integration/awop-04-11-d3-done-negative-integration.test.ts:486-518は類似境界だがCI対象としての安定実行が確認できずBにはしない。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:191 — A — keeps an Offline Runner in REVIEW even before candidates or Snapshot data are available: snapshot／候補がないOFFLINEでREVIEW、再確認必須、再確認actionを確認。174行の全Evidenceあり入力とは欠落データ時の評価順序・観測が異なる。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:205 — U — binds candidate and Evidence branches to the server-owned Snapshot branch: release branchで一致するSnapshot／候補／Evidenceを入力しdoesNotThrowのみを確認。肯定入力を誤ってWAITING等にしても通るため結果の正しさは未検査で、独自性も未確認。237行の不一致拒否とは入力・観測が異なる。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:237 — A — rejects a candidate whose base branch differs from the Snapshot branch: Snapshot mainに対するrelease候補をmismatch codeで拒否し、サーバー所有の統合先境界を保護。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:266 — A — requires a Pull Request number even when its integrated Commit is known: PR種別でcommit SHAのみ、PR番号なしをtarget-requiredで拒否。
- 報告（未検証）: tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:287 — A — rejects Pull Request Evidence with a different PR URL: 同一PR番号でも候補URL /42 とEvidence URL /43 の不一致をmismatchで拒否。
- 報告（未検証）: tests/unit/awop-04-13-assigned-self-receipt.test.ts:26 — A — assignment version alone makes the immutable admission stale without changing its identity: task version 7→8でidentity同一でも変更参照検出とSTALE_CONFLICT_DECISION拒否、queue revision 0→1後は新identityのDecisionでallowedを確認。実際のHTTP本人受領やDB transactionをこのunitが実行するわけではない。

## Follow-up

- 全A候補についてCIで安定実行される代替を入力・観測・故障単位で照合し、独自性またはBを確定する。Uの3件も同様に照合する。
- Coordinator baseline 926772ffe2e8b13644de942190671860012db6c7 と実際の監査対象HEADの一致を確認する。提供された開始時snapshotは短縮926772fを示すが、現在HEADの独立確認は行っていない。
