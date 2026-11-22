# test-case-audit2-cp-human-gate-scope-and-cancel-revert-2-part-b 実行Summary

- Task: test-case-audit2-cp-human-gate-scope-and-cancel-revert-2-part-b
- Worker: slot-1
- Attempt: de1bfed4-7973-47ea-bee6-2d8ed576c372
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:21:04.684Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の18宣言を判定した。統合後削除可は、指定した実経路の観測を追加した後の判定であり、現状のまま削除できるという意味ではない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|24|残す|Gate生成時にOPENとBlocker参照が欠けると待機理由との対応を失う。freezeだけではDB上のWAITING連携は保証できないため、実経路の検証も必要|control-plane:src/control-server/gate/human-gate-domain.ts:211、src/control-server/workflow/task-workflow-production-continuation.ts:241、spec:requirements/07-conflict-and-gates.md:282: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|32|統合後削除可|承認・却下が同じ状態になると後続判断を誤る。近いMapテストは却下を観測するが承認状態そのものを確認せず、永続化経路も別実装なので、両選択の保存状態を実経路で確認してから削除|control-plane:tests/unit/awop-08-09-c0-map-change-approval.test.ts:596、src/control-server/persistence/human-gate-decision-repository.ts:1263、spec:requirements/07-conflict-and-gates.md:297: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|37|統合後削除可|RETURNがOPENのまま必要事項を残し、条件付き承認を拒否しなければ未解決の判断が承認扱いになる。代替には永続化経路で要件と履歴の保存、条件付き入力拒否をともに確認する必要がある|control-plane:src/control-server/gate/human-gate-domain.ts:229、src/control-server/persistence/human-gate-decision-repository.ts:979、tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:64、spec:requirements/07-conflict-and-gates.md:297: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|50|統合後削除可|担当変更で別Gateを作る、担当を変えない、履歴を失うと旧担当への判断依頼が残る。未割当・再割当の近接テストは直接の担当変更を代替しないため、永続化経路で同一ID・新担当・履歴を確認してから削除|control-plane:src/control-server/gate/human-gate-domain.ts:285、tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:111、src/control-server/persistence/human-gate-decision-repository.ts:960、spec:requirements/07-conflict-and-gates.md:301: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|58|統合後削除可|無効な自動判断、非人間、旧担当者、終了済みGateの再判断を許すと不要な承認や判断の上書きが起きる。実際の入力・認可・保存経路で各拒否と無変更を確認してから削除|control-plane:src/control-server/gate/human-gate-domain.ts:229、src/control-server/gate/human-gate-authorization.ts:392、src/control-server/persistence/human-gate-decision-repository.ts:1242、spec:requirements/07-conflict-and-gates.md:208、spec:requirements/07-conflict-and-gates.md:311: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|26|残す|RETURNの任意項目が補完・欠落したり履歴と現在値が共有されると再提出条件や過去の判断が変わる。これはモックTransactionを通す永続化ロジックの観測であり、純粋関数の近接テストは代替しない|control-plane:tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:64、src/control-server/persistence/human-gate-decision-repository.ts:547、src/control-server/persistence/human-gate-decision-repository.ts:979、spec:requirements/07-conflict-and-gates.md:303: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|117|残す|判断種別と最初の承認者の対応を誤ると権限の違う人に判断を求める。範囲拡張やMapなどの実利用があり、5種の対応をまとめて検査している|control-plane:src/control-server/gate/human-gate-approver.ts:153、src/control-server/workflow/scope-expansion-proposal.ts:260、spec:requirements/07-conflict-and-gates.md:286: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|135|統合後削除可|このテストが拒否するのは余分なaiWorkerId・supervisorIdフィールドであり、人間以外が実際に承認できないことの証明ではない。実際の判断入口でAI Worker・Supervisorを拒否し保存されないことを確認してから削除|control-plane:src/control-server/gate/human-gate-approver.ts:153、src/control-server/gate/human-gate-authorization.ts:365、src/control-server/persistence/human-gate-decision-repository.ts:1126、spec:requirements/07-conflict-and-gates.md:208: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|154|統合後削除可|再提出で担当者・Gateが変わる、Evidenceが失われる、または自動承認されると人の再判断ができない。近いMap統合テストは関数呼出しと履歴を検査するが、保存された同一担当・Evidence・OPENを十分確認しないため、実際の再提出Repository経路で補ってから削除|control-plane:src/control-server/gate/human-gate-resubmission.ts:170、src/control-server/persistence/human-gate-resubmission-repository.ts:398、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:397、spec:requirements/07-conflict-and-gates.md:307: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|193|統合後削除可|差し戻し中に再提出前の承認または却下を許すと不足した判断材料でGateが閉じる。純粋関数とRepositoryは別にガードするため、永続化経路で両選択の拒否と無変更を確認してから削除|control-plane:src/control-server/gate/human-gate-domain.ts:253、src/control-server/persistence/human-gate-decision-repository.ts:1246、spec:requirements/07-conflict-and-gates.md:303: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|217|統合後削除可|現テストは未知のtaskCompletedフィールドで先に拒否されるため、不足Evidenceの拒否もTask完了による自動承認の不在も証明しない。正規入力でEvidence不足を拒否し、Task完了後も保存GateがOPENであることを実経路で確認してから削除|control-plane:src/control-server/gate/human-gate-resubmission.ts:160、src/control-server/gate/human-gate-resubmission.ts:184、spec:requirements/07-conflict-and-gates.md:307: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|240|統合後削除可|未承認で再確認を出す、または承認後に競合を省いて再開すると未解決競合を越えて進む。近接テストは4コマンドの生成を確認するが実行・再開判断を証明しない。実経路で承認後のContract・Plan・Impact・競合再確認と未承認時の非再開を確認してから削除|control-plane:src/control-server/gate/human-gate-resubmission.ts:217、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:429、spec:requirements/07-conflict-and-gates.md:317: 静的照合
- CASE|tests/unit/awop-07-07-c2-gate-authorization.test.ts|20|残す|Decision storeが利用できない際に発行済みエラーを識別できない、または偽装エラーを信頼すると障害の分類や安全な応答が崩れる。このケースは実際のRepository生成失敗と発行元の識別を検査する|control-plane:src/control-server/persistence/human-gate-decision-repository.ts:132、src/control-server/persistence/human-gate-decision-repository.ts:1054、src/control-server/persistence/human-gate-decision-repository.ts:1069: 静的照合
- CASE|tests/unit/awop-07-07-c2-gate-authorization.test.ts|83|残す|有効な現担当者に不要なTASK_EXECUTE権限を要求すると正当な人の判断が停止する。返却される会員・権限Versionは永続化時の再確認にも必要|control-plane:src/control-server/gate/human-gate-authorization.ts:346、src/control-server/gate/human-gate-authorization.ts:426、src/control-server/persistence/human-gate-decision-repository.ts:1222、spec:requirements/07-conflict-and-gates.md:297: 静的照合
- CASE|tests/unit/awop-07-07-c2-gate-authorization.test.ts|96|残す|認可拒否や別ProjectのMembershipを受け入れると対象外のGateを操作できる。純粋判定の不変性だけではDB無変更を証明しないため、Repository経路でも拒否と無変更の観測が必要|control-plane:src/control-server/gate/human-gate-authorization.ts:353、src/control-server/gate/human-gate-authorization.ts:392、src/control-server/persistence/human-gate-decision-repository.ts:1126: 静的照合
- CASE|tests/unit/awop-07-07-c2-gate-authorization.test.ts|116|残す|別操作の認可結果をGate判断の認可として流用できると要求された権限境界を迂回する。PROJECT_VIEW以外を拒否する実際の判定分岐を直接検査している|control-plane:src/control-server/gate/human-gate-authorization.ts:361、src/control-server/persistence/human-gate-decision-repository.ts:1126: 静的照合
- CASE|tests/unit/awop-07-07-c2-gate-authorization.test.ts|126|残す|Role不一致、Viewer、退出・失効済みMembershipを許すと権限を失った人が判断できる。純粋判定に加え、Transaction内での失効再確認も別途必要|control-plane:src/control-server/gate/human-gate-authorization.ts:365、src/control-server/gate/human-gate-authorization.ts:404、src/control-server/persistence/human-gate-decision-repository.ts:1222: 静的照合
- CASE|tests/unit/awop-07-07-c2-gate-authorization.test.ts|163|残す|古いVersion、担当変更、終了済みGateを受け入れると他者の判断を上書きできる。競合時のRepository再認可・条件付き更新も必要であり、この純粋判定だけでTransaction競合を保証しない|control-plane:src/control-server/gate/human-gate-authorization.ts:410、src/control-server/persistence/human-gate-decision-repository.ts:1222、src/control-server/persistence/human-gate-decision-repository.ts:1279、tests/integration/awop-07-07-c2-gate-auth-race.test.ts:289: 静的照合
- git rev-parse HEAD: 指定コミットと一致。テスト実行・DB操作・外部接続は行っていない。

## Findings

- 報告（未検証）: 観測: Scope拡張では承認者選択を経てGateを保存する一方、判断の永続化は純粋なapplyHumanGateDecisionとは別のRepository実装を通る。純粋関数の成功だけでは保存後の状態を保証できない（control-plane:src/control-server/workflow/scope-expansion-proposal.ts:260、src/control-server/workflow/task-workflow-production-continuation.ts:297、src/control-server/persistence/human-gate-decision-repository.ts:1126）。
- 報告（未検証）: 観測: Cancel ReviewはHuman Gateへ分岐しない仕様であり、統合済み変更はRevert確認までCANCELINGを維持する。対象18宣言をCancel/Revertの実経路の代替テストとは扱えない（spec:requirements/07-conflict-and-gates.md:323、spec:requirements/07-conflict-and-gates.md:333、control-plane:src/control-server/persistence/integrated-cancel-revert-terminal.ts:232）。
- 報告（未検証）: 提案: 統合後削除可とした宣言は、各CASEに記した観測を先に実経路へ追加し、対象となる失敗条件と保存状態を照合する。

## Follow-up

- なし
