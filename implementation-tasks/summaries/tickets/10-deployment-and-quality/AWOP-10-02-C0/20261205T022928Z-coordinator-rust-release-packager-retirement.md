# AWOP-10-02-C0 旧Control Planeパッケージャーの撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-05T02:29:28Z

## 実行結果

旧TypeScriptのControl Planeパッケージャーを撤去した。既存の配布試験で使う引数型を試験ファイル内に移した。中央の配布Actionと試験は同じRust CLIを呼び、引数の値と順序を保つ。

## 変更Path

- `scripts/deployment/control-plane-rust-release.ts` を削除。
- `scripts/deployment/clean-deploy.test.ts` の型参照を更新。

## 検証

- 配布試験のTypeScript型検査、`npm run check:deployment`、`git diff --check` が成功。
- Rust CLIを使うControl Plane梱包のローカル試験1件が成功。合成ホストで、配布構成と不一致時の拒否を確認した。
- Workerの配布試験全体は途中で終了した。Coordinatorは今回の変更を通る試験を個別に実行した。GitHub Actionsと実VPSの配布は未検証。

## Findings

- `spec@1b4d7967` の中央ワークフローは `scripts/awop-ops resolve-notified-target` を呼ぶ。Control Planeの梱包は `.github/actions/build-rust-control-plane/action.yml` がRust CLIへ渡す。旧ファイルへの参照は撤去前の試験の型だけだった。
- WebとControl Planeの現行作業ツリーでStaging通知ジョブが廃止済みであることを確認した。中央のStaging配布は通知元とSHAを必須とし、アプリの `develop` に含まれる指定コミットを使う。手動通知と自動通知で同じ入力を使える既存の設定はユーザーの指示どおり。

## Follow-up

- 中央配布のNode bootstrap、Runner配布のnpm経路、旧Protocol比較器とControl PlaneのTS実DB試験は、現行の利用元とRust側の試験が明確になった範囲ごとに扱う。
