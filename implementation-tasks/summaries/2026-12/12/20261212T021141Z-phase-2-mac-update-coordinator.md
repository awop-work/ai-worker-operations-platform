# 第2リリースのMac版Runnerの更新操作

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T02:11:41Z

## 実行結果

利用者の最終指定に従い、Mac版RunnerがTaskを実行中に「更新する」を押した場合は作業を続け、終了後に再操作するよう案内する。更新を予約せず、新しいTaskの受領設定を変更しない。本人が再度押した時点で実行状態を確認する。

## 変更Path

- [第15章](../../../../requirements/17-second-release.md#mac版runnerアプリの更新)
- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#mac版runnerの更新手順)
- このSummary

## 検証

- 通知を開いたとき、実行中の操作、処理完了後の再操作、本人による一時停止の維持、切り替え失敗を文書上で照合した。ローカル参照・表・空白と `git diff --check` は問題なし。要件のみの変更で実機の動作試験は行っていない。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[既存のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

更新にはRunnerの停止が伴う。更新失敗時は[05章の手動更新](../../../../requirements/05-local-runner.md#82-自動起動と利用可否)に沿って旧版と更新前の状態を保持し、安全に停止する。Runner `9e82198` の `crates/awop-runner/src/installation/update.rs` には停止、切り替え、受領停止状態での起動と失敗時の処理がある。

## Follow-up

実装時には、実行終了だけで新版に切り替わらないことと、再操作時点に別のTaskが実行中なら更新を見送ることを確認する。
