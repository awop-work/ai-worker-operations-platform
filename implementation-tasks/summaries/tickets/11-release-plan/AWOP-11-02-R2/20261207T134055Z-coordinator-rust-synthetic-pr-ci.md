# AWOP-11-02-R2 実行Summary

- Worker: `coordinator`
- Attempt: 同一リポジトリPRへのRust合成初期解析の接続
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-07T13:40:55Z

## 実行結果

同じControl Planeリポジトリ内の通常PRと明示入力のある手動実行で、既存の実Runnerを使った合成回帰を動かす。既存checkはRust jobと合成回帰の両方の成功を確認する。候補 `c5d712eb73d789c52193c0cfa4c9fe3f181c7cd6` を[下書きPR #180](https://github.com/awop-work/awop-control-plane/pull/180)に登録した。ベースはPR #179の `38a5020`。

## 変更Path

- control-planeの `.github/workflows/ci.yml`、`.github/actions/run-rust-synthetic-demo/action.yml`。
- specの `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- [Worker報告](./20261207T124826Z-slot-1-attempt-04.md)を確認した。分離済みの候補ではイベント条件を既存checkと各ステップで共有し、固定Runner `ac3e22e8`、旧Critical database gates、90分のジョブ上限を保持した。
- YAML、Bash構文、固定Runner参照、既存DBジョブとの差分を確認した。checkのシェルを直接実行し、合成の成功出力がない場合、失敗、取消、未知のフラグ値が成功にならないことを含む7条件が通った。GitHubの文脈の利用箇所を仕様と照合した。[GitHub Actionsの文脈](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts)
- Control PlaneとRunnerはいずれもprivate。Control Planeのfork向けActions実行、Secretsの提供、書込みTokenの提供が無効であることをAPIで確認した。設定や認証情報の変更はなし。
- 追加テストを含む `a9773e6` の[手動CI](https://github.com/awop-work/awop-control-plane/actions/runs/47822116539)が成功した。`c5d712e` の[通常PR CI](https://github.com/awop-work/awop-control-plane/actions/runs/47832248446)は固定Runnerの取得に成功し、Rust検証を実行中。

## Findings

- developの必須チェック設定を読むAPIは、現在のGitHubプランでは403を返した。今回の確認は既存のワークフロー内のcheckで実施する。リポジトリ保護ルールの新設は行っていない。

## Follow-up

- PR #180の同じ候補で合成初期解析、Rust DB契約、check、旧DBゲートの終了を確認する。既存の旧回帰の撤去とPR受入はその結果に基づいて判断する。
