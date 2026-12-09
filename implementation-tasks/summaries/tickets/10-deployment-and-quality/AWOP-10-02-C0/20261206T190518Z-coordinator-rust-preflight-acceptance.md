# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: Rustの配布前検査をローカルで受入
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-06T19:05:18Z

## 実行結果

Stagingと本番のControl Plane配布で、対象Commitから先にLinux amd64の `awop-db` を作り、既存のSSHを通じて事前検査に渡す差分を確認した。VPS側はマニフェストとバイナリのSHA-256を照合し、サービスユーザーでRustの読み取り専用計画を取得する。計画の移行名・SHA-256がマニフェストの末尾と一致した場合だけ事前検査を成功として記録する。本体のBuildとDBへの適用は事前検査の後に行う。

Worker報告の後に、アップロード時のバイナリを所有者だけが読めるモードに変更した。VPSで照合後、バイナリとマニフェストをControl Planeのサービスグループに共有する。本体を梱包する工程からは、先行工程でしか使わないProtocol取得用の資格情報を外した。

## 変更Path

- `.github/workflows/deploy-staging.yml`
- `.github/workflows/deploy-production.yml`
- `deployment/staging/preflight.sh`
- `deployment/staging/remote-preflight.sh`
- `deployment/production/preflight.sh`
- `deployment/production/remote-preflight.sh`
- `scripts/deployment/clean-deploy.test.ts`
- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- [Worker報告](20261206T190238Z-slot-1-attempt-01.md)の配布テストは125件成功。Coordinatorは修正後に該当7件を再実行し、両環境の実行権限、改変・欠落・計画不一致時の停止を確認した。
- `npm run check:deployment`、変更したShellの `bash -n`、WorkflowとComposite ActionのYAML構文、`git diff --check` は成功。
- [Control PlaneのCLI試験](20261206T184208Z-coordinator-rust-migration-preflight-cli.md)で、実PostgreSQLの8ケース、不正なマニフェスト7ケース、Linux amd64ビルドを確認した。

## Findings

- 今回の受入は、配布手順と読み取り専用CLIのローカル検証を対象とする。Staging VPSでの配布を実施した記録はない。

## Follow-up

- 対応するControl Planeと中央の候補をStagingの配布手順に反映し、実行識別とハッシュを照合する。事前検査、サービス切替、起動確認まで通った後にG2の残る撤去と完了条件を確認する。
