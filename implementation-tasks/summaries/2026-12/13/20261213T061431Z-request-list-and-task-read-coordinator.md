# 依頼一覧・チケット詳細の結合検証 実行Summary

- Worker: Coordinator
- Attempt: 手動記録 / request-list-and-task-read
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-13T06:14:31Z

## 実行結果

依頼作成時の一覧取得をなくし、本人の相談と公開依頼の取得、チケット詳細、Runner メニューと統合確認の通信を整理した。Protocol の参照は 9d71a27 に揃えた。5件のPRは未マージ。

## 変更Path

- awop-protocol #27 (9d71a27) の `openapi/browser-request.yaml` と生成型
- awop-repository-map #2 (90742d2) の `Cargo.toml` と `Cargo.lock`
- awop-workflow #2 (527d0c2, 4b3f1ce) の `src/request_contract/read.rs`、`src/request_approval.rs` と依存版
- awop-web #66 (e5cbe35) の `src/app/request-center/`、`src/app/current-user/`、`src/app/project-dashboard/` と関連テスト・依存版
- awop-control-plane #199 (b13a90d, 658d78f) の `crates/awop-control-plane/src/browser_requests.rs`、`browser_dashboard.rs`、`browser_dashboard_conflict.rs`、`runner_availability_device.rs` と関連するHTTPテスト、契約目録、依存定義、生成物

## 検証

- 専用PostgreSQL 16 に `awop-db apply-local prisma/migrations` で81件適用。`cargo test --workspace --locked --offline --test browser_auth_http -- --ignored --exact session_http_matches_cookie_csrf_and_persisted_transition task_detail_matches_dashboard_in_large_project --test-threads=1` で2件成功。本人、他人、他プロジェクト、撤回、共有の根拠、承認異常、待機順位、競合、統合確認を検査した。
- Mapの公開・ロールバック試験は初回、HTTP用の利用者が未作成で準備に失敗。HTTP試験後のDBから専用DBを複製し、同じテスト実行ファイルで対象1件に成功。検証用の一時DBは停止・削除済み。
- `cargo tree` と固定版、生成物のチェックサム145件とAPI仕様17件を照合。旧版との混在による型不一致は解消した。
- Control Planeの初回CIで初期解析と会話再送が失敗した。PG16で接続確認、準備記録、適格性の照会を順に実行し、アプリ側を100ミリ秒進めると、書き込み成功直後に両方の候補が0件になった。658d78fで時刻の基準をDBに揃えた。保存時だけミリ秒未満を切り捨てる。修正後は両方が1件になった。30秒前と未来のHeartbeat、期限切れの準備、世代違いを拒否した。
- 658d78fの内容で新規の専用DBに移行を81件適用し、会話用の分離DBに `finalizer_ci.sql` を適用。上記2件と `web_conversation_preserves_one_operation_through_runner_reconnect` の計3件が成功した。
- 作業開始時の差分はWebの先行修正7ファイルだけで、すべてPR #66に含めた。各PRの作成後と追加Push後に `git status --short --untracked-files=all` を確認。5件とも差分なし。GitHub CI は Web、Protocol、Repository Map、Workflow が成功。Control Plane は初回にDB試験2件が失敗し、追加Push後の実行49074863039でRust契約と最終チェックの両方が成功した。

## Findings

- 準備記録の時刻源は元のPR差分に含まれていなかった。初回CIに時刻差の記録がなく、その失敗原因は断定できない。
- 本人限定の一覧は公開用SQLを実行しない。公開一覧で有効な承認済み依頼N件に対する補足照会は実装上4N本から最大4本。実データの応答時間は未計測。
- 100件のテストで、チケット本体のSQLは一覧1回で100行、対象を絞った詳細13回で計11行を返した。不在の場合を含む。DB内部の走査行数を表す値ではない。

## Follow-up

Repository Map #2 と Workflow #2 の比較先は各リポジトリの `ci/standalone-library`。マージの際は先行PR #1の取り込み状況と固定リビジョンの参照先を確認する。
