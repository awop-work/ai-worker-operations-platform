# Linuxからの直接配布に必要な条件

- Worker: Coordinator
- Attempt: `ca37f9e6-4a61-4eb6-bd37-d6ff3dbdddf5` のレビューと補足確認
- Outcome: partial
- Execution Repository: spec、control-plane
- Updated At: 2026-12-05T11:48:00Z

## 実行結果

現行のStaging・本番配布はself-hosted RunnerのDockerでLinux amd64向けにビルドし、同じジョブからVPSへ直接転送する。GitHub Actionsの成果物ストレージは使っていない。通知元、SHA、SSHホスト鍵、配布前検査はLinux Runnerへ移す場合にも維持できる。[読み取りレビュー](20261205T114347Z-review-g2-deploy-linux-runner-boundary-slot-1-attempt-01.md)

## 変更Path

- なし。

## 検証

- `.github/workflows/deploy-staging.yml@028056eb` と `.github/workflows/deploy-production.yml@53706be1` のジョブ、ビルド、転送の順序を確認した。
- レビューの読取範囲に入っていなかった複合Actionを確認した。`.github/actions/build-rust-control-plane/action.yml@b81e2d64` は対象版のRustをDebian Bookwormイメージから選び、固定依存の取得後にネットワークを止めてビルドする。同一入力を2回梱包し、アーカイブが一致してから検査・転送する。
- Control Planeの `awop-package-release.rs@bcb45c58` はLinux amd64のELFとControl Planeのルート一覧、GNU tarによる再現可能なアーカイブを確認する。VPSの共有ライブラリ互換はこの検査では確定しない。
- 保管済みの2026-11-26の検証用Linux版を `llvm-objdump -p` で調べた。`awop-control-plane`（SHA-256 `632db781f1fa`）と `awop-db`（SHA-256 `bd0c0fb04fe2`）はいずれもGLIBC 2.34までのシンボル、`libgcc_s.so.1`、`libc.so.6`、`ld-linux-x86-64.so.2` を要求する。Control Plane本体は `libm.so.6` も要求する。この旧版の測定を、新しいLinux Runnerで作るバイナリとの比較に使える。

## Follow-up

- GitHub ActionsのLinux Runnerから直接配布する場合は、当該RunnerがTCP/22の許可済み送信元であること、ビルド済みバイナリがVPS上で起動できることを確認する。現行の許可元の条件は `deployment/staging/README.md@498d78c2` 160行に記載されている。
- 配布元Runner、VPS設定、GitHub Actionsは変更していない。実際の接続とLinux上のビルドは未検証。
