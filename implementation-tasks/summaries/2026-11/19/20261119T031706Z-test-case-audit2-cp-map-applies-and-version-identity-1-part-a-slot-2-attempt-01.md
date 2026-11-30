# test-case-audit2-cp-map-applies-and-version-identity-1-part-a 実行Summary

- Task: test-case-audit2-cp-map-applies-and-version-identity-1-part-a
- Worker: slot-2
- Attempt: 2cc30e1a-8168-40d8-acb2-54028872a5d7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:17:06.277Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の23宣言を静的に照合し、21件を残す、2件を削除可と判定した。テストは実行していない。特に08-07の正常系はImpactのBASELINE化を確認するが、Map成果の適用自体を確認するテストではない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- CASE|tests/integration/awop-08-01-map-integrity.test.ts|43|残す|Mapの保存、Version 0と通常Version、Project境界や不正参照をまとめて検証する。制約や読戻しが壊れると異なるProjectの参照や不整合なGraphを見逃す。|tests/integration/awop-08-01-map-integrity/assertions.ts:180、tests/integration/awop-08-01-map-integrity/assertions.ts:252、tests/integration/awop-08-01-map-integrity/negative-cases.ts:39、spec/requirements/08-maps.md:94: 静的照合
- CASE|tests/integration/awop-08-01-map-migration.test.ts|383|残す|適用済みMigrationの表、必須列、Rootの既定値と外部キー削除規則を調べる。既存Versionの識別情報欠落や関連行の連鎖削除を検知する。integrity側はRootとVersionの値を確認するが削除規則までは確認しない。|tests/integration/awop-08-01-map-migration.test.ts:400、tests/integration/awop-08-01-map-migration.test.ts:467、tests/integration/awop-08-01-map-integrity/assertions.ts:180: 静的照合
- CASE|tests/integration/awop-08-01-map-migration.test.ts|501|残す|同一ProjectのRoot重複と異なるProjectのNodeを結ぶEdgeをDBが拒否することを確認する。検証層を迂回した保存でProject境界が壊れる故障を検知する。integrityのアプリ側検証とはDB制約の観測が異なる。|tests/integration/awop-08-01-map-migration.test.ts:507、tests/integration/awop-08-01-map-migration.test.ts:528、tests/integration/awop-08-01-map-integrity/negative-cases.ts:67: 静的照合
- CASE|tests/integration/awop-08-01-map-migration.test.ts|573|削除可|同一VersionのNode membershipとEdgeの正常保存を確認する。テスト名にrollbackとあるが、本文はtransaction内のEdge件数を確認し、rollback後の不存在は確認していない。integrity側のfixtureと読戻しが同じ保存可能性を確認する。|tests/integration/awop-08-01-map-migration.test.ts:586、tests/integration/awop-08-01-map-migration.test.ts:628、tests/integration/awop-08-01-map-integrity/fixtures.ts:323、tests/integration/awop-08-01-map-integrity/fixtures.ts:382、tests/integration/awop-08-01-map-integrity/assertions.ts:299、tests/integration/awop-08-01-map-integrity/assertions.ts:331: 静的照合
- CASE|tests/integration/awop-08-01-map-migration.test.ts|643|削除可|MERGEDのNodeに統合先がない場合のDB拒否を確認する。同じ不正INSERTの拒否はintegrityのnegative casesにあるため、そちらを維持すれば代替できる。|tests/integration/awop-08-01-map-migration.test.ts:653、tests/integration/awop-08-01-map-integrity/negative-cases.ts:260、prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql:163: 静的照合
- CASE|tests/integration/awop-08-04-map-node-identity-migration.test.ts|509|残す|旧Migration内の対象列と新しいscope制約の分離、後続Migrationによる旧Index削除を確認する。適用済み履歴を書き換える変更を一部検出できる。後続の実DB移行テストは現存する旧Migrationを適用するため、旧内容の書換え自体は同じ形では検出しない。|tests/integration/awop-08-04-map-node-identity-migration.test.ts:510、tests/integration/awop-08-04-map-node-identity-migration.test.ts:524: 静的照合
- CASE|tests/integration/awop-08-04-map-node-identity-migration.test.ts|524|残す|旧Code Graph Nodeが一意のRepositoryに解決できる場合のbackfillとImpact NodeのNULL維持を確認する。誤ったRepositoryへの割当てはNode同一性と後続参照を壊す。失敗時のrollbackを扱う562とは別条件。|tests/integration/awop-08-04-map-node-identity-migration.test.ts:530、tests/integration/awop-08-04-map-node-identity-migration.test.ts:549、prisma/migrations/00000000000019_awop_08_04_map_node_identity_integrity/migration.sql:15: 静的照合
- CASE|tests/integration/awop-08-04-map-node-identity-migration.test.ts|562|残す|曖昧または参照のない旧Nodeの移行を拒否し、部分backfillや旧Indexの喪失を残さないことを確認する。失敗時の部分適用は既存データを不整合にする。524は解決可能な正常系。|tests/integration/awop-08-04-map-node-identity-migration.test.ts:568、tests/integration/awop-08-04-map-node-identity-migration.test.ts:587、tests/integration/awop-08-04-map-node-identity-migration.test.ts:593、prisma/migrations/00000000000019_awop_08_04_map_node_identity_integrity/migration.sql:104: 静的照合
- CASE|tests/integration/awop-08-04-map-node-identity-migration.test.ts|622|残す|移行後のProjectとRepositoryの外部キー、MapKindとRepositoryの組合せ、NULLを含むidentityの一意性をDBで検証する。制約が欠けると別Project参照や重複Nodeが永続化される。524は旧データの変換を扱う。|tests/integration/awop-08-04-map-node-identity-migration.test.ts:622、tests/integration/awop-08-04-map-node-identity-migration.test.ts:663、prisma/migrations/00000000000019_awop_08_04_map_node_identity_integrity/migration.sql:145: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|115|残す|Supervisor結果をサーバー選択のVersionに結び付けDraft repositoryから読戻す正常系。保存経路が結果を落とすとImpact関連付けの下書きを利用できない。失敗系131以降は保存成功を確認しない。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:115、src/control-server/analysis/change-set-draft-ingress.ts:269、spec/requirements/08-maps.md:66: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|131|残す|現在Versionのbase commitがDraftと異なると保存を拒否する。古い基準を受け入れると誤ったGraphに変更を関連付ける。115は一致時の正常系。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:131、src/control-server/analysis/change-set-draft-ingress.ts:193、spec/requirements/08-maps.md:66: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|142|残す|サーバーがProject、Repository、Task、Versionを指定してcontextを読み、範囲外Nodeを拒否する。選択範囲を取り違えると誤ったNodeがDraftへ入る。173は呼出元によるcontext指定の拒否を扱う。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:142、src/control-server/analysis/change-set-draft-ingress.ts:210、src/control-server/analysis/supervisor-impact-draft.ts:174: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|173|残す|呼出元がSupervisor contextを差し込もうとした場合に拒否して保存しない。任意contextを信頼すると選択範囲外のNodeを正当化できる。142はサーバーreaderの選択を確認する別の境界。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:173、src/control-server/analysis/change-set-draft-ingress.ts:210、spec/requirements/08-maps.md:66: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|205|残す|関連範囲外に既存のcanonical Impact identityがある新規提案を拒否する。検索を省くと同じ意味のNodeを重複作成する。247は提案NodeKindが異なる場合のidentity照合を確認する。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:205、tests/integration/awop-08-05-supervisor-impact-draft.test.ts:230、src/control-server/analysis/change-set-draft-ingress.ts:240、spec/requirements/08-maps.md:193: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|247|残す|提案されたNodeKindが既存Nodeと異なってもcanonical identityKeyの衝突を拒否する。種別を照合条件に加える退行では同一identityが重複する。205の同種別ケースではその退行を検出できない。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:247、src/control-server/analysis/change-set-draft-ingress.ts:240、spec/requirements/08-maps.md:193: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|281|残す|別Projectに属するEdgeをDraft保存前に拒否する。受理するとProjectをまたぐ関連が提案へ混入する。298は同じProjectでも選択範囲外のNode参照を扱う。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:281、src/control-server/analysis/supervisor-impact-draft.ts:174、spec/requirements/08-maps.md:66: 静的照合
- CASE|tests/integration/awop-08-05-supervisor-impact-draft.test.ts|298|残す|選択範囲外のNodeを参照するEdgeを保存しない。受理するとSupervisorに提示されていないNodeとの関連が混入する。281のProject越境とは異なる。|tests/integration/awop-08-05-supervisor-impact-draft.test.ts:298、src/control-server/analysis/supervisor-impact-draft.ts:174、spec/requirements/08-maps.md:66: 静的照合
- CASE|tests/integration/awop-08-06-verified-impact-workflow.test.ts|179|残す|古いSnapshotとRemote統合未確認を拒否し、検証、無効化、再検証、BASELINE化の保存状態を確認する。古い検証結果の再利用や状態とEvidenceの不整合を検知する。08-07:126はincremental consistency経由の正常系で、この失敗と無効化を代替しない。|tests/integration/awop-08-06-verified-impact-workflow.test.ts:206、tests/integration/awop-08-06-verified-impact-workflow.test.ts:239、tests/integration/awop-08-06-verified-impact-workflow.test.ts:285、src/control-server/analysis/task-impact-workflow.ts:122、spec/requirements/08-maps.md:110: 静的照合
- CASE|tests/integration/awop-08-07-c1-baseline-apply.test.ts|126|残す|検証済みImpactと整合するincremental analysisを実Prisma repositoryへ通し、ImpactがBASELINEになることを確認する。連携不良で検証済みImpactが反映されない故障を検出する。ただしこの入力にはMap Change Set指定がなく、Map VersionやGraph成果の適用成功は確認していない。08-06:179は同じincremental経路を通さない。|tests/integration/awop-08-07-c1-baseline-apply.test.ts:208、tests/integration/awop-08-07-c1-baseline-apply.test.ts:248、src/control-server/persistence/task-impact-workflow-repository.ts:293、src/control-server/analysis/incremental-consistency.ts:824: 静的照合
- CASE|tests/integration/awop-08-07-c1-baseline-apply.test.ts|260|残す|不正なconsistency入力を拒否した後もDB上のImpactがPLANNEDのままであることを確認する。検証前に状態変更する退行を検出する。126は正常入力でBASELINE化する。|tests/integration/awop-08-07-c1-baseline-apply.test.ts:275、tests/integration/awop-08-07-c1-baseline-apply.test.ts:281、tests/integration/awop-08-07-c1-baseline-apply.test.ts:300、src/control-server/analysis/incremental-consistency.ts:824: 静的照合
- CASE|tests/integration/awop-08-08-c0-node-identity.test.ts|43|残す|同一Node IDの複数Versionにおける状態、統合先、複数Taskからの参照をDBで確認する。Version更新でidentityやTask参照が失われる故障を検出する。08-01:643は統合先欠落の拒否であり履歴保持を確認しない。|tests/integration/awop-08-08-c0-node-identity.test.ts:60、tests/integration/awop-08-08-c0-node-identity.test.ts:130、tests/integration/awop-08-08-c0-node-identity.test.ts:150、spec/requirements/08-maps.md:193: 静的照合
- CASE|tests/integration/awop-08-09-c0-map-change-approval-version.test.ts|55|残す|未関連TaskのDraft拒否、保存後のVersion競合、Approvalの差戻し・再提出・承認履歴を実repositoryで確認する。古いVersionへの変更保存や承認履歴の消失を検出する。452は同時更新とrollbackを扱う。|tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:96、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:126、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:291、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:380、spec/requirements/08-maps.md:110: 静的照合
- CASE|tests/integration/awop-08-09-c0-map-change-approval-version.test.ts|452|残す|同じApproval Gateへの同時更新で一方のみ成功し、transaction内の後続競合で先行作成もrollbackされることを確認する。競合時の更新喪失や部分保存を検出する。55の逐次的な承認履歴とは異なる。|tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:476、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:499、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:514、src/control-server/persistence/map-change-approval-gate-repository.ts:27: 静的照合

## Findings

- 報告（未検証）: 削除可とした2件は、いずれも指定したintegrityテストの代替箇所を維持することが前提。
- 報告（未検証）: 08-04:509は旧Migrationの完全な不変性を保証するテストではなく、記載された限定的な差分を検出する。
- 報告（未検証）: 実DB・実Appの操作やテスト実行は行っていない。判定はテスト本体、近傍ケース、実装および要件の静的照合に基づく。

## Follow-up

- なし
