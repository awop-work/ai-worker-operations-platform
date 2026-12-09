# AWOP-09-19-C11-D2 復旧証拠の保存

- Worker: Coordinator
- Attempt: rev8の実DB検証と試験入力の補正
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T17:24:02Z

## 実行結果

PUSHとDraft PRの完了を現行セッションから照合し、旧割当の状態を変えずに証拠を記録できた。同一の再送は既存の証拠IDを返す。信頼できる親コミットの証拠がないCOMMITは保留する。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs`（試験入力の補正）

## 検証

- ローカルProtocolを参照するオフラインビルドから、80件のMigrationを適用した専用PostgreSQLで `finalizer_recovery_confirm_and_read_observe_only_the_expired_old_assignment` を1件実行し、成功した。
- 初回保存、同一再送、監査が1件だけであること、旧割当行の不変、照合と異なる値、別リポジトリのDraft PR、形式不正および旧セッションの拒否を確認した。今回作成した専用DBとロールは削除した。

## Findings

- 初回実行では、現行と旧セッションIDが同じ入力を作り、Protocolの形式検証が認証より先に拒否した。形式不正と旧セッションでの認証拒否を別々に試験した。製品コードの検証順序は維持した。
- Workerの実行記録には、Worker側で専用DBを実行しなかったため `partial` が残る。このSummaryはCoordinatorが修正後のコードで実行した結果を記録する。

## Follow-up

- Runnerからの証拠提出、保存済み証拠を利用する明示的な再開、配布前チェックとの連動を検証する。
