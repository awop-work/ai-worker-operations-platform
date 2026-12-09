# AWOP-05-10-C0 Runner 0.2.2の公証と更新

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-06T01:01:29Z

## 実行結果

Runner PR #70の `3f7d6666217a3683dcd56419f53f4327308401bd` からmacOS arm64の0.2.2を組み立てた。既存のDeveloper IDでAppとDMGを署名し、Apple公証の受理とチケットの付与を確認した。このMacの既存インストールを更新し、Runner IDと登録ファイルの内容が更新前後で一致した。更新直後は一時停止。

## 変更Path

- `crates/awop-runner-release/src/verify.rs` と `crates/awop-runner/src/config.rs`。配布物のProtocolリビジョンと実際に組み込んだCargo依存を照合する。
- `.github/workflows/ci.yml` の後続コミット `4e3f2f7461499400b7b70e92ef7d76741016d799` はCIの単体試験を直列化した。配布物の入力は同一。

## 検証

- Rust配布物の組み立て、未署名段階の検証、AppとDMGの署名・公証・チケット検証、インストール後のAppとFinder上のAppの一致を確認。
- 同一コードに対するGitHub ActionsのRustワークスペース検証は通過した。後続単体試験でSwiftのコンパイルを含む時間切れが発生し、直列化後の全CIを再実行中。
- 配布用DMGはこのMacで保管した。

## Findings

0.2.1の既存インストールと登録を保った状態で、0.2.2の署名済みAppへの更新が成立した。Stagingアプリケーションの受入は配布と通常タスクの検証を経て判定する。

## Follow-up

Runner PRのCI完了と、Stagingの新しいControl Planeで通常タスクの受領、Lease、再接続、結果返送を確認する。
