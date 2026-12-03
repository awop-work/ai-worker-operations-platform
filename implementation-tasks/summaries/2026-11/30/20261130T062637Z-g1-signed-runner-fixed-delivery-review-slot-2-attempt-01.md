# g1-signed-runner-fixed-delivery-review 実行Summary

- Task: g1-signed-runner-fixed-delivery-review
- Worker: slot-2
- Attempt: f18f218f-41c7-4181-a2e8-388af0b1daf7
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T06:26:37.334Z

## 実行結果

指定範囲のローカルソースから、固定VMコマンドの受領入口と復旧時の条件を確認した。ただし、署名済み配布物と現行ソースの対応、および承認済みguest packageのインストール手順は確認できない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; 指定範囲のソースとローカル証拠の読み取り: HEADは1699715a3367d5f2b5e7314d115b98911a1da718。対象範囲を含む未コミット変更があるため、以下はその作業ツリーのソース観察であり、HEAD単独や署名済み成果物の検証結果ではない。実行、認証、ネットワーク接続は行っていない。

## Findings

- 報告（未検証）: 【リビジョン】docs/validation/release-candidate-build.md:5、:19のビルド証拠は76a2b60a1378b9c225dc18ad8c7cf145401ac126を指し、署名・notarization済み成果物ではない。docs/dev/runner-distribution-evidence.md:219には過去の署名済みZIPのchecksumと実機installation証拠があるが、その成果物と現行HEADの対応は示されていない。
- 報告（未検証）: 【受領入口】crates/awop-runner/src/runtime/task_cli.rs:47では `awop-runner task list --project-id <project>`、`awop-runner task receive --project-id <project> --task-id <task>`、`awop-runner task resume --project-id <project> --task-id <task> [--previous-execution-id <execution>]`、`awop-runner task retry-cancel-cleanup --project-id <project> --task-id <task>` を解析する。operation ID、runner binding ID、clientも任意指定できる。受領操作の成功やサーバー側の認可はソース観察だけでは確認できない。
- 報告（未検証）: 【固定VMモード】crates/awop-runner/src/config.rs:14とmain.rs:61、:606では、明示的な `service --test-only-vm-task AWOP-05-11-C6-R10 --guest-bundle <absolute-guest-directory> --host-executable <absolute-host-executable>` の形でのみtest fixtureを選択する。固定対象はcrates/awop-runner/src/security/vm_host_protocol.rs:6の `[local path omitted] Shared Files/task-command-r9.sh` で、installed_vm_task.rs:178はREPOSITORY_COMMANDとこの完全一致を要求する。通常のLaunchAgentはinstallation/mod.rs:192、:206、:260によれば `service` または更新時の `service --update-paused` であり、VM fixture引数を自動付与しない。したがって通常の `awop-runner start` だけで固定VMモードが有効になるとは確認できない。
- 報告（未検証）: 【guestとhostの条件】security/vm_boundary.rs:190、vm_native_host.rs:12、:22、:37ではmacOS上で明示設定を要求し、guestは正規化済み絶対パスの非シンボリックディレクトリ、hostは正規化済み絶対パスの実行可能な通常ファイルで、実行ユーザー所有かつgroup/other書込不可を要求する。これはパスと権限の検査であり、guest packageの入手元、真正性確認、インストール方法を証明しない。
- 報告（未検証）: 【中断と再接続】docs/dev/runner-distribution-evidence.md:277-295は、切断時のWAITING、Lease更新不能後の停止、Checkpoint・Worktree・Git・操作履歴の照合、旧実行の停止や外部操作が未確認ならPAUSED維持、Cancel cleanup失敗時のOwnerによる手動再試行を記述する。同文書:243-250はログイン後PAUSEDからのAVAILABLE移行をOwnerの明示操作に限定する。main.rs:302-317は `awop-runner install --distribution <path>` の成功結果をPAUSEDとし、:375-377は更新後 `awop-runner start` で再接続すると表示する。これらは記載・ソース上の挙動であり、今回の実機動作の証拠ではない。
- 報告（未検証）: 【Ownerの役割】対象端末のOwnerによる配布物の導入、ペアリング、AVAILABLEへの明示操作、および必要時のcleanup手動再試行が必要となる。docs/dev/runner-distribution-evidence.md:243-250、:293-295。fixture用サービスの起動方法と既存LaunchAgentとの安全な切替は、指定範囲の証拠だけでは確定できない。

## Follow-up

- 署名済みRunner成果物のsource commitまたは検証可能なprovenanceと、承認済みguest packageの配布・インストール手順を提示してほしい。これらがなければ、配布候補での正規受領手順を完成できない。
- 通常LaunchAgentとtest-only VM serviceの排他起動・切替手順について、対象環境の正式な手順または根拠を確認してほしい。
