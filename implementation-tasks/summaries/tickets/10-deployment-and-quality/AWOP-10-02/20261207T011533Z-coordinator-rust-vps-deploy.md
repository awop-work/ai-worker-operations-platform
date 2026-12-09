# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `rust-vps-deploy`
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-07T01:15:33Z

## 実行結果

通常のRust Control Plane配布では、VPSへNode.jsを転送せずに配布を実行できるようにした。成果物と検査記録の照合、展開前後の確認、移行直前の計画確認、配布結果の記録と復旧先の照合をRustに移した。中央PR #266をCI成功後に `39ecf410` へマージした。

## 変更Path

- `deployment/{staging,production}/{deploy,remote-deploy}.sh`
- `.github/workflows/deploy-{staging,production}.yml`
- `tools/awop-ops/src/{main,recovery,release}.rs`、`scripts/deployment/clean-deploy.test.ts`

## 検証

- Rust運用CLIのテスト26件が成功。配布設定、Bash構文、差分検査も成功した。
- Linux CIの配布全体試験が成功。初回の4件は、本番Webの転送分岐と既存診断文を修正した後、同じ4件をローカルでも再実行して成功した。
- 模擬VPSでStagingと本番向けの通常Rust配布がNode.jsを転送しないこと、古い検査記録、変更された検証バイナリ、適用順序の不一致と失敗時の保護を確認した。

## Findings

- 配布が保存するJSON、マイグレーションとサービスの切替手順、Webおよび旧配布記録の読み取り条件は既存どおり。
- 実VPSへの反映は後続のG1・G2通し試験。配布を作る側ではRust用の旧Node.js同梱手順が残っている。

## Follow-up

- Control PlaneのCI完了後に、同じStaging配布で新しいControl PlaneとVPS側ツールを確認する。
