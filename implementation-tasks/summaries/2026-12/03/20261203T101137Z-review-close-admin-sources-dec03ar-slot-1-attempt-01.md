# review-close-admin-sources-dec03ar 実行Summary

- Task: review-close-admin-sources-dec03ar
- Worker: slot-1
- Attempt: 3ffcd0ff-cc08-4b8e-a196-45a8f5324b58
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T10:11:37.483Z

## 実行結果

固定版の通常経路について、6ファイルそれぞれの呼出元、Rust対応箇所、既存比較で確認された入出力を整理した。確認済みの条件に限った結論であり、各ファイルの全分岐の同等性を確定したものではない。

## 変更Path

- なし

## 検証

- ローカルGitで 26d9455 と 81a55d6 のソースを確認し、指定された既存比較表を照合: 完了。テストの実行やリポジトリの変更は行っていない。

## Findings

- 報告（未検証）: project-scope.ts — 旧通常呼出元は repository-runner-bindings/route-implementation.ts および project-scope-browser.ts・project-scope-runner.ts。旧 evaluateProjectScope は対象Projectの不一致やRestore Generationの不一致を拒否する（src/control-server/authorization/project-scope.ts:368）。Rust対応箇所は crates/awop-control-plane/src/auth.rs:196、browser_roles.rs:95、browser_runner_bindings.rs:221。既存GET比較では管理者200、依頼者本人・別メンバー404、閲覧者・退会者・未参加者403が両版一致した（docs/migrations/rust/2026-11-30-parity/project-read-access.tsv:30）。これは各ロールの公開応答の比較であり、旧の任意オブジェクト入力全体の同等性を示すものではない。
- 報告（未検証）: repository-ownership-repository.ts — 旧通常呼出元は src/auth/server-bootstrap.ts の設定画面からの登録・解除と、src/control-server/persistence/project-repository.ts のProject作成時の登録。Rustは crates/awop-control-plane/src/browser_repository_register.rs:137、browser_repository_disable.rs:119。通常のmain・feature/v2登録は両版201で保存され、重複は409、解除後の再登録は201で一致した。一方、保存時の権限・復元世代失効では旧版が別取引で拒否監査を試みるのに対しRustにはその経路がないという既存のソース観測がある（docs/migrations/rust/2026-11-30-parity/repository-registration.md）。旧の直接移動拒否関数を通常の移動成功機能として数えない。
- 報告（未検証）: repository-runner-binding.ts — 旧通常呼出元は src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts、Runner認可や初期解析の呼出経路。Rustは crates/awop-control-plane/src/browser_runner_bindings.rs:174,221、runner_repository_setup.rs:150。既存の通常POST比較では、利用取消しが両版200・REVOKED・版1、再許可が両版200・ALLOWED・版2で一致した（docs/migrations/rust/2026-11-30-parity/lifecycle-comparisons.tsv:39）。同じテーブルのSQLが存在することだけを全状態遷移の同等性の根拠にはしない。
- 報告（未検証）: audit-event-store.ts — 旧通常呼出元は src/auth/server-bootstrap.ts、src/auth/invite-production-composition.ts、および各業務処理の監査追記。Rustは例えば crates/awop-control-plane/src/browser_invites.rs:356 と artifact_recovery.rs:251 の取引内INSERT。監査対象13種×イベント23種の299組は、正規メタデータを与えた旧追記検査とRustのDB制約で許可103・拒否196が一致した（docs/migrations/rust/2026-11-30-parity/database-operation-audit.md）。旧はProject行をロックして採番し、Rustの28追記箇所は取引内だが、同時追記の順序は呼出側のロックにも依存し未確定。
- 報告（未検証）: invite-acceptance.ts — 旧通常呼出元は src/app/api/invites/[token]/accept/route-implementation.ts と src/auth/invite-production-composition.ts。Rustは crates/awop-control-plane/src/invite_accept.rs:209 と browser_invites.rs:39。通常の有効な招待受諾は両版HTTP 200、ACCEPTED・版1・有効会員1件で一致した。既存比較では保存時のシリアライズエラーが旧503・Rust 409、未来の発行時刻を持つ保存行が旧200・Rust 404という差も記録されている（docs/migrations/rust/2026-11-30-parity/invite-state-rechecks.tsv）。
- 報告（未検証）: confirmation-code-repository.ts — 旧通常呼出元は src/control-server/confirmation-code/confirmation-code-lifecycle.ts と confirmation-code-verification-port.ts、招待の本番構成。Rustは crates/awop-control-plane/src/invite_issue.rs:192,241、invite_accept.rs:115。発行・再発行・正誤コード確認の228保存状態比較では結果種別と全世代の状態・試行数・版などが一致し、期限ちょうどはEXPIRED、期限内の正しい5回目はCONSUMED、誤った5回目はEXHAUSTEDだった（docs/migrations/rust/2026-11-30-parity/invite-lifecycle.md、confirmation-code-stored-outcomes.tsv）。旧のID・世代・digest指定の3読取は通常の発行・受諾からの呼出が確認されておらず、単独の旧Repository試験と区別する。

## Follow-up

- 未確定事項として、同一Projectへの監査同時追記時の順序と、同一確認コードへの並行受諾時のRust公開HTTP応答は、既存比較だけでは確定できない。追加観測が必要なら、それぞれ同一Projectへの2件の同時追記、同一コードへの2件の同時受諾を最小条件として扱う。
- tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:414 のPrisma rootとtransaction facadeの構成比較は、3つの保存層に直接触れる試験だが、通常の業務入出力を比較した証拠とは区別する。
