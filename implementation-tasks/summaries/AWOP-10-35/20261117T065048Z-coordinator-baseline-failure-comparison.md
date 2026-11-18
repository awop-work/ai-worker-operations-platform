# Baseline入力の失敗経路比較

- Worker: coordinator
- Outcome: candidate comparison completed; application pending
- Execution Repository: control-plane
- Updated At: 2026-11-17T06:50:48Z

## 確認結果

- 現行版と修正案の公開入力処理をそれぞれ実行し、Draftの入力不正・Project拒否・不変条件違反と、Analysis Bindingの入力不正・Project拒否・状態競合・不変条件違反・利用不可の計8経路を比較した。すべてでErrorの分類コード、message、cause、nameと組み込みErrorの型が一致した。
- 候補の実DB検証に使った既存のBaseline Draft統合テストは30件成功し、4件のPostgreSQL専用ケースを含めskipは0だった。残るケースには不正・別Project入力時の保存禁止と、監査失敗時のロールバック確認がある。これらの一部はテスト内のトランザクション模擬であり、すべてが実DBケースではない。
- 比較用TypeScriptは型検査を通過した。現行版と候補版のソース識別子、32件の単体テスト、1,024通りの監査入力比較と30件の統合テストは `20261117T064658Z-coordinator-baseline-input-candidate.md` に記録した。
- 製品Repositoryへの反映と正式受入は未完了。
