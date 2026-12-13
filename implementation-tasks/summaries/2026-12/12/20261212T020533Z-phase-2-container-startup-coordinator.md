# 第2リリースのdevコンテナ版Runnerの起動と登録

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T02:09:34Z

## 実行結果

登録済みのdevコンテナを起動すると、個人で導入したRunnerもチームの設定で組み込んだRunnerも自動で起動し、同じRunner IDで再接続する。起動のたびにコマンドを入力する必要はない。手動で一時停止した受領の設定を維持し、起動だけで新しいTaskの受領や重い解析を始めない。

作り直したコンテナでは、本人が対象の旧Runnerを指定し、新しいRunnerの登録と旧登録の削除を一度に行う。履歴は残し、旧登録の実行許可や中断したTaskを新しいRunnerへ自動で移さない。

コンテナを残してRunnerだけを削除する場合、コンテナ内のコマンドでAWOP側の登録解除とアンインストールを行う。解除を確認してから、そのRunnerの本体、自動起動設定、専用の設定と認証情報を削除する。履歴、作業ツリー、チームの設定、ほかのRunnerは保持する。

## 変更Path

- [第15章](../../../../requirements/17-second-release.md#登録済みのdevコンテナを起動するとき)
- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#devコンテナでのrunner登録)
- このSummary

## 検証

- [05章の再接続と一時停止](../../../../requirements/05-local-runner.md#82-自動起動と利用可否)、[06章の手動受領](../../../../requirements/06-task-assignment.md#91-手動受領)、[10章の起動時の負荷](../../../../requirements/10-deployment-and-quality.md#185-pc負荷とai利用量)を照合した。登録の置き換え、未成立の場合、別のコンテナの追加、中断したTask、アンインストール後の再起動、応答が届かなかった場合の再試行を確認例で区別した。ローカル参照・表・空白と `git diff --check` は問題なし。要件のみの変更で実機の動作試験は行っていない。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[既存のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

同じコンテナの再起動と、新規ペアリングが必要な作り直しを区別した。利用者の意向により、公開が遅れる場合の対応は検討に含めていない。配布物の署名とチェックサムの検証条件は変更していない。

現行のWeb（`c2b946f`、`src/app/current-user/RunnerRegistrationRemoval.tsx`）は本人が「登録を削除」を選ぶ。Control Plane（`82266be`、`crates/awop-control-plane/src/browser.rs`、`runner_revocation.rs`）は本人の登録を確認して失効処理を行う。[既存の登録解除](../../../../implementation-tasks/05-local-runner/tickets/AWOP-05-10-R26-runner-registration-removal-api.md#L17)の対象を保ち、置き換え時は新規登録と同時に行う要件を追加した。

## Follow-up

自動起動の実現方式は設計時に検討する。個人導入時はチームのリポジトリや共有設定を変更せずに利用できる条件を保つ。 アンインストールのコマンド名はドラフトでの案とし、実装済みの操作として扱わない。
