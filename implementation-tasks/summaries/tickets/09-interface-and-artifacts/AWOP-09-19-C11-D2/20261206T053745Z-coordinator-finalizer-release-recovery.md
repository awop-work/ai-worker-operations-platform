# AWOP-09-19-C11-D2 実行Summary

- Worker: `coordinator`
- Attempt: 配布ソースのFinalizer復旧試験
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-12-06T05:37:45Z

## 実行結果

Staging配布元 `7712161` に、旧Finalizerの確定証拠を新Executionの段階選択に使う処理が含まれることを確認した。旧CommitとPushの完了を証明できる場合はDraft PRだけが未完了となり、Draft PRまで完了の証拠がある場合は全段階を完了済みと表示する。元の結果や割当を保持する。

## 変更Path

- `.github/workflows/ci.yml`。検証用チェックアウトのCI候補に今回の既存試験を追加した。先行する再取得試験の後に同じ試験専用DBを初期化し、試験データの干渉を防ぐ。

## 検証

- 80件のMigrationを適用した専用PostgreSQLで `finalizer_resume_requires_intact_evidence` が1件成功、失敗・skipなし。旧Commitの証拠がない場合の拒否、確定済みCommit・Pushの引継ぎ、完了済みDraft PR、照合証拠の欠落や検証内容の変化による保留を確認した。
- 配布排出の判定は、証拠欠落や現在の未完了命令がある場合に配布を保留し、確定済みの旧Draft PRだけが残る場合は保留しないことを同じ試験で確認した。
- `git diff --check` と追加したCIステップのBash構文検査が成功した。検証用DBとロールは削除した。

## Findings

- 手動開始は認証・権限確認と現在の表示状態を通ったあと、同じ証拠の再照合によりDraft PRだけを許可する。自動キューは手動再開の証拠が必要な実行を保留する。実DB試験は段階表示と排出判定を通る。手動開始の公開HTTPから署名済みRunnerまでの通し試験は未実施。

## Follow-up

- CIで今回の試験を実行し、署名済みRunnerの通し試験で完了済みの外部操作が再発行されないことを確認する。
