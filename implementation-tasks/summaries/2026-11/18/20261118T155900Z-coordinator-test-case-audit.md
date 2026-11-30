# AWOP テストケースの削除可否調査

- Worker `coordinator`
- Attempt 手動調査と読み取りレビュー
- Outcome `partial`
- Execution Repository `spec`
- Updated At `2026-11-18T15:59:00Z`

## 実行結果

5リポジトリの固定mainから、初回Aの504ファイルを含む798ファイルを調査対象にした。6,274項目のうち削除可39、統合後削除可59、残す484、未判定5,692。初回Aから削除可8、統合後削除可16を確認した。Protocolと仕様は全項目の判定を記録した。

## 変更Path

- [判定と検証結果](../../../../docs/audits/2026-11-18/test-case-audit.md)
- [ケース台帳](../../../../docs/audits/2026-11-18/test-case-decisions.tsv)

## 検証

- Protocolの型検査、実行262件と4件除外後の258件がすべて成功。仕様のデプロイ145件、ローカル24件、Migrationの除外比較33件がすべて成功。
- Control Planeは専用DBの接続先未設定で10ケースを隔離コピーから除去し、4件は設定不良の失敗を維持、6件は誤Skipで成功終了になった。
- RunnerのHeartbeatとCheckpointは20件が成功。重複1件を除く比較は19件が成功。Webの対象50件と削除可4件を除いた比較46件はすべて成功。

## Findings

既定のJSON入力が再現できない組み込み関数の書換え、合成データの固定値、別箇所で同じ動作を確認できるケースを削除可とした。Previewのブラウザ入口は実行できる手順を確認できなかった。報告の助言とCoordinatorの判定を監査文書に記録した。

## Follow-up

Control Plane、Runner、Webの未判定行と、実行時に展開される入力別の照合が残る。実コード、テスト、CIは編集していない。
