# Staging 配布の復旧記録

- 担当は Coordinator、実行対象は spec の Staging 配布。2026-11-28 06:10 UTC 時点で Web の復旧が完了し、Control Plane は設定修正待ち。

## 実行結果

中央の配布コミット `6d7197e8` で、Web `b6fecf20` と Control Plane `c19e46df` の初回配布がビルド前の設定確認で失敗した。両サービスの設定ファイルは存在したが、所有者・グループが `root:root`、モードが `0600` で、各サービスから読み取れなかった。

## 変更と検証

利用者の承認を受け、Staging の `web.env` と `control-plane.env` の所有グループをそれぞれ `awop-web`、`awop-control-plane` に戻し、モードを `0640` にした。配布対象の awop-control-plane の `docs/dev/staging-services.md` に従い、各サービスユーザーが自分のファイルを読めることと、もう一方のファイルを読めないことを確認した。両配布を同じ対象コミットで再実行した。

- Web の Actions 実行 `46113990307` は試行 2 で配布工程とジョブが成功した。
- Control Plane の Actions 実行 `46114009183` は試行 2 で失敗した。配布記録の停止工程は `configuration`。事前検査の非秘密設定と Rust 配布時に使う設定を含めて 13 項目を照合し、`CREDENTIALS_DIRECTORY` の欠落と、残り 12 項目の一致を確認した。ビルド、DB 更新、サービス切替には進んでいない。

## 残作業

配布対象の `deployment/staging/env/control-plane.env.example` に従って、Staging Control Plane の非秘密設定に認証情報ディレクトリの指定を追加し、再配布を検証する。設定内容の変更は利用者の回答待ち。
