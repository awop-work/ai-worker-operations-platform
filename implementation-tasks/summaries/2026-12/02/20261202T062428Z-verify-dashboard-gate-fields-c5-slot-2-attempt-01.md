# verify-dashboard-gate-fields-c5 実行Summary

- Task: verify-dashboard-gate-fields-c5
- Worker: slot-2
- Attempt: bdb89817-ee01-419a-b93e-3b8deaf235fb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T06:24:28.028Z

## 実行結果

指定された5コマンドはすべて終了コード0でした。Map承認の旧シリアライズ試験とRustの各1試験は成功しましたが、旧Integration試験は名前フィルターに一致せず、ファイル単位の成功表示だけでした。また、RustのIntegration出力を組み立てる共通関数は指定されたread scope外のため、全キーの値の比較は完了していません。ファイルは変更していません。

## 変更Path

- なし

## 検証

- node -e 'const path=require("node:path"),os=require("node:os"),{spawnSync}=require("node:child_process");const dir=path.join(os.homedir(),"dev-agent-platform","runtime","awop","parity-complete.F2UXDS3n");const r=spawnSync(process.execPath,["--test","--test-name-pattern","projects confirmed|serializes the Dashboard approval contract",...["oracle-cases/dist/tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.js","oracle-cases/dist/tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.js"].map(x=>path.join(dir,x))],{stdio:"inherit"});process.exit(r.status??1);': 終了コード0。表示上2 pass、0 fail、0 skip。ただし1件はIntegration試験ファイル単位の成功表示で、固定TSの個別テスト名2件はいずれもフィルターに一致しない。Map承認の「serializes the Dashboard approval contract」は1件実行・成功。Integrationの個別ケース成功とは扱えない。
- node -e 'const path=require("node:path"),os=require("node:os"),{spawnSync}=require("node:child_process");const dir=path.join(os.homedir(),"dev-agent-platform","runtime","awop","parity-complete.F2UXDS3n");const r=spawnSync(path.join(dir,"target","debug","deps","awop_control_plane-55318cf6be64ffef"),["browser_dashboard::integration::tests::","--test-threads=1"],{stdio:"inherit"});process.exit(r.status??1);': 終了コード0。1 pass、0 fail、0 ignored、163 filtered out。WAITING時の候補、waitingInfo、integrationConfirmed=false、doneEligible=falseと、offline時のREVIEW、confirmation=null、canConfirm=falseを確認。
- node -e 'const path=require("node:path"),os=require("node:os"),{spawnSync}=require("node:child_process");const dir=path.join(os.homedir(),"dev-agent-platform","runtime","awop","parity-complete.F2UXDS3n");const r=spawnSync(path.join(dir,"target","debug","deps","awop_control_plane-55318cf6be64ffef"),["browser_dashboard::map_approval::tests::","--test-threads=1"],{stdio:"inherit"});process.exit(r.status??1);': 終了コード0。1 pass、0 fail、0 ignored、163 filtered out。一致したconfirmed workflowの照合と、未確認・digest不一致時の失敗を確認。Map承認の全表示値を検証する試験ではない。
- git grep -n -F assert. 26d9455 -- tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts: 終了コード0。旧Integration試験の期待値と、16条件のevidence受理判定を確認。
- git grep -n -F 'fn ' 81a55d6 -- crates/awop-control-plane/src/browser_dashboard_integration.rs: 終了コード0。Rustのread、project_view、remote、および対象試験を確認。

## Findings

