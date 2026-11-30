# Staging VPSのDB初期化とRust Control Planeへの切替

2026年11月29日（UTC）。利用者の指示で、Stagingのデータベースを新しく作り直した。旧DBは `awop_staging_before_rust_20261130` としてVPS内に保持し、接続を無効にした。新しい `awop_staging` は旧DBと同じ所有者・アクセス権・照合順序を持つ。Rust版の移行SQLを80件適用し、履歴とチェックサムの一致、処理残件8項目がすべて0であることを確認した。旧ユーザー、プロジェクト、Runner登録、会話の行は新DBに移していない。[切替前の検査](20261129T150106Z-staging-rust-cutover-drain.md)

Control Planeのコミット `c19e46df` をLinux amd64向けにビルドし、VPSの実行先をRust版へ切り替えた。初回配布は起動後のヘルスチェックで失敗した。Stagingに設定された4種類のHMAC鍵束はいずれも有効なJSONだったが、Rustの資格情報読み取り処理が整形用の改行を拒否していた。[初回の配布](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46278507738)

鍵束の元ファイルをVPS内のroot専用領域に退避し、内容・バージョン・所有権・アクセス権を保ったまま4ファイルの空白だけを正規化した。Rust版を再起動し、systemdの主プロセスが配布先の `bin/awop-control-plane` であること、DB履歴、VPS内HTTPおよびHTTPSの200応答を確認して受付を再開した。JSON鍵束だけに整形用空白を許可する修正を提出し、通常のRustテスト、合成鍵束の回帰試験、整形・差分チェックが通過した。[Control Plane PR #173](https://github.com/awop-work/awop-control-plane/pull/173)

修正はGitHubの `check`、`Rust Control Plane contracts`、`Critical database gates` を通過した。16:12 UTCに `develop` の `f72d5ef1` に取り込み、既存のマージ通知からStaging配布を開始した。[CI結果](https://github.com/awop-work/awop-control-plane/actions/runs/46281185790)・[修正版の配布](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46282700201)

16:28 UTC、VPSへの配布ステップが成功した。稼働リリースは `control-plane-f72d5ef1bf27-17ddfd29fbc4a705`。VPS側の配布記録は成功、ランタイムはRust、DB履歴は最新だった。その後に4個の鍵束を元のバイト列に戻し、受付停止・排出確認を経てサービスを再起動した。systemdの主プロセスは修正版のRustバイナリを実行している。VPS内HTTPとHTTPSの両方で200応答を確認し、受付を再開した。確認用に作成した鍵束の退避コピーは削除し、旧DBは接続不可のまま保持した。

GitHub Actionsでは、配布後のProduction昇格用Artifact保存がストレージ上限に達して失敗した。このためワークフロー全体の表示は失敗で、この実行からの昇格用Artifactは未保存。Stagingへの配布ステップとVPSの稼働確認は成功している。[配布と保存のステップ結果](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46282700201/job/141409422735)
