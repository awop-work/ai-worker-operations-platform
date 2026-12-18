# R2-W06 結合試験と受け入れ

- Worker: `coordinator`
- Attempt: 手動記録／01
- Outcome: `completed`
- Execution Repository: `spec`、`protocol`、`workflow`、`runner`、`control-plane`、`web`
- Updated At: 2026-12-18T06:58:54Z

## 実行結果

今回の16件のうち13件はR2-W06、CLIでの受領をつなぐ3件はR2-W07に計上した。R2-W06は前回までの4件を含めて17件完了。R2-W07は6件完了。第2フェーズ全体では193件中135件を確認した。マージと配布は別途判断する。

[Protocol #34](https://github.com/awop-work/awop-protocol/pull/34)（`e815b0e7627c`）、[Workflow #9](https://github.com/awop-work/awop-workflow/pull/9)（`35fd951057e7`）、[Runner #86](https://github.com/awop-work/awop-runner/pull/86)（`ecdcb550f13d`）、[Control Plane #206](https://github.com/awop-work/awop-control-plane/pull/206)（`e21348c24028`）、[Web #72](https://github.com/awop-work/awop-web/pull/72)（`b8700164ebaf`）を組み合わせた。

## 変更Path

- 仕様と進捗は `requirements/06-task-assignment.md`、`basic-design/03-request-and-assignment.md`、`detailed-design/api/`、`detailed-design/sequence/`、`implementation-tasks/` に反映した。
- サーバーの `crates/awop-control-plane/src/`、`prisma/migrations/` と試験、Workflowの `src/runner_receipt.rs`、`src/execution_result.rs` と試験、RunnerのCLI案内と配布物の検証に使う版を調整した。各PRで依存の固定と呼び出し元を照合した。

## 検証

- 共通APIのRustとTypeScriptの生成・検査、サーバーの186操作を照合した。専用PostgreSQL 16で3件の移行、既存の受領と再送、取消し後の失効を確認した。旧APIも初回から本人の許可が必要で、実装の受領には提出先を指定する。
- Runnerのローカル通信、サーバーのHTTP処理、専用DB、模擬GitHubを接続した。Codex、Claudeとも申請と許可では受領せず、提出先を指定した受領の応答が消えても実行は1件だった。本人の許可を取り消した後は同じ認証で受領できなかった。
- 本人のWebからの許可と取消しはビルド済み画面と模擬APIで各1回、受領は0回。専用DBの試験ではサーバーの許可APIを使用した。両試験の接続先は異なる。
- 調査・監督結果を重複送信し、Web・CLIのどちらから受領した場合も実装チケットのIDと担当が維持されることを確認した。範囲追加に対する停止、独立した作業の継続、実行枠の解放も確認した。
- Git操作はRunnerの一時リポジトリ、ローカルのリモート、模擬GitHub CLIで検証した。本人不一致や提出先変更では古い証跡を拒否し、応答消失後にも二重に送信しなかった。管理者認証には仮想認証器を使った。

## Findings

- [作業中止の試験データ](../../tickets/17-phase-2/AWOP-17-19-C13/20261218T062717Z-coordinator-attempt-01.md)を修正した。管理者台帳が参照する世代番号を変更せずに現在の世代を切り替え、関連7件が専用DBで通った。
- [自動修正の専用DB](../../tickets/17-phase-2/AWOP-17-10-C2/20261218T064709Z-coordinator-attempt-01.md)をCIに用意した。受領と自動修正の5件をまとめて実行し、全件の合格を確認した。
- 受領済みの実行が取り消された後の再送を、別の操作と誤判定していた。本人・実行先・操作を照合してから失効と判定するようWorkflowを修正し、サーバーの固定版を更新した。専用DBで旧経路の7件が通った。
- 専門分野は日英の定型表現で確認項目を数える。未確認の言い回しでは選択に差が出る可能性がある。改善解析の再接続は同じプロセス内で確認した。手戻りの元の失敗時刻が記録されていない場合は、最初の確定結果の記録時刻を使う。

- 第2フェーズの実行単位193件でID、状態、依存と着手順が一致した。変更資料の参照2,271件とPDFの相対リンク47件も確認した。
- awop-opsの `npm run check:traceability`、`npm run check:decision-mapping`、`npm run check:open-decisions` はいずれも失敗した。基準版 `10725ed8b923` でも同じ3本を実行した。従来の件数を前提とする検査、A-25、B-09などの指摘は、対象ディレクトリの表記を除いて全件一致した。

- 5件の実装PRでGitHubのCIが成功した。サーバーは固定したRunnerを使う初回解析とDB試験を通過した。macOSで実行したため、Linuxに限る配布アーカイブの再現性検査は対象外だった。

## Follow-up

- 提出先の変更に伴う再検証と自動・手動の前提確認はAWOP-17-14-C7で扱う。提出先に対応した検証記録がない場合はGit操作を許可しない。複数リポジトリや実機での確認は後続に残す。
- 管理者の台帳と認証の接続はAWOP-17-19-C14で扱う。管理用ドメインの設定は公開環境で確認する前に行う。実機、実アカウント、実際のAI、配布は今回の結合試験に含めていない。
- 共通ライブラリを取り込む際は各PRの固定版と確定版を照合し、必要なら依存を更新する。