- 報告（未検証）: 旧Integration試験の名前は「Dashboard Task Read projects the D2 candidate and safe Snapshot/Commit metadata」と「Dashboard rejects mismatched integration evidence and preserves PR URL semantics」。指定パターンの「projects confirmed」は前者にも一致しない。前者の期待値はoutcome=WAITING、snapshotIdとevidenceIdがfixtureのID、候補IDが[evidenceId]、commitContentとremoteContentが出力されないこと。
- 報告（未検証）: 旧Integrationの条件別期待値は、source、outcome、snapshot、project、task、repository、branch、remote commit、integrated commit、methodの不一致を拒否し、MERGE、CHERRY_PICK、PR URL省略、HTTPS URLを受理、PR URL明示nullと非HTTPSを拒否すること。指定コマンドではこれらは実行されていない。Rust側の個別試験は別taskのevidenceを除外し、最新snapshot、offline、evidence不足を確認するが、旧16条件の網羅的な比較ではない。
- 報告（未検証）: 旧Map試験はreasonCode=MAP_CHANGE_APPROVAL_NODE_IDENTITY_UNCONFIRMED、rawProposalとrawLogが出力されないことを検証し、成功した。同ファイルの別試験には変更identifier=file:src/dashboard.ts、summary=src/dashboard.ts、evidence summary=Verified impact is available.、gateVersion=4、actions=[APPROVE, REJECT, RETURN]の期待値があるが、指定フィルターでは実行されていない。
- 報告（未検証）: Integrationトップレベル比較表。Rustの共通integration_viewはread scope外のため、直接確認できない値は「未確認」。
  | 旧キー | Rust対応・比較 |
  |---|---|
  | schemaVersion | integration_view由来、未確認 |
  | canConfirm | integration_viewに権限判定を渡す。offline試験ではfalse |
  | outcome | offline試験でREVIEW。通常時は未確認 |
  | taskState | integration_view由来、未確認 |
  | reasonCode | integration_view由来、nullを含め未確認 |
  | waitingInfo | 非offline時はtask.waitingを設定。Rust試験で一致、旧fixtureはreleaseAction=CONFIRM_INTEGRATION |
  | confirmation | 非offline時は候補を渡し、候補IDを確認。offline時null |
  | snapshot | 現在のVERIFIED_IMPACTから構築しsnapshotIdをevidence IDに設定。旧試験のID期待値に対応 |
  | evidence | 同名キーを設定。ID、source、projectId、taskId、snapshotId、repositoryId、baseBranch、commit SHA、method、digest、日時、outcome、PR情報を明示構築し、raw contentを含めない |
  | integrationConfirmed | Rust試験でfalse |
  | doneConditionsRechecked | integration_view由来、未確認 |
  | doneEligible | Rust試験でfalse |
  | reconfirmationRequired | integration_view由来、未確認 |
  | nextAction | integration_view由来、未確認 |
  | taskVersion | 旧serializerはenvelopeにある場合だけ出力。旧試験fixtureは直接projectionで省略。Rust側は未確認 |
- 報告（未検証）: Map承認トップレベル比較表。Rustは以下すべて同名キーを構築するが、指定Rust試験は表示全体の値を実行比較していない。
  | 旧キー | Rust対応・比較 |
  |---|---|
  | status | gate_status。旧fixture OPEN |
  | kind | MAP_CHANGE_APPROVALで一致 |
  | judgmentType | MAP_CHANGE_SET_BEFORE_DONE定数 |
  | humanGateId | gate ID。旧fixture human-gate-a |
  | gateVersion | gate version。旧fixture 4 |
  | currentApproverDisplayName | approver_nameの安全な文字列またはnull。旧fixture User A |
  | awaitingCurrentUser | actorとapproverのID比較。旧fixture true |
  | changeSet | 同名のID群とchanges。旧fixtureのNODE MODIFYのidentifierとsummaryに対応。Rustはchangesが空なら出力しない |
  | reasons | 同名配列。Rustは照合不一致を先に追加し、次にnode理由を追加するため、旧fixtureと同条件の実行比較は未確認 |
  | evidence | 同名配列。安全なsummaryを出力。空配列もあり得る |
  | matching | 同名のstatus、gitDiff、verificationRecord、verifiedImpact、nodeIdentity。Rustは前4項目をMATCHED/MISMATCHED、nodeIdentityをMATCHED/UNCONFIRMEDとする |
  | actions | [APPROVE, REJECT, RETURN]で一致。fixtureのESCALATEは出力しない |
  | reasonCode | Rustはreasonsの先頭。旧fixtureはNODE_IDENTITY_UNCONFIRMED。複数不一致時はCONSISTENCY_MISMATCHが先になるため同条件の値は未確認 |
  | requiresApproval | trueで一致 |
- 報告（未検証）: 旧Map serializerはchangesとreasonsの空配列を拒否し、evidenceの空配列を許容する。nullableな承認者名や変更summaryを受け入れる。Rustは変更summaryを安全な文字列として構築し、空changesを拒否する。旧Integration serializerはsnapshot、evidence、waitingInfo、confirmationなどのnullを扱い、canConfirm未指定をfalseとし、taskVersion未指定はキーを省略する。これらの全条件は指定試験で実行比較されていない。

## Follow-up

- 旧Integrationの実際のテスト名に一致するフィルターで既存JSを再実行し、16条件の結果を記録する。
- Rustの共通integration_view実装をread scopeに追加するか、その出力を同じfixtureで取得できる既存検証を指定して、未確認の全キーとnull・空項目を比較する。
