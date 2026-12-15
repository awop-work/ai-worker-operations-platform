# R2-W02の結合確認とPR

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: spec, protocol, workflow, repository-map, runner, control-plane, web
- Updated At: 2026-12-15T03:45:34Z

## 実行結果

[実行順のR2-W02](../../../EXECUTION_ORDER.md#r2-w02)にある15件を受け入れた。改名前のファイルを当時の版で開くために必要な[履歴APIとDB移行](../../../17-phase-2/tickets/AWOP-17-15-C7.md)をサーバーの作業として分け、4人日を見積もった。第2フェーズは151件中44件完了。実機検証14件は別に管理する。

| PR | 確認したコミット | 対象 |
| --- | --- | --- |
| [protocol #30](https://github.com/awop-work/awop-protocol/pull/30) | `2f1eab6c6d` | 削除保留、本人の受領、顧客報告と受付の公開契約 |
| [workflow #4](https://github.com/awop-work/awop-workflow/pull/4) | `1572fac4f3` | 調査待ちと初期割当、改善提案の検証方法 |
| [repository-map #4](https://github.com/awop-work/awop-repository-map/pull/4) | `0e09b74ab9` | 改名後の履歴とタスクの参照 |
| [runner #82](https://github.com/awop-work/awop-runner/pull/82) | `ba7b1de650` | 初回解析、登録変更、Markdownからの対話、Linux版の導入検証 |
| [web #68](https://github.com/awop-work/awop-web/pull/68) | `57ce813eb6` | 履歴リンク、再認可、タブ間のログアウト |
| [control-plane #202](https://github.com/awop-work/awop-control-plane/pull/202) | `a0d824e2db` | 版別履歴、GitHub連携情報の失効、暗号化バックアップ |

## 変更Path

- spec の `implementation-tasks/17-phase-2/tickets/`、`EXECUTION_ORDER.md`、`PHASE_2.md`、`TRACEABILITY.md`、`summaries/`。各実装の変更箇所は表のPRと各チケットの検証記録を参照。
- Webの `tests/console-navigation/navigation.render.test.tsx` では、共通レイアウトのセッション監視が使うイベントを模擬ブラウザーでも扱えるようにした。
- Control Plane の `crates/awop-control-plane/tests/browser_auth/task_plan.rs` では進捗の再送と再試行を別々に確認した。専用DBが必要な移行試験は `tests/oauth_http.rs` から同じクレートの `tests/github_session_migration.rs` へ移した。CI設定は変更していない。

## 検証

- Control Planeの実装版 `4ca60e70a1` で `cargo test --workspace --locked --offline` が116件成功。通常実行の対象外は91件。fmtとClippyも成功した。以下の対象DB試験を専用PostgreSQLで別途実行した。
- 履歴と認証の移行を順に適用した。履歴GETの応答をWebの公開型の検査、取得処理、ツリー描画まで通した。パス不明の版と削除後にはリンクがなく、改名前と変更なしの版では旧名、改名後は新しい名前とそれぞれのコミットを指した。Repository Mapの変更を隔離したサーバーに組み込んだ試験では、同一IDを参照する既存タスクを保持し、拒否時の変更もロールバックした。
- 模擬認証で本人の数値IDを照合し、更新失敗でもログインが継続すること、遅延更新で失効済みの情報が戻らないことを確認した。Chromeの2タブと模擬APIで、共通メニュー、連携フォーム、401応答のいずれも両タブがログイン画面へ移り、その後の追加取得は0件だった。
- Workflowの初期割当を保存する変更を隔離したサーバーに組み込み、同じDBで調査と実装の割当2件、調査依存1件を確認した。調査待ちの実装は受領できなかった。改善提案については、同じタスクと承認版の検証結果だけが有効になった。
- 両CLIは模擬応答でMarkdownの入力から訂正・再開までを確認した。通常の起動から試験用のプロセス間通信にも通し、ローカルパスを送信しなかった。Linux GNU版は両CPU向けに生成してSHA-256を照合した。ARM64は個人導入、2つのDockerイメージ、手動更新の各経路で7種類の不正な入力をすべて拒否した。通常起動時に模擬先とのTLS接続と未登録時の受領停止を確認した。
- バックアップは専用DBと模擬ストレージを使った5件が成功。ダンプと添付を復号して照合し、破損、別環境、未確定削除、応答消失も確認した。
- ProtocolのRustとTypeScriptで受領関連81件、報告関連80件の共通例を照合した。取り込み済みの[担当変更の契約と再ログイン後の確認](../../tickets/17-phase-2/AWOP-17-01/20261215T020043Z-coordinator-attempt-04.md)も実施した。
- 実装6リポジトリで開始時とPR作成後に `git status --short --untracked-files=all` の出力が空であることを確認した。
- 試験を分けた後、移行前の専用DBで `cargo test --test github_session_migration -- --ignored`、移行後に `cargo test --lib github_session_http -- --ignored` と `cargo test --test oauth_http -- --ignored` が各1件成功した。別の専用DBで `browser_auth_http` の初回解析を含む試験も成功した。対象試験のClippyと整形確認に合格した。
- 151件のID・依存・状態・見積もりとリンクを照合し、重複や不一致はなかった。awop-opsの `check:traceability`、`check:decision-mapping`、`check:open-decisions` は失敗した。開始前の `9e4b71bece` と変更後で3件とも出力が一致した。第1フェーズの試験台帳、A-25、B-09などの既存の指摘は変更していない。

## Findings

- 旧版のパスが現行の名前に変わる事象、調査と実装の初期割当が残らない事象を専用DBで再現し、修正後の読出しを確認した。履歴の移行試験は後続の認証移行があっても、先頭の対象SQLと適用件数を照合する。
- WebのCIで共通レイアウトを描画したとき、模擬ブラウザーにイベント登録機能がなく試験が失敗した。判定条件を保ち、独立したイベント対象を用意した。修正後は画面試験699件とCIが成功した。
- サーバーのCIで、プロジェクト全体の版が変われば常に進捗の再送を拒否するという旧試験の前提が残っていた。別のリポジトリだけが変われば同じ報告の再送は204、対象の構成も変われば409になることを確認した。失敗した解析の下書きは保存されず、新しい解析IDで同時に送った下書きは1件だけ保存された。

## Follow-up

- サーバーに履歴の移行を適用してから、新しいRepository Mapを利用側で採用する。WorkflowとProtocolも今回のPRのマージ後に依存を固定し、[機能間の結合確認](../../../EXECUTION_ORDER.md#機能間の結合確認)の各経路を実際の呼び出し元から確認する。
- GitHubへの実登録、実サービスでの顧客報告、正式署名と配布、AMD64での起動、実S3からの復元は実施していない。R2-W02のマージ、配布は今回の範囲に含めていない。
