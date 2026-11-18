# cp-remaining-persistence-decisions-review 実行Summary

- Task: cp-remaining-persistence-decisions-review
- Worker: slot-2
- Attempt: f17113a1-2df9-448a-bce4-a28d72636333
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-28T12:55:46.480Z

## 実行結果

指定された4ファイルの混在条件を読み取り専用で確認した。独立した判断を同じ条件式に含む箇所には、既存の拒否結果と評価順を保つ小さな分離を提案する。呼び出し元と一部の永続化・認可処理は指定範囲外のため、経路全体の妥当性は未確認。

## 変更Path

- なし

## 検証

- shasum -a 256 <指定された4ファイル>: 4ファイルとも契約に指定されたSHA-256と一致。
- 指定範囲のソース、要件、テストを読み取り: テスト、DB、外部サービスへの接続は実行していない。

## Findings

- 報告（未検証）: 観察・提案: src/control-server/persistence/task-contract-approval/store.ts:410 は、遷移後RequestのProject・Request・Requesterの同一性、期待状態、更新Versionを一つの invariant 判定に混在させる。Approval作成とRequest遷移の後、Audit追加の前に評価されるため、同一性、状態、Versionの順に別ガードへ分け、同じ invariant エラーとトランザクション内の位置を保つ。既存の tests/unit/awop-03-05-d1-requester-approval.test.ts:347,397 は成功とAudit失敗時のrollbackを扱うが、各遷移結果の不正値を個別に検証するかは未確認。
- 報告（未検証）: 観察・提案: 同 store.ts:504 はContract Version番号の妥当性とdecisionの許容値を、トランザクション開始前に同じ入力エラーへまとめる。番号、decisionの順の二つのガードに分ける。:527-534 は既存CLI commandの操作・decision・入口、Request／actor、Contract／Request Version、Runner／session／restore generationを順に確認するが、:527 と :533 に独立した判断が混在する。各グループを現在の短絡評価順と conflict を保って分離し、command読取後・既存Approval読取前という順序を維持する。:573,588 のRequest不在と同一性も、:518-519 と同じ順に分離できる。既存 unit test :369 はRequesterと最新Versionの拒否を扱うが、これらのCLI command各分岐を個別に網羅する証拠は確認できていない。
- 報告（未検証）: 観察・提案: src/control-server/persistence/membership-repository.ts:490,523 は保存行の識別子、role、status、Versionの妥当性を混在させる。:571 は更新対象のProject／user、ACTIVE状態、Version型を、:589 は更新するrole、status、Version増分、日時、leftAtを混在させる。各意味単位に分け、元の左から右への評価順、同じ invariant エラー、updateMany前の検証位置を維持する。changeRoleはgeneration fence、Project読取、必要時のAdmin認可・安全確認、条件付き更新、再読取、callback、Auditの順であり、leaveもgeneration fenceと必要な認可・読取の後に更新する。tests/unit/membership-repository.test.ts:273,402,539,572 はライフサイクル、境界拒否、Audit rollback、入力検証を扱うが、各mutation変換条件の個別網羅は未確認。
- 報告（未検証）: 観察・提案: membership-repository.ts:650 はactorの存在・Project／user同一性と、Admin role・ACTIVE・leftAtを一つにまとめる。:680 と :877 は対象行の同一性とrole／statusの妥当性を混在させ、:859 はProjectの存在・同一性とVersion妥当性を混在させる。読取直後に存在、同一性、状態／role、Versionの既存順で分け、各箇所の既存エラーを維持する。Admin認可、最終Adminの件数確認、状態変更の順を動かさない。tests/unit/membership-repository.test.ts:349,402 と tests/integration/awop-02-02-membership-lifecycle.test.ts は関連経路の証拠だが、各不正保存行の組合せは未確認。
- 報告（未検証）: 観察・提案: src/control-server/persistence/task-impact-workflow-mapping.ts:172 はSnapshot行のProject同一性、evidence種別・source、status、mapVersionの存在を混在させ、:192 は行とsummaryの識別子一致とdigest一致を混在させる。:248 は関連レコードの同一性とphaseに必要なvalidation evidenceをまとめる。既存の短絡順に沿って同一性、種別／状態、存在、digest、phase evidenceを意味単位のガードに分け、summary読取前後の位置と invariant エラーを保つ。tests/unit/awop-08-06-verified-impact-workflow.test.ts:46,388 は関連参照・phase evidenceとSnapshot差異を扱うが、全項目の個別拒否は未確認。
- 報告（未検証）: 観察・提案: 同 mapping.ts:380 はintegrationのProject／Task／Impact／Snapshot／Repositoryの同一性、branch、digest、content照合を一つの真偽値に混在させる。左から同一性、branch／digest、content証明の名前付き判断に分け、短絡順とfalseを維持する。:495 はrestore generation型・範囲とcreatedAt型を同じ入力エラーにまとめるため、generation、日時の順に分ける。既存 tests/unit/awop-08-06-verified-impact-workflow.test.ts:260,294,343,365 は永続integration、境界、再読取、変更失効を扱う。別々の不正値の網羅は未確認。
- 報告（未検証）: 観察・提案: src/control-server/backup/backup-restore.ts:272 は返却されたprevious generationの型・期待値、restore generationの型・増加可能性・次世代一致を混在させる。現在の評価順にprevious generation、次世代の範囲・一致を分け、同じoperation-failedエラーを維持する。:511 はcapture状態とDB snapshot／payloadの存在、:526 はsnapshot識別子・Version・consistency pointとchecksum一致を混在させるため、現順序を保ったガードに分けられる。いずれも全payload検証が安全marker開始より前という順序を変えない。tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:171,343,371,418 および tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:279 は境界、破損時の事前拒否、復元順、失敗時の安全状態を扱う。各フィールド不一致の個別網羅は未確認。
- 報告（未検証）: 既存の妥当な分離: approval store の新規決定ではRequest状態と期待Versionを別々に拒否し、mapping.ts:397-423 はSnapshotの同一性、Contract、Code、Impactの鮮度を異なるエラーと順序で分離している。backup-restore.ts:588-591 は手動要求、port、Project／世代、payload検証を副作用前に分離する。単一識別子の型・長さ・文字制約や、:461 の手動確認の代替条件、membership-repository.ts:908 の最終Admin確認が必要となる組合せは、それぞれ一つの判断として維持できる。式の長さだけを機能不具合とは判断していない。
- 報告（未検証）: 制約・未確認: 呼び出し元の認可・トランザクション・本番接続を確定するには、指定範囲外の request-repository.ts、task-contract-version/store.ts、generation-fence.ts、version-guard.ts、task-impact workflow repository、application-session-store.ts、runner-authentication.ts、queue-repository.ts、task-state-repository.ts、command-outbox repository、および各所有者の呼び出し元が必要。これらは読んでいない。要件上は requirements/04-workflow.md:158 の検証Snapshot照合と requirements/10-deployment-and-quality.md:124-134 の世代失効・復元順序が関連する。提案は構造整理であり、現在の条件が機能上誤っているという立証ではない。

## Follow-up

- 経路全体の保証が必要な場合、上記の範囲外の呼び出し元と依存先を追加の読み取り対象として指定する。
