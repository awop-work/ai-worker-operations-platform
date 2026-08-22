# AWOP-13-07: 検証、監査、容量、復旧、保持条件の決定

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.2、7.6、`requirements/09-interface-and-artifacts.md` 16.1〜16.4、`requirements/10-deployment-and-quality.md` 17.1、18.1〜18.5、`requirements/13-decisions.md` B-04、B-07、B-08
- 対応AC：AC-02、AC-08、AC-10、AC-17、AC-21、20.1
- 依存：AWOP-13-02

## 目的

品質、運用、データ管理で実装判断に必要な測定可能条件を、承認者と合意する。

## 対象

- [x] VerifierとEvaluatorのTimeout、異常終了、再試行上限後の状態を決める
- [x] Audit Eventの共通項目、閲覧権限、対象Event、保持条件を決める
- [x] 同時利用数、MapとArtifact量、応答時間などの容量条件を決める
- [x] BackupのRPO、RTO、頻度、保持世代、整合点、検証方法を決める
- [x] Request、Evidence、Audit、Runner metadata、Backupを含む保持と削除範囲を決める

## 対象外

- 承認前の数値確定
- 監視、Backup、保持処理の実装

## 受け入れ条件

- [x] 各条件に測定方法、合否、決定者が記録される
- [x] 容量と復旧条件がRelease Readinessから参照できる
- [x] データ種別ごとの保存場所、保持、削除、暗号化要否が確認できる

## 検証

- [x] 要件とACのCoverage確認
- [x] 運用担当、Security担当、Product責任者によるReview
- [x] 未決定値と矛盾の検査

## 実装メモ

値は承認者が決める。現在の2GB VPS候補に合わせて合否条件を弱めず、条件を満たせない場合はScopeまたは環境の判断へ戻す。
