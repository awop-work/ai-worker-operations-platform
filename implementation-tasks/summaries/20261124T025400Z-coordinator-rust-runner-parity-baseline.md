# Runner R3 の独立検証と R4〜R8 の比較基準

- Worker: Coordinator
- Attempt: ローカル独立検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T02:54:00Z

## 実行結果

Runner `84ab9b88`、Protocol `a716dbb4` を基準にした。R3 では実行枠と受信、Claim、接続先の決定、環境・パスの境界、VM Host のメッセージ処理を受け入れた。対象コンポーネントは合成入力または一時プロセスで確認した。

## 変更Path

- 独立検証の比較用 Rust fixture は共通基盤の作業領域に保存した。Runner の製品ファイルは変更していない。

## 検証

- 同一の Journal に保存された通常 Task と Workflow を再生できる。Workflow の検証がなければ受信時に拒否される。[実行枠・受信](20261124T022252Z-rust-r3-runner-execution-slots-slot-1-attempt-04.md)
- Claim の原文とダイジェスト、Session と世代の照合を、旧版54件と Rust の検証済み入力で確認した。[Claim](20261124T023423Z-rust-r3-runner-task-claim-slot-1-attempt-02.md)
- 解決済みアドレス一式を requester に渡し、拒否対象が混在すると呼び出さない。[接続先の決定](20261124T023553Z-rust-r3-runner-egress-connection-slot-1-attempt-02.md)
- 環境変数・パス・資源証拠の拒否条件は旧版15件と Rust の比較が通過した。[境界](20261124T023910Z-rust-r3-runner-security-boundaries-slot-1-attempt-05.md)
- VM Host の旧版11件と Rust の分割フレーム、診断上限、識別子、途中不正の扱いを照合した。[VM Host メッセージ処理](20261124T024526Z-rust-r3-runner-vm-host-protocol-slot-2-attempt-03.md)
- Task 結果送信は旧版146件と Rust の順序・ダイジェスト・再送・古い Session・未承認の追加証拠・追加証拠付き送信を独立比較した。Worker の再検証を受入条件とした。
- R4 の Worktree・Git・Finalizer・Cancel／復旧121件、R5 の CLI・会話46件、R6 の検査・診断78件、R7 の解析・登録・再送49件、R8 の導入・更新・配布53件が旧版で通過した。Rust への移植後は対応する経路を個別に照合する。

## Findings

- 実行枠の Rust 候補で、所有済みの子が生きたままエラーを返すと次の実行を開始できることを再現した。合成子は検証内で停止・回収した。現行の単一実行を維持するよう差し戻した。[初回修正の報告](20261124T024601Z-rust-r3-runner-execution-lifecycle-slot-1-attempt-02.md)
- 資源プローブでは、期限後の停止失敗と観測失敗の理由が統合されていた。旧版の各理由を保持するよう差し戻した。[資源プローブ](20261124T024706Z-rust-r3-runner-resource-probe-slot-2-attempt-01.md)
- VM Host の起動・停止・回収は、旧版と同じ3本の出力を所有する処理の後に受け入れる。VM、実 Runner、配布環境の操作は検証範囲外。
