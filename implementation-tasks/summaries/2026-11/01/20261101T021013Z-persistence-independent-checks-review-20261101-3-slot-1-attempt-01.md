# persistence-independent-checks-review-20261101-3 実行Summary

- Task: persistence-independent-checks-review-20261101-3
- Worker: slot-1
- Attempt: 28d924ab-521a-4b5c-9d9e-7d69cbf5fa0d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:10:13.783Z

## 実行結果

32件の一覧候補を確認し、15ファイルすべての現行SHA-256が一覧と一致することを確認した。候補ごとの判断を記録したが、各owner内の短い複合条件を網羅的に調査できていないため、レビュー全体は未完了。以下の改善提案は保守性上の指摘であり、現行挙動の欠陥を確認したという意味ではない。

## 変更Path

- なし

## 検証

- 一覧の各対象ファイルについてSHA-256を計算し、inventoryと比較: 15ファイルすべて一致。行番号は一覧の現行ソースに対応する。
- テスト、DB、ネットワーク操作: 契約に従い実行していない。

## Findings

- 報告（未検証）: 共通の実装上の注意: 提案する分離では、元の左から右への短絡評価、プロパティgetterの読取回数と順序、同じエラー・戻り値、transaction境界を維持する。特に認可・identity・stale判定のどの条件も削除しない。
- 報告（未検証）: task-impact-workflow-mapping.ts:59 identifier は同一文字列の型、長さ、正規化、禁止文字の検証なので現状維持。:209 toSnapshot はproject、snapshot、task、map versionの独立した照合を同じ例外にまとめており、各照合を順序どおり明示する改善候補。近傍:182のevidenceKind/sourceKindも独立した判定。
- 報告（未検証）: task-impact-workflow-mapping.ts:271 toImpact はprojectと各関連recordのidentityを既に名前付きで表しているが、なお一つの長いguardに束ねている。各既存predicateを順に検査し、各predicate内部のproject IDと対象IDの短い複合照合も意味単位で確認する改善候補。不整合の拒否を維持する。
- 報告（未検証）: task-impact-workflow-mapping.ts:365 assertSnapshotImpact、:408 integrationMatchesSnapshot はproject、task、impact、snapshot/map version、repositoryの別identityを各々順序どおり分離する改善候補。誤ったscopeや証拠の受理を防ぐ各比較を残す。
- 報告（未検証）: task-impact-workflow-mapping.ts:434 assertSnapshotMatchesCurrent はrepository、branch、commit、digestの独立した現行性判定を分離する改善候補。近傍:425のcontract versionとdigest、:444の二つのimpact digest比較も別の照合として扱い、stale errorの優先順位を保つ。
- 報告（未検証）: membership-repository.ts:588、:590 membershipDataFromMutation はそれぞれroleとstatusについて、期待値の有無とmutation値の一致を表す単一フィールド規則なので現状維持。:695 assertProjectAccessCallbackResult は同じoutcomeの許容値列挙なので現状維持。:730 createMembershipRepository は任意portのshape確認と少なくとも一つのcallbackが存在するという一つの能力条件であり、callbackのOR代替はまとめて維持する。
- 報告（未検証）: cancel-review-repository.ts:196 safeText と:212 version はそれぞれ単一値の型・値域検証なので現状維持。:654 decide はassignee、membershipの存在、project/user identity、active/left状態を一つのguardに混在させている。認可に関わる各条件を元の順序で分離し、同じSTATE_CONFLICTとtransaction内の再検証を維持する。
- 報告（未検証）: remote-cancel-handoff-support.ts:521、:524、:526 assertStoredIdentity はそれぞれ複数のproject/review/task/execution、operation/action/sequence/dependency、対象別expected versionを束ねている。各record identity、操作、versionの独立照合を順に明示する改善候補。近傍:523のsnapshotとbindingも別identityとして扱う。すべて同じpersistence errorを維持する。
- 報告（未検証）: baseline-draft-repository-transaction.ts:271、:272 translateDatabaseError は同じerror値のshape narrowingとコード比較であり、P2002とP2034は別の既存分岐。現状維持し、error.codeのgetter評価回数と各エラーへの変換優先順を変えない。
- 報告（未検証）: human-gate-resubmission-repository.ts:584、:604 resubmit はそれぞれmembershipとpermissionについて存在、複数identity、状態、versionを束ねている。各条件を順序どおり分離し、同じINPUT_INVALID、認可再確認とtransactionを維持する。失効済み権限や古いversionの受理を防ぐため、確認自体を省略しない。
- 報告（未検証）: pairing-code-store.ts:405 toPairingCodeRecord はregisteredRunnerIdが存在する場合のID形式と許可statusという異なる規則。存在条件の内側で形式とstatusを順に検査する改善候補。近傍:359のdigest、purpose、versionも独立フィールドの検証候補。:538 createPairingCodeStore はoptions自体のshapeとoptions.nowの検証を順に分ける候補で、nowの既存の短絡とgetter読取を維持する。
- 報告（未検証）: remote-cancel-handoff-repository.ts:437 recordResult はresult ID、status、sequence、payload digest、evidence ID/digestの独立した再送一致条件。現行の全一致時だけfollow-upする動作と、最初の不一致でconflictになる短絡順を保って明示する改善候補。:622 recordRunnerResult はoperation/task/snapshot/bindingのidentityを分離する候補。近傍:624-626もactionとsequence、payloadとdispatch attempt、runner identityとsession存在の別条件であり、stale拒否とtransaction内の順序を保つ。
- 報告（未検証）: task-contract-version/store.ts:801 appendReapproval は入力shapeの確認後に一つのcontractRootIdのown-property・nullish状態を確認する規則であり現状維持。:828 readLatestPending はroot ID優先、なければrequest ID、両方なしはinvariant errorという三方向の選択。nested ternaryを同じtransaction内の明示的な分岐にする改善候補で、問い合わせ・例外の順序を保つ。
- 報告（未検証）: artifact-repository.ts:140 createArtifactRepository はoptionsのshapeとvolumeのput/read/delete能力を混在させている。shape確認後、各能力を順に検査する改善候補。volumeへのoptional accessと後続getterの既存評価順、同一invariant error、先行するcleanup capability検査を維持する。
- 報告（未検証）: contract-draft/contract-draft-repository.ts:1146 read はrow不在、project identity、指定されたrequest identityを順に分離する改善候補。すべてnullを返し、他projectの存在を露出しない動作を維持する。
- 報告（未検証）: invite-repository.ts:595 createInviteRepository はoptionsのshapeとnowの型という別判断を分離する改善候補。options.nowの既存の短絡とgetter読取回数、INPUT_INVALIDを維持する。
- 報告（未検証）: project-settings-update-repository.ts:280 createProjectSettingsUpdateRepository はoptions、client transaction能力、audit append能力を混在させている。順序を保って依存先ごとに検査する改善候補。audit portを必須とすることと同一TypeErrorを維持する。
- 報告（未検証）: runner-cli-availability-repository.ts:315 projectRunnerCliAvailability はsession ID、stored session ID、heartbeatの異なる不在判定を束ねている。heartbeatAgeMsはheartbeatから導かれるため、その同一値のnarrowingと合わせて扱う。近傍:292のrunner IDとclock、:296のsessionとstored、:307の二つのgeneration、:334のrunnerとsession identityも独立した短い照合として分離候補。いずれもUNKNOWNに倒すfail-closed動作と読取順を維持する。
- 報告（未検証）: worker-task-proposal-reservation-reconciliation.ts:318 createWorkerTaskProposalReservationReconciliation は明示repository優先、なければclientから生成、clientもなければnullという選択。nested ternaryを明示的な分岐にする改善候補。repository生成は元と同じ条件で一度だけ行う。
- 報告（未検証）: 要件上の安全境界として、requirements/10-deployment-and-quality.md:97はproject間分離、:124は異なるrestore generationからの更新拒否を要求する。requirements/07-conflict-and-gates.md:323は無効化されたExecutionからの更新拒否を要求し、:327は検証snapshotとremote内容の差異をCancel Reviewへ送ることを要求する。これらの確認を構造整理で弱めない。
- 報告（未検証）: 確認できた範囲では、一覧候補のうち単一フィールドの型・値域と許容status列挙は機械的に分割する根拠がない。複数フィールドを含む候補は、同じDTOまたは同じエラーを返すことだけを理由に一つの判断とは扱わない。

## Follow-up

- 各ownerの関数全体と短い複合条件を網羅的に再確認し、未記載箇所の判断を追加する。特に大きいrepository factory内の各operationは今回の確認が限定的。
- 実装に進む場合は対象ごとの既存テストを特定し、identity不一致、権限失効、stale・再送、エラー優先順、transaction rollbackを該当するunit／専用DB integrationで検証する。今回、既存テストが各提案を十分に保護するかまでは確認していない。
