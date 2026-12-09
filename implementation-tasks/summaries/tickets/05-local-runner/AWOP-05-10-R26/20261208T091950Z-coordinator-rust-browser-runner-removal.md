# AWOP-05-10-R26 BrowserからのRunner登録解除

- Task: AWOP-05-10-R26
- Worker: Coordinator
- Attempt: G2の旧実DBテストとの照合
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:19:50Z

## 実行結果

`f9c1ecf` の既存の認証付きHTTPに対し、未認証、別Origin、他人と不存在のRunnerを拒否し、保存状態を維持する試験を追加した。同じ所有者の解除が重複し、Runnerの接続と競合しても、対象の2 Projectの連携と資格情報および接続が失効した。別のRunnerは維持され、対象は個人・Projectの設定一覧から消えた。最後の連携更新で失敗した場合は全体が巻き戻った。

再認証との競合でも、削除したRunner IDに有効な資格情報と接続は残らなかった。新規登録は別のIDを発行した。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`
- `.github/workflows/ci.yml`

## 検証

- 一時PostgreSQL内の専用DBで、Browserの追加2試験が成功。CI候補はこの2件を既存のRust DBジョブに接続する。

## Findings

- 旧 `runner-registration-removal.test.ts` にはBrowser認証を通した解除の保証がある。従来のRust実DB試験は主にRunner自身の失効を検査していたため、Browser入口の保証を追加した。[旧試験とRustの照合](../../../2026-12/08/20261208T085218Z-review-g2-browser-runner-revocation-f9c1ecf-slot-1-attempt-01.md)
- `finding-1` のJev修正要否は再評価で `NO_FIX`。確信度と要件確認の助言はともに閾値未満。Coordinatorは旧試験と対象2件の成功から、製品処理の変更は不要で、回帰試験を引き継ぐ必要があると判断した。次は統合候補で必須CIの実行を確認する。

## Follow-up

- 今回の追加条件を他のRust実DB試験とまとめてCIで確認する。旧ゲートは現段階で維持している。
