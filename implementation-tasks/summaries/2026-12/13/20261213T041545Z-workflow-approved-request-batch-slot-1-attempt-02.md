# workflow-approved-request-batch 実行Summary

- Task: workflow-approved-request-batch
- Worker: slot-1
- Attempt: f3bbba27-38fc-4fd7-85c3-2512751b1757
- Outcome: completed
- Execution Repository: workflow
- Updated At: 2026-12-13T04:15:45.310Z

## 実行結果

承認済み最新版、全対象リポジトリ、最新承認を既存トランザクション内で一括取得するAPIを実装しました。単一取得と検査処理を共有し、対象件数にかかわらず最大3回のSQLに集約しました。

## 変更Path

- src/request_contract/read.rs
- src/request_contract/read_tests.rs
- src/request_approval.rs

## 検証

- cargo test --locked --offline: 成功。追加した回帰テスト5件を含む73件が成功、失敗0件。専用PostgreSQLを必要とする既存4件は未実行。
- cargo clippy --all-targets --locked --offline -- -D warnings: 成功。全ターゲットの型検査とClippyで警告・エラーなし。
- cargo fmt --all -- --check: 成功。整形差分なし。
- git diff --check: 成功。未追跡のテストファイルも別途確認し、行末空白は0件。

## Findings

- 報告（未検証）: 公開APIは request_contract::read::read_approved_versions(tx: &mut Transaction<'_, Postgres>, project: &str, requests: &[(&str, &str)]) -> Result<HashMap<String, VersionProjection>, sqlx::Error>。検査済みの依頼ID・依頼者IDの組を受け取り、依頼IDをキーに返します。
- 報告（未検証）: 公開APIは request_approval::read_approved_batch(tx: &mut Transaction<'_, Postgres>, project: &str, versions: &[&str]) -> Result<HashMap<String, ApprovedRow>, sqlx::Error>。版IDをキーに返します。両APIともasync関数です。
- 報告（未検証）: SQL構造を確認しました。空入力は0回、承認版が全件欠落する場合は1回、承認版が存在する場合は版・リポジトリ・承認で計3回です。実DBでの計測は未実施です。
- 報告（未検証）: Project照合、依頼者照合、承認版の選択順、契約解析、内容・リポジトリのdigest、公開可能な文字列の検査を維持しました。承認記録の依頼者・公開項目の検査は従来どおりControl Plane側の責務です。
- 報告（未検証）: 専用ブランチ perf/batch-approved-requests で指定範囲の3ファイルのみ変更しました。ステージ、コミット、外部接続は行っていません。

## Follow-up

- Control Plane側で両APIとEvidence一括取得を接続し、承認記録の本人照合・公開可否検査および既存の一覧順を維持してください。
- 専用PostgreSQLで空・欠落・複数版・複数リポジトリ・未承認版・別Project・本人不一致の回帰と、件数増加時のSQL実行回数を確認してください。
