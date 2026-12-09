# AWOP-10-02 実行Summary

- Worker: Coordinator
- Attempt: Staging配布元の契約照合
- Outcome: partial
- Execution Repository: spec、protocol、web
- Updated At: 2026-12-06T16:29:56Z

## 実行結果

Stagingで確認済みの配布元は、Control Plane `7712161` がProtocol `b597a4c`、Web `b6fecf20` が `a716dbb` を参照する。この2版を固定コミットのアーカイブからビルドし、既存の適合試験を実行した。BrowserのJSON Schemaと共通Browserフィクスチャ22件は両コミットで同一だった。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- `verify-typescript.mts` で、共通入力35件とRunner／Browserの共有意味検証41件が一致した。`b597a4c` の生成validatorは既存の構造判定25件と一致した。アプリ側が判定を所有する6件は別枠。
- `b597a4c` のRust側で `established_runner_and_browser_fixtures` が通過した。対象ケースの失敗・スキップは0件。
- Web `b6fecf20` を隔離コピーに展開し、既存の検証用依存を再利用してProtocolだけ `b597a4c` でコンパイルした。Browser API Client、Project設定、依頼の影響分析・契約承認、Task作成権限のテスト81件が成功した。失敗・スキップは0件。

## Findings

- Webの配布元とControl Plane側の契約版を組み合わせて、既存のクライアント試験を通過した。試験はローカルのHTTP模擬応答を使用した。Stagingへの適用と署名済みRunnerでのTask受領は残る。
- 既存の混在試験のQueue待ちは起動・ウォームアップ条件が異なる。保存済みのControl PlaneとRunnerのCIログも、試験内容と実行機が異なるため比較条件がそろっていない。[性能の記録照合](../../../2026-12/06/20261206T162215Z-g1-measured-ci-and-queue-evidence-review-slot-1-attempt-01.md)

## Follow-up

- 配布版におけるProtocol固定先の再照合と、Stagingでの公開APIおよびRunnerの実機試験。
- 旧新を同一条件にそろえたQueue待ちとCI所要時間の計測。
