# test-case-audit2-cp-dashboard-and-approval-review-3-small-1 実行Summary

- Task: test-case-audit2-cp-dashboard-and-approval-review-3-small-1
- Worker: slot-3
- Attempt: 03401875-8812-40bc-b283-d26b961c6325
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:31:28.759Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定23宣言を、要件、テスト本体、製品経路および近接テストと照合した。検証方法配列の各CASEに判定と根拠を記載した。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。読み取り専用の調査を行い、テストやDB操作は実行していない。
- CASE|tests/unit/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts|21|削除可|Proxyのdescriptor読取回数と旧別名へのfallbackを検査するが、現行Map生成はrepositoryNameを設定する。読取順の変化に製品上の影響はない。|src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:238、src/app/api/projects/dashboard-read/route-serialization-task-details.ts:26: 現行入力に対するMap表示は同ファイル344行で確認される。
- CASE|tests/unit/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts|50|削除可|falseのinitialAnalysisやProxyのdescriptor読取順は現行生成経路の入力ではない。空のMapも人工的な直接呼出しである。|src/app/api/projects/dashboard-read/route-serialization-task-details.ts:95、src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:568: nullを含む実際のDashboard表示は同ファイル344行でも扱う。
- CASE|tests/unit/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts|344|残す|現行MapとArtifact・Evidenceの表示で、古い世代や非公開Artifactが混入すると誤表示・情報露出につながる。|src/control-server/persistence/project-dashboard-read-model.ts:35、src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:173、tests/unit/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts:344: 読取モデルからシリアライズまでを確認する。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|113|残す|統合確認待ちの読取で候補、必要Evidence、Task Versionが欠けると利用者が確認対象や再試行条件を把握できない。|src/control-server/workflow/integration-confirmation-web-operation.ts:533、requirements/04-workflow.md:226、tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:113: operationの読取契約を検査する。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|137|残す|WAITINGまたはREVIEWからの確認で、サーバー側Evidenceと選択対象をwriterへ渡せなければ正しい状態遷移ができない。|src/control-server/workflow/integration-confirmation-web-operation.ts:555、src/control-server/workflow/integration-confirmation-web-operation.ts:595、tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:137: 両状態とwriterへの引数を確認する。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|173|残す|古いVersionまたは存在しないEvidenceによる確認を拒否しないと、古い判断や根拠のない統合確定につながる。|src/control-server/workflow/integration-confirmation-web-operation.ts:574、src/control-server/workflow/integration-confirmation-web-operation.ts:595、requirements/04-workflow.md:226: writerが呼ばれないこと自体は明示的にassertしていないため、将来その保証を強化する余地がある。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts|119|残す|保存済みSnapshotとIntegration Evidenceから候補を表示する経路で、識別子欠落やEvidence本文の露出を検出する。|src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:440、src/app/api/projects/dashboard-read/route-serialization.ts:330、tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts:119: 読取モデルとTaskシリアライズを合わせて検査する。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts|148|残す|異なるProject・Task・RepositoryやSnapshotのEvidence、不正な統合情報を表示すると別対象を根拠と誤認する。PR URLの省略・不正値の扱いも異なる。|src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:440、tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts:148: 保存済みsummaryの不一致と正当な形式を比較する。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|42|削除可|envelopeのcanConfirm fallbackとProxyの読取順は現行operationの戻り値では生成されず、APIは権限判定値で上書きする。Dashboard側はpayloadに値を持つ。|src/app/api/projects/dashboard-read/route-serialization-integration.ts:315、src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:328、src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:493: テスト固有のenvelope値の優先順位である。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|66|統合後削除可|selectedCandidateと候補配列の妥当性は共有シリアライザで確認されるが、falseなどの人工入力とProxy読取順が混在する。CONFIRMEDのselectedCandidateが表示できないと確認結果を失う。|src/app/api/projects/dashboard-read/route-serialization-integration.ts:274、src/control-server/workflow/integration-confirmation-web-operation.ts:654、tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:166: 166行へ実際のCONFIRMED形状でselectedCandidateIdの導出assertを移してから削除できる。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|95|削除可|無効な候補に対するtargetとEvidenceのdescriptor読取順を主に固定する。候補は現行の評価処理で生成され、対象フィールドの人工的な破損はBrowserからこのserializerへ直接入らない。|src/app/api/projects/dashboard-read/route-serialization-integration.ts:274、src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:468、tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:95: 入力拒否の保存境界はweb operationで別途検査する。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|136|削除可|配列のmapを独自関数に置換してnullを返させる入力はDBのJSONや通常生成された候補配列から発生しない。|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:142、src/app/api/projects/dashboard-read/route-serialization-integration.ts:282: 実際のselectedCandidateの保持は166行のケースで扱い、ID導出の追加は66行の判定に記載した。
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|166|残す|確認成功後の応答にSnapshotやEvidenceの安全なメタデータが必要で、commitContentやremoteContentが露出すると内容が共有される。|src/control-server/workflow/integration-confirmation-web-operation.ts:654、src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:443、tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:166: 119行のDashboard読取はWAITING表示であり、確認成功応答とは異なる。
- CASE|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|187|残す|本番compositionが保存済みEvidenceから最新の確認状態を組み立てられないと、確認画面の候補やVersionが欠落する。|src/control-server/workflow/integration-confirmation-production-composition.ts:297、src/control-server/workflow/integration-confirmation-production-composition.ts:388、tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:187: 本番state readerの出力を直接確認する。
- CASE|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|205|残す|別理由のWAITING Taskを統合確認として表示すると、利用者に誤った解除操作を案内する。|src/control-server/workflow/integration-confirmation-production-composition.ts:350、requirements/09-interface-and-artifacts.md:59、tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:205: HUMAN_GATE待ちを対象とする。
- CASE|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|226|削除可|writerを欠く不完全なPrisma stubでのみ到達する分岐で、本番Prismaの永続化surfaceを欠いた現行入力は示されていない。|src/control-server/workflow/integration-confirmation-production-composition.ts:770、src/control-server/workflow/integration-confirmation-web-operation.ts:608、tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:226: 本番の確認保存は実DBのcompositionテストで扱われる。
- CASE|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|244|削除可|完全な永続化surfaceで自動接続されたwriterが呼ばれることは、実Prisma compositionから確認を保存し状態と履歴を確認するテストでも検出できる。|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:244、tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:382: 代替はDB統合テストであり、環境条件を満たして実行される必要がある。
- CASE|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|268|残す|Browserの古いTask Versionまたはサーバーに存在しない候補IDを拒否できないと、古い選択を確定する危険がある。|src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:430、src/control-server/workflow/integration-confirmation-web-operation.ts:574、src/control-server/workflow/integration-confirmation-web-operation.ts:590: 173行の近接テストは候補ID不一致を扱わない。
- CASE|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|300|削除可|必要なPrisma delegateやtransactionを欠く人工的なstoreの検出であり、現行の完全なPrisma Clientから発生する入力ではない。|src/control-server/workflow/integration-confirmation-production-composition.ts:791、tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:300: 本番の完全なsurfaceの動作は実Prisma compositionの統合テストで確認する。
- CASE|tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts|222|残す|承認対象の変更、Evidence、Gate Version、操作が正しく投影されないと、承認者が内容を確認できないか不正な操作を選ぶ。|src/control-server/persistence/map-change-approval-reader.ts:510、src/control-server/persistence/map-change-approval-reader.ts:561、requirements/12-acceptance-scenarios.md:147: DB統合テストはGateと操作を検査するが、変更識別子やEvidence要約の同じassertを含まない。
- CASE|tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts|236|残す|保存されたEvidence要約にローカルパスや秘密値らしい文字列が混じると、承認表示または通常のDashboard表示で共有される。|src/control-server/persistence/map-change-approval-reader.ts:535、src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:173、tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:236: 両表示経路と文字列・オブジェクト形式を比較する。
- CASE|tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts|264|残す|GateのjudgmentTargetが別Projectの場合に承認候補を表示すると対象を誤認し、通常一致時の表示は不要な承認へ誘導する。Version欠落も安全な操作情報を作れない。|src/control-server/persistence/map-change-approval-reader.ts:569、src/control-server/persistence/map-change-approval-reader.ts:589、requirements/08-maps.md:110: Gate JSONの不一致と通常一致を確認する。
- CASE|tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts|294|残す|共有Task表示で承認理由は必要だが、proposalやraw logを通すと不要な内容が露出する。|src/app/api/projects/dashboard-read/route-serialization.ts:339、src/app/api/projects/dashboard-read/route-serialization-map-change-approval.ts:44、tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:294: 近接DBテストはproposalを確認するが、追加されたrawLogの除外を確認しない。

## Findings

- 報告（未検証）: 削除可は6宣言、統合後削除可は1宣言、残すは16宣言。
- 報告（未検証）: DB統合テストを代替とする判定は、そのテストが必要な専用DB環境で実行されることを前提とする。今回の調査では実行していない。

## Follow-up

- なし
