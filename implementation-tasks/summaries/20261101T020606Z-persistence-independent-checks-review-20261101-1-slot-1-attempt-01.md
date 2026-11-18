# persistence-independent-checks-review-20261101-1 実行Summary

- Task: persistence-independent-checks-review-20261101-1
- Worker: slot-1
- Attempt: 155b443a-47c5-4874-85b6-6d0b8a4dcc2b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:06:06.883Z

## 実行結果

候補33件を現在のソースと照合し、独立した判断軸の整理案を記録した。16ファイルのSHA-256はすべてinventoryと一致する。全ownerについて短い混合条件の網羅的な確認と既存テストの照合は完了していないため、レビュー全体はpartialとする。指摘は保守性上の提案であり、現行動作の欠陥を確認したものではない。

## 変更Path

- なし

## 検証

- 対象16ファイルのSHA-256を計算しinventoryと照合: 全件一致。inventory記載の行位置は現在のソースに対応する。
- 指定スキル、候補箇所、周辺コード、関連requirementsを読み取り: 候補33件を確認。全ownerの短い条件と既存テストは未網羅。テスト・DB・ネットワークは契約に従い未実行。

## Findings

- 報告（未検証）: 共通方針: 以下の「分離」は既存owner内で各判断を順番に明確化する提案。条件を削除せず、元の失敗値・例外、短絡評価、getter・parserの読取り回数と順序、認可、DB読取り・transactionを維持する。複数条件が同時に失敗した場合も元の優先順を保つ。クラスや中継だけのexportは不要。
- 報告（未検証）: map-change-approval-reader.ts / normalizeMapChangeApprovalDashboardProjection: 644と652は、それぞれchange-set、project、task、base versionの独立した照合を同じguardにまとめている。各照合を元の順に分ける候補。短い混合条件として620付近のmatching各field、625付近のgate project/task、657のapprover ID/role、658のreason一致と包含も同様に確認・整理する。Approvalの対象と承認者を取り違えない失敗時のnullを維持する。
- 報告（未検証）: map-change-approval-reader.ts / createPrismaMapChangeApprovalAuthoritativeStateReader: 825は6つの異なるPrisma delegateの可用性確認を混在させるため、各delegateの確認を順に分ける候補。Reflect.getの短絡順と例外を維持する。
- 報告（未検証）: map-change-approval-reader.ts / read: 907はversion number、map kind、commit、version、947はtaskの不在・project・task ID・assignee、1006はimpactの各identity・phase・evidence、1023はworkflow impactの各identityを混在させる。各判断を元の順に分け、STATE_INCONSISTENTとSTATE_UNAVAILABLEを変えない。短い混合条件のchangeSet identity、expected snapshot identity、actualBase identity、1020付近のphase/snapshot status、1029のvalidation/snapshot identityも同じowner内で対象。staleな根拠や別projectの結果を許可しない。
- 報告（未検証）: task-plan-repository-storage.ts / assertTaskGroup: 476はproject、group、plan、contractの独立したidentity照合を分ける候補。480のversion範囲、483–484の各日付の型・有限値は同じfieldの絞込みなので維持し、485の日時順序も維持する。transaction内の読取りとinvariant失敗を変えない。
- 報告（未検証）: task-plan-repository-storage.ts / assertTaskGroupProductionContext: 506はproject context、project、plan、contract、516は2つの異なるdisplay source、534はcreatedAt妥当性、updatedAt妥当性、両者の時間順序を各判断として整理する候補。525と545にも複数のidentity・version・日時があり同じ整理対象。日付の型確認をgetTimeより先に置き、try/catchと失敗順を維持する。
- 報告（未検証）: cancel-terminal-application-repository.ts / normalizeWrite: 406はcloseとdeleteのoperation/evidence必須条件、410はrevert側の4 field禁止、419はclose/delete側の6 field禁止を、それぞれ各fieldの独立条件として順に明確化する候補。短い416のrevert binding、evidence ID、digestも対象。kind別の許可・禁止条件、事前の入力読取り順とremoteEvidence/integratedEvidenceのエラーを維持する。requirements/12-acceptance-scenarios.md:239のRemote確認を伴うCancel Reviewに関わる。
- 報告（未検証）: task-impact-workflow-prisma.ts / readPrismaAuthoritativeState: 236はtaskとplanのproject・identity、305はproject、task、impact、repository、base branchを独立して照合する候補。短い230、267、273、279、286の不在やidentityも各判断を確認する。INVARIANTとSTALE_CODEの区別、並列読取りとtransactionを維持する。
- 報告（未検証）: task-impact-workflow-prisma.ts / readWorkflowImpactContext: 468はworkflowが非nullのobjectで配列でなくoutputを持つための連続した形状絞込みであり、現状維持が妥当。同じownerの448–455と465にはvalidation/evaluation各receipt、execution、project、repository、task、contract、content、commitなど異なる判断が混在するため、元の順に整理する候補。durable Evidenceとrestore generationの照合およびdigest計算順を維持する。
- 報告（未検証）: dashboard-operation-read.ts / parseCommandRow: 650はcreatedAt、sentAt、acknowledgedAtの別fieldの妥当性を順に分ける候補。628、637、642のidentity、runner session/generation、kind/status/sequenceも独立軸。元のrow getter読取り順とfailInvariantを維持する。read: 969はbinding不在、project、runner、ACTIVE状態を順に分ける候補で、null返却と認可境界を維持する。
- 報告（未検証）: map-change-set-apply-repository.ts / persistedChangeSetDraft: 470はproject、repository、task、base version、478はmap kind、apply status、analysis mode、scope kindの独立した条件を分ける候補。短い485はbase commitとtarget commitの別照合。いずれもSTATE_CONFLICT、parseと大小文字正規化の順序を維持し、適用前の整合性検査を省略しない。
- 報告（未検証）: provider-permission-repository.ts / createProviderPermissionRepository: 930はpermission ID factoryとaudit event ID factoryの別設定を分ける候補。936は同一auditAppendPortのoptional・object・null・append capabilityを順に絞り込む一体の検証として維持可能。どちらも既存のconfiguration errorとgetterの順序を維持する。
- 報告（未検証）: runner-registration.ts / requireCredentialEnvelopeAgreement: 212はrunner、owner、origin、restore generationの独立した照合を順に分ける候補。短い203はoriginとcredential発行結果、envelopeの存在が混在するため同様に検討する。generation parserが元の短絡位置でのみ実行されることを保つ。validateOptionsの267は同一optional runnerAuthenticationの形状とissueCredential能力を絞り込む条件なので維持可能。
- 報告（未検証）: analysis-binding-repository-mapping.ts / toAnalysisBindingRecord: 192はACTIVEならclaimedAtがnull、CLAIMEDなら非nullというstatusと時刻の組合せを表す一つの状態整合規則であり、二つの状態別代替をまとめて維持するのが妥当。200のversion型・整数・範囲も同じfieldの絞込み。
- 報告（未検証）: analysis-binding-repository-store.ts / readResumable: 430はdraft IDの妥当性とdraft statusの許容範囲を分ける候補。DRAFT、SUBMITTED、CONFIRMEDの代替は同じstatusの許容集合として維持する。失敗時のinvariantと、bindingがCLAIMEDでない場合のnullを変えない。
- 報告（未検証）: command-outbox/command-replay-repository.ts / createCommandReplayRepository: 414はoptional auditAppendPortがobjectでappendを持つことの連続した形状確認なので維持可能。短絡順、同じTypeErrorと監査portの既定値を保つ。
- 報告（未検証）: human-gate-read-repository.ts / toReadRecord: 330は単一versionの型・整数・DB範囲の検証なので維持可能。短い323のhumanGateId/statusと337のopenedAt/closedAtは別fieldであり、それぞれ順に分ける候補。すでに実行されたreadOwnとtimestamp変換の順序、failInvariantを変えない。
- 報告（未検証）: project-list-read-model.ts / list: 284はuser identity、restore generation、idle expiry、absolute expiryという別の認証判断を順に分ける候補。303はclock値の妥当性と2種類の期限切れを分ける候補。idle expiryの延長を許す比較、null clock時のinvariant、その他のEMPTY_PROJECT_LISTを維持し、membership読取り前の認可失効を守る。
- 報告（未検証）: provider-permission/execution-provider-audit-repository.ts / createExecutionProviderAuditRepository: 276はoptionsそのものの形状とclientのtransaction能力を順に分ける候補。optionsがnullの場合にはclient getterを読まない元の短絡順と同じ入力エラーを維持する。
- 報告（未検証）: task-comment-repository.ts / toRecord: 369はbodyの型、trim、長さ、文字制約という同じfieldの検証なので維持可能。短い366のproject/task identityと367のcomment/author IDは別fieldの照合・検証として順に分ける候補。sequence範囲は同じfieldの規則として維持する。
- 報告（未検証）: workflow-evidence-repository.ts / mapRow: 336はevidence、project、task、execution、contract versionの別fieldの型検証を順に分ける候補。短い334のevidenceKind/sourceKindも別の判断。STORE_UNAVAILABLE、後続parserの評価順、および不正なEvidenceを通さない境界を維持する。

## Follow-up

- 未確認の各owner全体について、短い混合条件を網羅的に読み、上記以外の候補の有無を確認する。
- 実際に整理する前に、対象入口の既存テストと必須DB・認可・stale・transaction検証を照合し、評価順や複数条件同時失敗の保護が不足する場合のみ必要なケースを補う。
