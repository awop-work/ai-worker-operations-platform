# 基本設計書のチケット状態遷移図を整理

- Worker `coordinator`
- Attempt 手動記録（20261212T152139Z）
- Outcome `completed`（図の修正）
- Execution Repository `spec`
- Updated At 2026-12-12T15:21:39Z

## 実行結果

受領から完了までの流れを左から右へ並べた。修正の経路を上、待機と再開の経路を下に分け、矢印からラベルを離した。待機への遷移は下向きの実線、作業中へ戻る遷移は破線で示した。状態の意味と遷移条件は変更していない。

## 変更Path

[第4章](../../../../basic-design/04-workflow.md#チケットの状態と待機理由)から[状態遷移図](../../../../basic-design/diagrams/04-ticket-states.svg)を参照し、[HTML版](../../../../basic-design/awop-basic-design-release-2.html)と[PDF版](../../../../basic-design/awop-basic-design-release-2.pdf)に同じ図を埋め込んだ。

## 検証

- 7本の矢印それぞれの始点と終点を照合した。通常表示とモバイル拡大表示で、矢印の交差と文字への重なりはなかった。
- PDF全32ページの描画を比較し、10ページ目だけが変わったことを確認した。PDF内のリンク86件と、基本設計書や案内のMarkdown内のリンク265件を検査した。
- HTMLの目次、検索、図の拡大、印刷レイアウトと差分の空白検査を確認した。

## Findings

対象図に重なりや欠けは残っていない。

## Follow-up

なし。
