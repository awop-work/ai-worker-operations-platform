# AWOP-04-13-R3 自然終了からの通常Checkpoint

- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T14:58:25Z

## 実行結果

既存の作業ディレクトリを現在のSessionの権限で確認し、Journalに自然終了と資源解放の証拠がある元命令だけを通常Checkpointに接続した。正規のGit観測とJournalを照合して保存し、読戻し後に受領証を生成する。応答が不明なら同じ受領証と本文を再検証して送り直し、空の204後だけ永続記録を通知済みにする。

## 変更Path

- `crates/awop-runner/src/runtime/lease_checkpoint/normal.rs`
- `crates/awop-runner/src/runtime/lease_checkpoint.rs`
- `crates/awop-runner/src/runtime/commands.rs`
- `crates/awop-runner/src/runtime/installed_vm_task.rs`
- `crates/awop-runner/src/runtime/result.rs`
- `crates/awop-runner/src/recovery/local.rs`
- `crates/awop-runner/src/transport/message.rs`

## 検証

- Runner `1699715` の作業ツリーでCheckpointの対象6件成功。正規の命令とローカルGit・Journalから保存し、停止未証明と変更されたGit状態の拒否、同じ受領証の再生成を確認した。
- 同じGit試験で503後と204後の送信・保存を確認した。2回の本文は一致し、503で未通知、204で通知済みになった。HTTP応答は試験用ポートを使用した。
- 全体試験の初回並行実行で既存Workflow試験が1件失敗し、同じバイナリで単独実行すると成功した。並列数2で同じバイナリを再実行し272件成功、失敗0、ignore指定3件。

## Follow-up

- 実行中のタスクについて、認証済み通常Checkpoint命令から正規のHost停止を仲裁し、資源解放の証拠を保存する経路を接続する。正規配布版と実Control Planeでの送達・DB保存まで確認する。
