# Runnerの復旧・停止と遠隔配布前検査

- Worker: coordinator
- Attempt: R1、R7、G2の並行照合
- Outcome: partial
- Execution Repository: runner、control-plane、spec
- Updated At: 2026-12-05T10:46:44Z

## 検証

- R1のRust版は、所有Worktreeと対象ブランチを照合し、対象コミットに操作IDを含むメッセージと内容ダイジェストが一致することを確認する。親SHAが指定されている場合は親も照合する。旧TypeScriptの通常起動は復旧時の外部結果観測器を設定せず、観測器がないと保留する。RustのローカルGit観測が可能でも、旧セッションの操作を確定・報告する権限は別途必要。PushとPRには正規のリモート状態の照合が必要。[R1報告](20261205T102757Z-review-r1-existing-git-observation-port-slot-1-attempt-01.md)
- R7では、macOSの既存実装は直接の子と観測したグループの終了を確認する。グループ外の子孫全体を証明するための通常起動用の観測器は見つからなかった。セッション喪失と終了要求は現在同じ取消経路へ入り、取消を無視して自然終了を待つ方法では終了要求も失われる。[R7報告](20261205T102753Z-review-r7-existing-native-stop-evidence-slot-2-attempt-01.md)
- G2のControl Plane配布前検査は、送信するマニフェストをRustで生成し、VPSではNodeで照合する。VPSにはアプリケーションビルド前に利用できる検証済みLinux版Rustツールの供給経路がない。GitHubへの成果物保存を追加せずに移す場合も、検証ツールとそのチェックサムを既存のSSHで安全に渡す手順が必要。現在のSSH接続元制限を維持する。[G2報告](20261205T103806Z-review-g2-remote-rust-preflight-helper-boundary-slot-1-attempt-01.md)

## Follow-up

R1の復旧待ちから同じ操作の結果を反映できるか、R7の通常起動で実プロセスが停止したか、G2の検証ツール供給と配布の実動作を確認する。今回はソース照合を行い、Git操作、VPSへの配布、サービス停止は実行していない。

## 変更Path

製品コードの変更なし。
