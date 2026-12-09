# AWOP-10-02-C0 Rustの配布前マニフェスト検査

- Worker: coordinator
- Attempt: 改訂3の受け入れ
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T07:17:24Z

## 実行結果

Stagingと本番のControl Plane配布ジョブが、SSH接続前に共通のRust CLIで成果物とマニフェストを検査する。旧Nodeの検査と同じく、スキーマ版は数値として照合する。 [改訂2の実装報告](20261205T070554Z-slot-1-attempt-02.md) [改訂3の修正報告](20261205T071453Z-slot-1-attempt-03.md)

## 変更Path

- `tools/awop-ops/src/main.rs`
- `tools/awop-ops/src/release.rs`
- `deployment/staging/deploy.sh`
- `deployment/production/deploy.sh`
- `scripts/deployment/clean-deploy.test.ts`

## 検証

- 改訂2の模擬配布は、両環境で変更されたマニフェストをSSH接続前に拒否した。Rustの対象3件、配布テストの型検査、両シェルの構文検査も成功した。
- 改訂3は数値判定を直し、既存のRustテスト1件を拡張して両環境を確認した。
- 修正後の実CLI（`release.rs`、`1b7aa544`）と旧Node処理を、同じ合成成果物で比較した。両環境で各10件が一致した。数値の `3`、`3.0`、`3e0` を受理し、文字列、値が異なる数値、null、真偽値、配列、オブジェクトを拒否した。成功時の識別子とSHA-256、拒否時に出力しないことを照合した。
- `git diff --check` は成功した。

## Findings

- 最初のRust実装は整数表記だけを受け付けた。両環境の旧入力と差が出たため改訂2を差し戻し、改訂3の比較結果を確認して受け入れた。

## Follow-up

VPSでの展開前検査と実配布は未検証。
