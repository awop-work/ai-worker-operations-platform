# test-case-audit2-cp-runtime-migration-and-measurement-2-small-2 実行Summary

- Task: test-case-audit2-cp-runtime-migration-and-measurement-2-small-2
- Worker: slot-3
- Attempt: 3c023353-52c1-4b5d-a038-5873f115d510
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:43:45.275Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の17宣言を読み取り専用で照合した。15宣言は判定し、2宣言は実際の入力経路または代替の確認不足により未判定とした。DB・実アプリ・テストの実行、外部接続、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts|35|残す|Cancel検証失敗時に計測診断が理由値を出力すると機密情報漏えいになる。実際の計測失敗経路で診断をログ出力する|tests/load/database-fair-dispatch-measurement.test.ts:677,686,697; tests/load/database-fair-dispatch-cancel-diagnostics.ts:42,52; src/control-server/task-assignment/cancel-state-machine.ts:848: 静的照合
- CASE|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts|53|未判定|Audit境界の失敗callbackは実際の計測経路に接続されるが、このテストの例外を投げるgetterが現行の生成入力で発生するか、実際の失敗を代替ケースで検証できるか確認不足|tests/load/database-fair-dispatch-measurement.test.ts:675,683,695; tests/load/database-fair-dispatch-cancel-diagnostics.test.ts:53,55; src/control-server/task-assignment/cancel-audit-boundary.ts:383: 静的照合
- CASE|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts|74,123|削除可|呼出元が偽造したエラーを直接診断関数へ渡すテスト専用入力であり、計測経路はCancel処理とTransactionから捕捉した失敗を渡す。診断は未知の失敗をOTHERへ落としメッセージを出力しない|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts:74,123; tests/load/database-fair-dispatch-measurement.test.ts:653,677,686; tests/load/database-fair-dispatch-cancel-diagnostics.ts:42,64,80,93: 静的照合
- CASE|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts|87|残す|Audit書込み時のDB失敗は実際に起こり得る。計測診断にDB詳細が混入するとログ経由の情報漏えいにつながる|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts:87,108,115; tests/load/database-fair-dispatch-measurement.test.ts:677,686,697; src/control-server/persistence/audit-event-store.ts:290,319: 静的照合
- CASE|tests/load/database-fair-dispatch-measurement.test.ts|340|残す|計測helperへ上限超過回数を渡すと実DB dispatchを繰り返し状態変更するおそれがある。実行前に拒否する上限を検証する|scripts/load/database-queue-dispatch-measurement.ts:8,32,37,49; tests/load/database-fair-dispatch-measurement.test.ts:340,440: 静的照合
- CASE|tests/load/database-fair-dispatch-measurement.test.ts|351|残す|複数Projectの負荷下でDB Queueの公平性、認証済みclaim、CancelとSafety処理を組み合わせる。故障時は他Projectの飢餓や安全処理の遅延を見逃す|tests/load/database-fair-dispatch-measurement.test.ts:351,440,520,550,587,677; spec/requirements/10-deployment-and-quality.md:161,163; spec/requirements/06-task-assignment.md:102: 静的照合
- CASE|tests/load/database-fair-dispatch-measurement.test.ts|929|統合後削除可|通常Resultの認証受付、永続化、重複受付とTask未完了を確認する。同じ通常Resultについて混雑中の永続化・重複・未完了を検証するSafety計測へ、commandのACK、受領時刻、測定境界を移してから削除できる|tests/load/database-fair-dispatch-measurement.test.ts:929,1128,1157,1175,1182,1218; tests/load/database-safety-product-paths-measurement.test.ts:695,705,736,762,795: 静的照合。移管先への変更は未実施
- CASE|tests/load/database-fair-dispatch-measurement.test.ts|1258|残す|認証済みGit Operation Reportの受領とAudit保存を計測し、Taskを完了させないことを検証する。通常ResultやRemote Cancel Resultとは別の入力経路である|tests/load/database-fair-dispatch-measurement.test.ts:1258,1404,1448,1454; spec/requirements/10-deployment-and-quality.md:114: 静的照合
- CASE|tests/load/database-persistence-measurement.test.ts|408|残す|永続ArtifactがQuota境界を超える場合の拒否、部分保存・補償不要、および必須Artifact欠落時のDONE拒否を同じDB経路で確認する|tests/load/database-persistence-measurement.test.ts:408,456,477,519,531,540,552,558,577; spec/requirements/13-decisions.md:93,99: 静的照合
- CASE|tests/load/database-queue-fixture.test.ts|398|削除可|Fixture自身が投入したUser、Project、Session、Queue行の値を再読込するだけで製品操作を通さない。後続の認証済みclaim計測が必要なFixtureを使用し、結果と残存状態を検証する|tests/load/database-queue-fixture.test.ts:398,482,504,514,575,593: 静的照合
- CASE|tests/load/database-queue-fixture.test.ts|514|残す|空のoutboxに対する認証済みRunner claimでEMPTYを返し、queued Taskを誤ってdispatchせずClaim・Lease・Executionを作らないことを測定する。実行可能なclaimを扱う公平性計測とは異なる|tests/load/database-queue-fixture.test.ts:514,575,586,593,606; tests/load/database-fair-dispatch-measurement.test.ts:351; scripts/load/README.md:416: 静的照合
- CASE|tests/load/database-remote-cancel-result-measurement.test.ts|696|残す|認証済みRemote Cancel ResultがUNKNOWNの場合、再照合待ちに保ちTaskを完了させず、重複受領でも状態を増やさない。通常Resultとは異なるRemote操作の安全境界|tests/load/database-remote-cancel-result-measurement.test.ts:696,735,796,829,845,864,902; spec/requirements/07-conflict-and-gates.md:327,333: 静的照合
- CASE|tests/load/database-safety-product-paths-measurement.test.ts|515|残す|混雑中の認証済みResult受付・永続化・重複排除に加え、safe stopとLease失効の処理前後を検証する。故障時は受理済み操作の喪失やLease・Task状態の誤遷移につながる|tests/load/database-safety-product-paths-measurement.test.ts:515,695,736,762,843,868,887,903; spec/requirements/10-deployment-and-quality.md:114,163,165: 静的照合
- CASE|tests/load/synthetic-load.test.ts|124|残す|合成ProfileからQuota境界を生成し、実Artifact入力の検証にも使う。境界値の誤生成は容量検証を誤らせる。DB計測は生成データの一部を使用するが全生成形状を検証しない|tests/load/synthetic-load.test.ts:124,129,159,178; tests/load/database-persistence-measurement.test.ts:416,477; scripts/load/synthetic-load-data.ts:412; spec/requirements/10-deployment-and-quality.md:161: 静的照合
- CASE|tests/load/synthetic-load.test.ts|247|残す|合成負荷の受付拒否、公平性、安全優先と結果のLOCAL_SYNTHETIC・Production未判定表示を検証する。誤集計や合成結果の本番容量合格との誤認を防ぐ|tests/load/synthetic-load.test.ts:247,251,254,258,277; scripts/load/run-synthetic-load.ts:158,165; spec/requirements/10-deployment-and-quality.md:159,161,165: 静的照合
- CASE|tests/load/synthetic-load.test.ts|347|未判定|CLIはProfileを読み合成計測へ渡すためcapacity入力欠落は起こり得るが、現行Profileの検証契約と近い入力検証テストの代替範囲を十分に照合できていない|tests/load/synthetic-load.test.ts:347,351; scripts/load/run-synthetic-load.ts:158,165; scripts/load/synthetic-load.ts:496: 静的照合

## Findings

- 報告（未検証）: 観測: 指定コミットと作業ツリーのHEADは一致した。要求仕様は合成データによる自動テストと専用DBの統合テストを求める一方、実機容量の合格を意味しない（spec/requirements/10-deployment-and-quality.md:159-165）。
- 報告（未検証）: 提案: 929の削除は、記載したACK・受領時刻・測定境界をSafety計測へ移管して検証した後に限る。削除可とした診断の偽造エラー2件とFixture確認は、記載の入力経路と後続検証を前提とする。
- 報告（未検証）: 未確認: Audit境界のgetter失敗が実際の入力構築で到達可能か、合成Profileのcapacity欠落を別テストが同じ境界で検証しているか。

## Follow-up

- なし
