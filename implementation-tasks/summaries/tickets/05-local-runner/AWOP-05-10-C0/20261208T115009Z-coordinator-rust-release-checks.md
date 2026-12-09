# AWOP-05-10-C0 Rust Runnerの配布検証

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-08T11:50:09Z

## 実行結果

Runner 0.2.7の配布元 `5375901` を基準に、Releaseの版確認ステップから旧TypeScript全体の型検査と重複ビルドを外す差分を作った。unsigned bundleを組み立てる既存ステップで、Rust本体・Swift補助プログラム・TypeScript解析器をビルドする。

## 変更Path

- `.github/workflows/runner-release.yml`

## 検証

- 変更後の版確認をローカルで実行し成功。固定NodeアーカイブのSHA-256はRelease定義と一致した。
- Rust・SwiftのビルドとTypeScript解析器のコンパイルが成功。初回の組立は、隔離コピーで使った依存ディレクトリのシンボリックリンクが配布時の検査で拒否された。実ディレクトリに移し、同じビルド成果物を使って組立と `release:verify` を実行し成功した。
- 生成されたAppのCLIが `--help` を返し、同梱の解析器は合成TypeScriptからソースのノードを生成した。旧Runnerの `app/dist/src/runtime/main.js` は配布物に含まれなかった。

## Findings

- 解析器に必要なProtocolのTypeScript型定義は引き続き使用する。署名、公証、GitHub上のRelease実行は今回のローカル検証の範囲外。
- 既存のRunner CIは旧TypeScript本体をimportする試験を実行する。旧ソースの撤去には、そのCI試験の置換が残る。 [Runnerの照合記録](../../../2026-12/08/20261208T113851Z-review-g2-runner-retirement-pinned-027-slot-1-attempt-01.md)

## Follow-up

- G1受入後、関連するRunner変更と合わせて必須CIと配布の検査を確認する。
