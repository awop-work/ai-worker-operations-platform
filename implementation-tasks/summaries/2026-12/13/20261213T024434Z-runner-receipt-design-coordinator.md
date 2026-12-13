# 第2リリースのRunner登録、チケット受領、削除保留、DB保存結果

- Worker  coordinator
- Attempt  手動記録 (20261213T024434Z)
- Outcome  completed
- Execution Repository  spec
- Updated At  2026-12-13T02:44:34Z

## 実行結果

基準版 b707d095 から docs/runner-receipt-design の専用作業ツリーを作り、WebでのRunner命名・改名・置き換え、担当者変更と受領のAPI分離、Projectを開いた後の削除保留表示、DB保存結果の3分類を反映した。未割当と担当済みの受領は同じAPIでRunner IDを指定し、自己割当が必要な場合も一度に確定する。

## 変更Path

- requirements/ の02・05・06・09・12・13・17と目次。更新前の7件は requirements/versions/v2/ に保管した。
- basic-design/ と detailed-design/ の ui、api、database、sequence。Markdown、図6枚、HTMLとPDF各5冊。

## 検証

- 要件IDとMarkdownのローカル参照2,249件、旧版の本文とリンク先の対応、git diff --check、一時ツールの型検査に合格した。
- HTMLの表示幅・検索・図の拡大・リンクを確認した。更新したPDF全210ページの描画と内部リンク729件を検査し、本文を変更した29ページを目視確認した。
- awop-ops のローカル origin/main (c3c408f) と同じ内容の作業ツリーで npm run check:decision-mapping、check:open-decisions、check:traceability を実行した。3件とも失敗し、基準版と変更後で出力が一致した。

## Findings

既存のA-25とB-09の対応、AC-23のテストケース件数などに不整合がある。HTTPステータスとコード名は設計案として区別した。照合版のProtocolと物理テーブル定義は維持した。

## Follow-up

受領専用APIのパス・形式とエラーコードの確定、Protocolと実装への適用は別作業。今回の対象は文書のみ。コミット、Push、PR作成は行っていない。
