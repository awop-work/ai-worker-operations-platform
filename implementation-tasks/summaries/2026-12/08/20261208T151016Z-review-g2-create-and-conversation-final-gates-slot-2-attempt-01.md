# review-g2-create-and-conversation-final-gates 実行Summary

- Task: review-g2-create-and-conversation-final-gates
- Worker: slot-2
- Attempt: 510a6a84-9dc3-4ce4-af87-d97e9e28a5b3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:10:16.643Z

## 実行結果

旧通常Project作成ゲートは、公開HTTPの成功条件について条件付き撤去候補。会話ゲートは、cross-Project読取と後続ターン後の古いSTART再送に対応するRust結合試験の証拠が不足しており、現時点では撤去候補にできない。指定v21パッチのSHA-256自体は確認できなかった。

## 変更Path

- なし

## 検証

- 指定範囲の旧TS、候補Rust、CI、要件、既存Summaryの静的照合: 読み取りのみ。テスト、DB、外部サービスは使用していない。

## Findings

- 報告（未検証）: 【観測・Project作成】旧 tests/integration/awop-02-10-project-creation-production.test.ts:35 の単一ケースは、名前だけのPOSTについて201、返却名と作成ID、作成者、ACTIVE PROJECT_ADMIN、STANDARD設定と3つの自動操作false、CURRENT MapRoot version 0、Role 3件、Audit 2件、Repository 0件を確認する。候補 crates/awop-control-plane/tests/browser_auth_http.rs:5319 の check_project_creation は、HTTP応答のIDを使って同じDB条件を確認し、Role権限とAudit内容も検査する。応答IDは後続DB検索のキーとして検証される。
- 報告（未検証）: 【証跡・Project作成】spec の implementation-tasks/summaries/tickets/02-project-access/AWOP-02-02-D2/20261208T090527Z-coordinator-rust-project-creation-test.md は、f9c1ecfの公開HTTP試験にRepository 0件を追加し、隔離PostgreSQLで同じ試験関数が1件成功したと記録する。旧成功ケースの全アサーションに対応するため、この記録が撤去対象の正確な候補スナップショットに適用され、必須CIで当該DB試験が実行されることを統合側が確認できれば条件付き撤去候補となる。これはRepository付き内部作成やその所有権ゲートの撤去を意味しない。
- 報告（未検証）: 【観測・入口の違い】crates/awop-control-plane/src/browser_project_create.rs:24, :70, :115 はname-only入力、CSRF・認証、現行session/generationの再確認後、初期Projectをtransactionで作成する。内部の create_with_repository は別入口であり、そのbootstrap試験を公開name-only成功の代替証拠にはしていない。
- 報告（未検証）: 【観測・会話のcross-Project】旧 tests/integration/awop-09-21-c14/conversation-delivery.test.ts:676 は別Projectのoperation読取をnull、同:1230 は別Project IDと元Request IDを組み合わせた会話GETを404とする。候補 browser_auth_http.rs:4279 の404は同一Project内の別人のprivate Requestであり、別Projectの組合せを検証しない。別機能のcross-Project試験やprivate Requestの拒否だけでは、旧2条件の代替とは判断できない。
- 報告（未検証）: 【観測・古いSTART】旧 conversation-delivery.test.ts:561-575 は結果や次ターンの前に同一STARTを再送し、同一commandとmessage、message 1・command 1・result 0を確認する。同:651-659 は後続requester messageと結果が保存された後、最初のSTARTの再送をSTALEとして拒否し、message 2・command 2・result 2を維持する。旧ケースが明示する進行は後続messageによるスナップショット更新であり、operation revision番号そのものを変更する試験とは断定できない。
- 報告（未検証）: 【Rustの対応と不足】request_conversation_write.rs:309-367 は同じmessage IDの内容を照合して再利用し、同:430-468 は再送対象を最新の本人messageに限定して不一致をPlanConflictとする。同:482-557 はProject・Request・利用者を含む文脈でreplyを生成し、commandの重複insertを拒否する。ただし、これらの静的ガードは、旧STARTと同等の公開Web経路で後続ターンまたはoperation revision進行後に古いキーを再送し、応答とDB行数・既存command不変を確認した実測証拠にはならない。browser_auth_http.rs:3721 のplan revision replayは別操作である。
- 報告（未検証）: 【CIと未確認】候補 .github/workflows/ci.yml:348-355 はRustのDB HTTP試験を選択し、同:474-475 は旧2ファイルを列挙する。ただし指定パッチv21の完全SHA-256を照合できるパッチ本体・証跡は指定範囲内で特定できず、今回読んだ候補ファイルがその正確なパッチに一致すること、および最終CIの成功は未確認。旧テストの実行成功も今回確認していない。

## Follow-up

- v21パッチの読み取り可能な場所、またはSHA-256と適用先スナップショットを結び付ける既存証跡を提示する。
- 会話について、別Projectと元Request IDのGET拒否およびoperation読取の隔離、後続ターン／operation revision進行後の古いSTART再送拒否とDB不変を、現行Web入口に対応づけた必須DB試験と成功証跡で確認する。
- Project作成の条件付き撤去判断では、AWOP-02-02-D2の成功記録が最終候補に適用されることと、CIが対象の隔離DB試験をskipせず実行することを確認する。
