# Change Set Draft入力検証の調査

- Worker: Coordinator、独立レビュー
- Outcome: partial（調査のみ、入力検証の修正は未着手）
- Execution Repository: Control Plane
- Updated At: 2026-11-05T18:00:00Z

## 実行結果

Draftのpayload、message、ingress正規化と直接利用元を確認した。入力の種別によって既存の失敗codeとfieldが異なり、外部Protocolの予期しない例外をそのまま伝える入口と、固定の失敗に変換する入口がある。結果型への移行時はそれぞれの順序と分類を維持する必要がある。

保存済みDraftの読み直しでは、承認用readerと適用用repositoryが失敗をそれぞれ別の安全なエラーへ変換する。WorkflowのImpact受入はSerializable transaction内にあり、Draft・Evidenceや先行Impactの書き込み後に失敗したときは例外で取り消す必要がある。既存の実DBテストは不正なImpactの拒否と正常保存を確認するが、保存後の失敗と取消しを直接証明していない。2件のImpactを用意して2件目のEvidence作成またはbindingで失敗させ、最初の書込みまで到達したうえで両Impact、Draft、EvidenceとResultの取消しを検査する案を整理した。

独立レビューの指定範囲外だったテスト側の直接利用箇所も追加検索で確認した。既存の実DBテストはMap適用のrollbackを含むが、Draft保存直後や複数Impactの途中失敗を直接検証するかは未確認。

## 検証

- 現行コードを隔離compileし、Draft関連unit 11件が成功。
- in-memory repositoryを使うSupervisor Impactの8ケースが成功。
- 実DB、実プロセス、ブラウザは未実施。

## Follow-up

- 直接利用元とテストを含めて期待される入力失敗を結果型へ移行する。
- 書き込み後の失敗が既存DBテストで検出されるか確認し、不足時は対象ケースを追加して最後に検証する。
