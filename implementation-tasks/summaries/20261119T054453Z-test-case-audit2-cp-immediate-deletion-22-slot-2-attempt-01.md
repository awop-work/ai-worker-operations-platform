# test-case-audit2-cp-immediate-deletion-22 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-22
- Worker: slot-2
- Attempt: e9155f8d-1cf1-4ab7-8a37-59e65c34acec
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:44:53.546Z

## 実行結果

固定コミットを確認し、指定30宣言を一度ずつ報告した。現状で残す17件、未判定13件。未判定は製品経路と固定の代替について同等性の照合が不足している。旧台帳の停止証拠テストに関する説明には、テスト本体と異なる点があった。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認。テストやDB操作は実行していない。
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|92|残す|コメントのみのRETURN後、空Evidenceで再提出し条件を解除できることを通常検証で確認する。台帳記載の代替はDB条件付き。|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:92; tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:563; .github/workflows/ci.yml:35: 静的確認
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|111|残す|担当解除後の旧担当者の判断拒否、Admin再割当と履歴を確認する。台帳記載のDB代替は通常検証と同じ入口ではない。|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:111; tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts:434; .github/workflows/ci.yml:35: 静的確認
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|177|残す|RETURN、null担当解除、RESUBMITの有効入力を受け付けるparserの観測があり、通常検証で同条件の固定代替を確認できていない。|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:177; tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:563; .github/workflows/ci.yml:35: 静的確認
- CASE|tests/unit/awop-09-19-c8-personal-runner-contract.test.ts|252|残す|CLI projectionの有無と不正なRunner項目・別Projectの拒否を確認する。既存CLI単体ケースがこれら全入力を代替するとは確認できない。|tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:252; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:411; src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts:68: 静的確認
- CASE|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts|153|残す|実際の永続化例外を503と固定本文へ変換する観測がある。台帳のDB代替は通常検証で実行されない。|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:153; tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:60; .github/workflows/ci.yml:35: 静的確認
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|100|残す|同一Executionの監査再送で同じ記録を返し1件に保つ。DB代替は通常検証と同じ入口ではない。|tests/unit/awop-09-21-c10-control-provider-policy.test.ts:100; tests/integration/awop-09-21-c10/control-provider-policy.test.ts:465; .github/workflows/ci.yml:35: 静的確認
- CASE|tests/unit/awop-09-21-c10-control-provider-policy.test.ts|132|残す|既存Executionについて異なるProviderへの差替えを拒否する。100行は同一入力の再送であり、この差替え条件を検査しない。|tests/unit/awop-09-21-c10-control-provider-policy.test.ts:100; tests/unit/awop-09-21-c10-control-provider-policy.test.ts:132; tests/integration/awop-09-21-c10/control-provider-policy.test.ts:478: 静的確認
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|56|残す|OFFLINE Runnerに現在Sessionと保存済み報告が残る場合もUNKNOWNにする。136行の表にはOFFLINE入力がない。184行は観測値を読ませない別入力。|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:56; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:136; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:184; src/control-server/persistence/runner-cli-availability-repository.ts:249: 静的確認
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|128|残す|親102行の各不正・欠落入力を実行しUNKNOWNを検査する子テスト宣言。これをそのまま削ると表の検査が消える。|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:102; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:128; src/control-server/persistence/runner-cli-availability-repository.ts:232: 静的確認
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|158|残す|認証状態、Session binding、heartbeat境界の各入力と期待値を実行する子テスト宣言。削除だけでは表の観測が消える。|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:136; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:158; src/control-server/persistence/runner-cli-availability-repository.ts:232: 静的確認
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|93|未判定|Sessionに結び付いたclaim、受領、再送時DUPLICATEを確認。DB統合ケースにも受領と重複の観測があるが、全入力と入口の同等性を確認できていない。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:93; tests/integration/awop-09-21-c14/conversation-delivery.test.ts:583; tests/integration/awop-09-21-c14/conversation-delivery.test.ts:968; .github/workflows/ci.yml:84: 追加照合が必要
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|134|未判定|同時受領でhandlerが二重適用されないことを確認するが、この宣言はメモリstore経路を使う。製品DB経路で同じ同時入力を検査する固定代替を確認できていない。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:134; src/control-server/runner-transport/request-conversation-transport.ts:641; src/control-server/request/request-production-composition.ts:627: 追加照合が必要
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|168|未判定|別commandで同じresult IDを同時使用したときの拒否を確認する。メモリstore以外の現行呼出元と同条件の固定代替を確認できていない。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:168; src/control-server/runner-transport/request-conversation-transport.ts:697; src/control-server/request/request-production-composition.ts:627: 追加照合が必要
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|213|未判定|handler失敗後に再送できることをメモリstoreで確認。DB統合ケースにも失敗後の再送があるが、残る共通処理と入力条件の同等性を確認できていない。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:213; tests/integration/awop-09-21-c14/conversation-delivery.test.ts:999; src/control-server/runner-transport/request-conversation-transport.ts:692; .github/workflows/ci.yml:84: 追加照合が必要
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|231|未判定|古いSessionのclaim拒否と新Sessionの空結果を確認する。DBケースとのbindingと再接続条件の差を十分照合できていない。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:231; tests/integration/awop-09-21-c14/conversation-delivery.test.ts:743; src/control-server/request/request-production-composition.ts:620: 追加照合が必要
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|261|未判定|古いSessionと別ProjectのResultをhandler実行前に拒否する。DB代替で同じ二入力と副作用なしを確認できていない。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:261; tests/integration/awop-09-21-c14/conversation-delivery.test.ts:1182; src/control-server/runner-transport/request-conversation-transport.ts:630: 追加照合が必要
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|326|未判定|メモリstoreでの既存command再送と変更内容の衝突を確認する。製品compositionはDB storeを指定するが、残る共通処理と固定代替の同等性は未確認。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:326; src/control-server/request/request-production-composition.ts:627; tests/integration/awop-09-21-c14/conversation-delivery.test.ts:568: 追加照合が必要
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|351|未判定|同じidempotency keyで異なるcommand内容を送ると拒否する。326行も同じ候補なので、同時削除後に残るDB入口の同条件を確認する必要がある。|tests/unit/awop-09-21-c14-conversation-transport.test.ts:326; tests/unit/awop-09-21-c14-conversation-transport.test.ts:351; src/control-server/request/request-production-composition.ts:627: 追加照合が必要
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|474|残す|別Project・別ユーザー・別操作や認可例外でPlanを読めてもreview不可とする。近接452行は単一の権限拒否のみで、表の各条件を代替しない。|tests/unit/awop-09-21-c16-plan-route.test.ts:452; tests/unit/awop-09-21-c16-plan-route.test.ts:467; src/control-server/request/request-plan-control.ts:2022: 静的確認
- CASE|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts|173|残す|不正signal、reason、追加field、statusを含む停止証拠を拒否する。旧台帳は全入力にresultStatusがないと記載するが、実際の183行はsafeSummaryにFAILEDを渡しており、実装の証拠検査へ到達する。|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:173; tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:183; src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:30: 静的確認
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|241|残す|Bearer欠落・不正値とSession不一致を401にしreadへ進めない。202行は認証依存がnullを返す別条件であり、これらの入力を代替しない。|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:202; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:241; src/app/api/runner/v1/tasks/read/route-implementation.ts:61: 静的確認
- CASE|tests/unit/awop-09-23-member-removal/project-member-removal.test.ts|92|残す|membership更新競合を安全なVERSION_CONFLICT結果へ変換するサービス境界を確認する。route側の競合結果変換は例外を出すサービス経路の代替ではない。|tests/unit/awop-09-23-member-removal/project-member-removal.test.ts:92; tests/unit/awop-09-23-member-removal/route.test.ts:270; tests/integration/awop-09-23-member-removal/member-removal.test.ts:858: 静的確認
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|241|残す|認可拒否を403とPROJECT_SCOPE_DENIEDに変換し削除を呼び出さない。Admin成功を確認する159行は拒否時の代替ではない。|tests/unit/awop-09-23-member-removal/route.test.ts:159; tests/unit/awop-09-23-member-removal/route.test.ts:241; src/app/api/projects/[projectId]/members/route-implementation.ts:619: 静的確認
- CASE|tests/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts|126|残す|参加者削除時にTaskとExecutionをWAITINGへ移し、待機理由と履歴を記録する。台帳記載のDB代替は通常検証と同じ入口ではない。|tests/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts:126; tests/integration/awop-09-23-member-removal/member-removal.test.ts:577; .github/workflows/ci.yml:35: 静的確認
- CASE|tests/unit/awop-10-03-c0-backup-generation.test.ts|216|未判定|旧合成入力の非復元候補判定に加え、削除記録の分離とchecksum順序を検査する。合成入口自体はsrc内の呼出元を確認できなかったが、共通生成処理の各観測が実captureの固定代替で維持されるか未照合。|tests/unit/awop-10-03-c0-backup-generation.test.ts:216; tests/unit/awop-10-03-c0-backup-generation.test.ts:308; src/control-server/backup/backup-generation.ts:381; src/control-server/backup/backup-generation.ts:559: 追加照合が必要
- CASE|tests/unit/awop-10-03-c0-backup-generation.test.ts|355|残す|削除済みArtifactに理由がない場合の既定理由をcaptureと生成結果で確認する。308行はこの欠落入力を使わない。|tests/unit/awop-10-03-c0-backup-generation.test.ts:308; tests/unit/awop-10-03-c0-backup-generation.test.ts:355; src/control-server/backup/backup-capture.ts:410: 静的確認
- CASE|tests/unit/awop-10-03-c0-backup-generation.test.ts|405|残す|Artifact取得後にDB側の整合点が変わるとcaptureを拒否する。479行は同一整合点での内容変化であり、異なる入力を検査する。|tests/unit/awop-10-03-c0-backup-generation.test.ts:405; tests/unit/awop-10-03-c0-backup-generation.test.ts:479; src/control-server/backup/backup-capture.ts:813: 静的確認
- CASE|tests/unit/awop-10-03-c0-backup-generation.test.ts|452|残す|DB取得後にArtifact側の整合点が変わるとcaptureを拒否する。405行は逆側の変化、479行は同一整合点の内容変化である。|tests/unit/awop-10-03-c0-backup-generation.test.ts:405; tests/unit/awop-10-03-c0-backup-generation.test.ts:452; tests/unit/awop-10-03-c0-backup-generation.test.ts:479; src/control-server/backup/backup-capture.ts:813: 静的確認
- CASE|tests/unit/awop-10-03-c0-backup-generation.test.ts|534|残す|保存・再読込に加え、保存行の宛先属性やDB payloadの改変を拒否する。台帳のDB代替が通常検証で同じ改変入力を扱うとは確認できない。|tests/unit/awop-10-03-c0-backup-generation.test.ts:534; tests/unit/awop-10-03-c0-backup-generation.test.ts:575; src/control-server/backup/backup-generation-persistence.ts:680; .github/workflows/ci.yml:35: 静的確認
- CASE|tests/unit/awop-10-03-c0-backup-generation.test.ts|769|未判定|旧合成prepareに他Projectのsnapshotと余分なfieldを与えて拒否を確認する。src内でprepareの製品呼出元は見つからなかったが、同じ検査の共通処理が現行capture入口から到達するか未照合。|tests/unit/awop-10-03-c0-backup-generation.test.ts:769; src/control-server/backup/backup-generation.ts:381; src/control-server/backup/backup-generation.ts:559; src/control-server/backup/backup-generation.ts:571: 追加照合が必要

## Findings

- 報告（未検証）: 旧台帳はsafe-stopの173行についてsafeSummaryにresultStatusがないとしているが、実際にはFAILEDが指定されている。したがって、その理由だけでは証拠検査に到達しないとは判断できない。
- 報告（未検証）: C14の既定production compositionは永続Operation storeを指定する一方、対象テストはメモリstoreを使う。各観測が共通の製品経路に必要か、DBテストが同じ条件を検査するかは個別照合が必要。

## Follow-up

- 未判定13件について、現行呼出元から各観測への到達性と、同時削除後にも残る代替の入力・assertion・CI入口を確認する。
