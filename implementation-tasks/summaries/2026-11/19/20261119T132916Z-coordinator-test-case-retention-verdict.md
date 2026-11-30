# AWOP 初回B〜Fの残存テストの削除判定

- Worker coordinator
- Attempt マージ後のケース別照合
- Outcome completed
- Execution Repository spec
- Updated At 2026-11-19T13:29:16Z

## 実行結果

[テスト整理のマージ](20261119T084850Z-coordinator-merge-test-cleanup-and-import-fixes.md)後、初回B〜Fに分類されたファイルに残る1,403項目を判定した。`残すべき` は1,346件、`削除してよい` は57件。判定と理由、参照先を[ケース別台帳](../../../../docs/audits/2026-11-18/test-case-retention-after-cleanup.tsv)へ記録した。

| 初回分類 | 残すべき | 削除してよい | 合計 |
|---|---:|---:|---:|
| B | 149 | 1 | 150 |
| C | 66 | 1 | 67 |
| D | 587 | 8 | 595 |
| E | 544 | 34 | 578 |
| F | 0 | 13 | 13 |
| **合計** | **1,346** | **57** | **1,403** |

削除してよい57件は、Control Planeの旧経路23件、共通CIと重複するDB設定確認20件、本番起動テストと重複する構成確認1件、Webの旧Preview13件。Runner 248件、Web 61件、Spec 103件、Control Plane 934件は残すべきと判定した。Protocolに対象項目はなかった。

## 変更Path

- `docs/audits/2026-11-18/test-case-retention-after-cleanup.tsv`

## 検証

- 削除済み1,053宣言と残存Nodeテストの名称、登録順、本体を、マージ後の作業ツリーと照合した。残存ケースについては[前回台帳](../../../../docs/audits/2026-11-18/test-case-decisions-current.tsv)と[再判定](../../../../docs/audits/2026-11-18/test-case-immediate-deletion.tsv)の個別根拠を現行宣言へ対応付けた。追加の調査で判定を変えた57件には現行の根拠を記載した。
- Control Planeの共通DBゲートを模擬TAPで確認し、部分スキップと空の報告が失敗することを検証した。既定のC2構成を本番起動経由で確認する既存テストは1件実行し、成功した。
- 対象1,403件に重複や判定・根拠の欠落がないことを確認した。各テストを実行して検出力を比較する全件の再検証は行っていない。

## Findings

- Webの旧Previewは `dist/preview/tests/preview/server.js` を起動するが、現行のnpm scripts、CI、READMEにその生成・起動手順が見当たらない。手動ブラウザ13項目は同じ旧Previewの入口に依存する。
- Control PlaneのDB設定確認20件は、当該ファイルが共通DBゲートに登録され、接続先の事前確認とスキップ検出がすでにある範囲を削除可とした。製品動作を検証する同ファイルのDBケースは保持判定。
- テストの単独実行や手動入口が未確認でも、稼働中の機能に対する固有の検証という既存の根拠が有効なら保持判定とした。

## Follow-up

今回の依頼範囲はケース別判定。削除判定をコードへ適用する作業は未実施。
