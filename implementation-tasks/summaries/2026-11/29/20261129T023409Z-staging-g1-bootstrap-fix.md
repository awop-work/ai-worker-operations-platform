# Stagingの受付停止に対応する先行配布

Coordinatorがspecの `6d7197e8` を基点とするローカルブランチ `fix/staging-g1-bootstrap-health` で、[配布試行5](./20261129T021832Z-staging-control-plane-redeploy.md)と[資格情報の診断](./20261129T020142Z-staging-control-plane-health.md)に対応した。

Stagingの手動配布対象 `g1-a` は、Control Planeの `c19e46df` に含まれるTypeScript互換版をビルドする。通常のControl Plane配布はRust版をビルドし、Rust版が稼働する環境ではG1-Aの先行配布を停止する。Control Planeの起動時はsystemdが用意した資格情報ディレクトリを優先する。StagingからProductionへの昇格で同じunitの照合が必要なため、両環境のunitテンプレートに同じ修正を適用した。

配布設定の検査、ワークフローのシェル構文検査、配布テスト127件が成功した。再度のG1-A配布が稼働中のRust版を置き換えないことも、配布の入口から個別に確認した。互換版をmacOS上で固定Protocol `529b0604` とlockfileに合う依存でビルドし、ヘルスチェックとLease照会のルート生成を確認した。ビルド済みのヘルスチェックは、受付中にはHTTP 200を、受付停止ファイルがある場合にはHTTP 200と `X-AWOP-Admission: held` を返した。

確認はローカルまで。VPS上のsystemdによる資格情報の読み込みと実サービスの動作は、修正を反映したG1-Aの配布で確認する。コミット、push、デプロイは行っていない。
