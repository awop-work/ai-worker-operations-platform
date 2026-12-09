# Rust移行後の未コミット差分の整理とPR反映

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T07:09:03Z

## 実行結果

現行の統合先を基準に、未コミット差分から有効な変更を選んでPRを作成した。各PRで対象コミットとCI実行のSHAを照合し、必須ジョブの成功後にマージした。

| PR | 取り込み先 | マージCommit | 確認結果 |
| --- | --- | --- | --- |
| [spec #270](https://github.com/awop-work/ai-worker-operations-platform/pull/270) | `main` | `51b18b3ecb34` | CI成功、マージ済み |
| [control-plane #185](https://github.com/awop-work/awop-control-plane/pull/185) | `develop` | `8693a80607de` | CI成功、マージ済み |
| [runner #77](https://github.com/awop-work/awop-runner/pull/77) | `main` | `827d0722246b` | CI成功、マージ済み |
| [web #59](https://github.com/awop-work/awop-web/pull/59) | `develop` | `21ff99d992cc` | CI成功、マージ済み |

## 変更Path

中央、Control Plane、Runner、Webの Markdown 25ファイルと、Control Planeの `crates/awop-control-plane/contracts/operations.json`。中央にはRust移行の受入結果も追記した。

## 検証

- PR作成前に `git diff --check` と文書リンクを照合した。Control PlaneはCargoで固定したProtocolの17ファイルすべてについてSHA-256の一致を確認した。
- GitHubのCIとマージ結果を最終照合した。Control Planeはハッシュ修正を追加したコミットの実DB・合成Demoを含む必須CIを採用した。

## Findings

- Protocolの未コミット差分は反映済み。ほかの作業ツリーも大半が取り込み済みか、旧版の起動・配布・テスト構成に戻す差分だった。分離したチェックアウトへ必要な差分だけを反映し、元の作業ツリーを保全した。

## Follow-up

- なし。
