# test-case-audit2-cp-baseline-draft-db 実行Summary

- Task: test-case-audit2-cp-baseline-draft-db
- Worker: slot-1
- Attempt: fd308f1f-cc93-4e4a-8842-3c14a49d753c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:14:34.268Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定30宣言を静的に照合した。28件は残す、1件は既存テストへの統合後に削除可、1件は判定に必要な仕様根拠が不足している。実行、DB操作、ファイル変更、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1581|残す|存在しないTask、EXPLORE以外、Repository関連欠落のbinding発行を拒否する。欠落すると解析対象外のTaskにDraftが結び付く。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:124、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1581: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1636|残す|期限切れACTIVE bindingの新規claimを拒否する。欠落すると期限切れの解析結果からDraftを作れる。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:234、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1636: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1656|残す|claim済みDraftはbinding期限後も編集・提出・確定できる。期限を再適用すると正常なレビューが途中で止まる。unit側はrepositoryを代用しており永続化経路の代替にならない。|src/control-server/persistence/baseline-draft-repository-transaction.ts:158、tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:300: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1717|残す|編集済みDraftの提出・確定でMap、Evidence、履歴、Auditが整合することを確認する。編集内容が投影されなければ承認内容と公開Mapが食い違う。実DBケースは初期内容の投影を確認する。|src/control-server/persistence/baseline-draft-repository-transaction.ts:225、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1717、3082: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1823|残す|読取不能ファイルを含む解析結果の確定時、Node・Edgeと未確認事項の由来を保持する。欠落すると存在するファイルや解析の不確実性が失われる。|requirements/08-maps.md:213、src/control-server/persistence/baseline-draft-map-transaction.ts:65、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1823: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1919|統合後削除可|Edge作成失敗時のrollbackは2576と同じ注入点。ただし読取不能NodeとunconfirmedItemsのDraft内保持は2576が確認しないため、その入力と両assertionを2576に移した後に削除できる。|tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1919、2576、src/control-server/persistence/baseline-draft-repository-store.ts:67: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1963|残す|同一Repositoryの再確定で既存のcanonical Nodeを再利用し、旧版と新版のsnapshotを保持する。失敗するとNode同一性や履歴参照が崩れる。実DBケースも再確定するが、このケースは両版のsnapshotとNode対応を確認する。|src/control-server/persistence/baseline-draft-map-transaction.ts:169、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1963、3082: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2068|残す|複数Repositoryの確定でProject共通Versionを進め、他Repositoryのsnapshotを引き継ぐ。欠落すると別RepositoryのMapが最新表示から消える。実DBケースは別の永続化層を検証する。|requirements/08-maps.md:132、src/control-server/persistence/baseline-draft-map-transaction.ts:400、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3382: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2373|残す|不正形式、参照先欠落、Project・Version不一致などの入力を副作用なく拒否する。欠落すると不正な解析内容がDraftやMapに入る。|src/control-server/persistence/baseline-draft-repository-transaction.ts:85、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2373: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2488|残す|INITIAL Draftのmetadataや構造の改変を各lifecycle入力で拒否する。欠落すると手動編集を通じて解析由来の構造やEvidenceが書き換わる。|requirements/08-maps.md:144、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2488、src/control-server/persistence/baseline-draft-repository-transaction.ts:169: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2576|残す|Map Edge挿入失敗時にDraft、履歴、Map、Evidence、Auditをrollbackする。部分確定を防ぐ基準ケースであり、1919の統合先にもなる。|src/control-server/persistence/baseline-draft-repository-store.ts:67、src/control-server/persistence/baseline-draft-map-transaction.ts:324、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2576: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2611|残す|Evidence挿入失敗時に確定処理全体をrollbackする。Edge挿入より前の異なる失敗点で、Mapだけが確定する回帰を検出する。|src/control-server/persistence/baseline-draft-map-transaction.ts:248、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2576、2611: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2647|残す|提出後にRepository commitが進んだDraftの確定を拒否する。古いコードの解析結果を現在のBaselineとして公開する事故を防ぐ。実DBケースも近いが、このケースは履歴・Auditを含む副作用を確認する。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:644、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2647、3082: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2681|残す|提出後にMap Versionが進んだDraftを拒否する。古いsnapshotの確定による最新Mapの上書きを防ぐ。Repository commit変更のケースとは競合対象が異なる。|src/control-server/persistence/baseline-draft-map-transaction.ts:383、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2647、2681: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2740|残す|保存された解析担当者以外による編集を拒否する。欠落すると別ユーザーがDraft内容を変更できる。宣言名はsubmitにも言及するが、実際に検証しているのはeditである。|requirements/08-maps.md:138、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2740、src/control-server/persistence/baseline-draft-repository-transaction.ts:146: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2764|残す|保存済みversionまたはstatusの破損時に読取と変更を拒否する。破損データの状態遷移や履歴追記を防ぐ。|src/control-server/persistence/baseline-draft-repository-mapping.ts:26、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2764: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2787|未判定|保存済みcontentとstatusが同時に不正な場合、contentエラーを優先することを確認している。副作用防止は2764に近いが、エラー優先順位を外部契約として維持する必要性を今回参照した要件から確認できない。削除判断には該当契約または呼出側の依存の確認が必要。|tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2764、2787、src/control-server/persistence/baseline-draft-repository-transaction.ts:142: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2820|残す|create・submit・confirmの履歴insert結果が不正なときtransactionをrollbackする。履歴を利用できない状態でDraftやMapだけ確定する故障を検出する。|src/control-server/persistence/baseline-draft-repository-transaction.ts:120、126、246、260、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2820: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2848|残す|保存済み履歴のversionが不正なとき読取をunavailableにする。破損履歴を正常な操作履歴として返す回帰を防ぐ。2820は書込時の戻り値とrollbackを対象とする。|src/control-server/persistence/baseline-draft-repository-store.ts:113、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2820、2848: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2860|残す|確定時のAudit append失敗でDraft、履歴、Map、Evidenceをrollbackする。監査記録なしの確定を防ぐ。|requirements/08-maps.md:146、src/control-server/persistence/baseline-draft-repository-transaction.ts:246、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2860: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2896|残す|Audit側例外にPrisma競合コードが含まれても競合として誤分類せずunavailableでrollbackする。誤分類すると監査障害を利用者が通常の競合と誤認する。通常のAudit失敗ケースはコード偽装を確認しない。|src/control-server/persistence/baseline-draft-repository-transaction.ts:267、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2860、2896: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2922|残す|ID生成時の例外がDB競合コードを持つ場合、競合と誤分類せず作成をrollbackする。Audit例外とは例外発生源と作成時のbinding claimが異なる。|src/control-server/persistence/baseline-draft-repository-transaction.ts:105、120、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2896、2922: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2942|残す|Audit port未設定でDraft作成を拒否し、履歴とDraftを残さない。production wiringの欠落時に監査なしで変更が成立する故障を防ぐ。|src/control-server/persistence/baseline-draft-repository-transaction.ts:270、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2942: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2955|残す|Repository Bが後から登録されてもbinding済みAのcommitとRepositoryを保存する。誤ったRepositoryの解析結果としてDraftを紐付ける回帰を検出する。3001は実DBで同じ境界を検証するが、模擬DBケースはDB設定なしで実行される。|src/control-server/persistence/baseline-draft-repository-transaction.ts:105、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2955、3001: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2976|残す|binding欠落または解析担当者不一致でDraft作成を拒否し副作用を残さない。他人のbindingを使ったDraft作成を防ぐ。|src/control-server/persistence/analysis-binding-repository-snapshot.ts:221、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2976: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|3001|残す|実PostgreSQLで後発Repository Bがbinding済みAのDraft保存先を変えないことを確認する。模擬DBでは実際のquery・制約・永続化を検証できない。|src/control-server/persistence/baseline-draft-repository-transaction.ts:105、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2955、3001: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|3082|残す|実PostgreSQLでcommit競合、失敗時rollback、確定時のMap・Evidence・再確定を確認する。模擬transactionだけでは実DBの原子性や保存形状を保証できない。|src/control-server/persistence/baseline-draft-repository-store.ts:67、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3082: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|3382|残す|実PostgreSQLでRepository A→B→Aの確定に伴うProject共通Versionと他Repository snapshotの引継ぎを確認する。実DB上で他Repositoryの構成が消える回帰を検出する。|requirements/08-maps.md:132、src/control-server/persistence/baseline-draft-map-transaction.ts:400、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3382: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|3807|残す|旧Draftの環境ファイルmetadataをサーバー側編集で除去し、通常Nodeの無断削除は拒否する。除去処理の例外が一般的な構造保護まで緩める故障を検出する。3840はこの拒否を確認しない。|requirements/08-maps.md:219、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3807、3840: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|3840|残す|実PostgreSQLで旧環境ファイルmetadataの編集履歴と、確定後のMap Nodeからの除外を確認する。模擬DBの編集確認だけでは永続化後の公開Mapへの混入を検出できない。|requirements/08-maps.md:219、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3807、3840: 静的照合

## Findings

- 報告（未検証）: 指定30行を各1回報告した。
- 報告（未検証）: 2740の宣言名はeditとsubmitを挙げるが、本体で拒否を確認するのはeditである。
- 報告（未検証）: 実DBケースは条件付きskipであり、今回の静的照合は実DBでの成功を意味しない。

## Follow-up

- 2787の削除可否を決めるには、保存済みcontentとstatusが同時に不正な場合のエラー優先順位について、正式な契約または呼出側の依存を確認する必要がある。
- 1919を削除する場合は、2576に読取不能NodeとunconfirmedItemsを含む入力およびrollback後の保持assertionを追加してから実施する。
