# rust-r3-runner-vm-host-protocol 実行Summary

- Task: rust-r3-runner-vm-host-protocol
- Worker: slot-2
- Attempt: 3808bdb5-c6b0-4144-b4d1-047822fea6de
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-24T02:45:26.969Z

## 実行結果

指定スクリプトによるローカル検証が成功しました。製品ファイルは変更していません。実際のVM起動・接続は行っていません。

## 変更Path

- なし

## 検証

- zsh ../../../../dev-agent-platform/runtime/awop/rust-runner.9vvuoz/r3-vm-host-stream-legacy-check.zsh: 終了コード0。既存Hostテスト11件が成功。Rust比較ではStart／Stop、分割フレーム、途中の不正フレーム、未完了フレーム、サイズ上限、診断上限後の有効phaseを検証。対象Rustモジュールのコンパイルとformat確認も成功。

## Findings

- 報告（未検証）: vm_host_protocol.rsのGit blob hashは指定の47d6439b1ac754ea619674022008e97918fe67cdと一致。vm_result.rsの候補はcc6e34b346ac154fdf51bc5e5c82b8b932e30461。
- 報告（未検証）: 既存11件はスクリプトが参照する.test-distのコンパイル済みテストで実行された。

## Follow-up

- なし
