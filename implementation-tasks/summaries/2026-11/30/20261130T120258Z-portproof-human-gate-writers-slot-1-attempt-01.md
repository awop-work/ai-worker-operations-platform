# portproof-human-gate-writers 実行Summary

- Task: portproof-human-gate-writers
- Worker: slot-1
- Attempt: d039aa93-18d6-4f91-b137-9134c861e105
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T12:02:58.375Z

## 実行結果

指定範囲の静的調査では、26d9455に、候補承認者をreasonの旧フィールドだけで保存する通常のHumanGate作成・更新経路は見つからなかった。81a55d6のserializerは旧フィールドを読むが、一覧のDB絞り込みはcurrentApproverIdのみを使う。外部移行データの有無や形は確定できない。

## 変更Path

- なし

## 検証

- git grep / git show で26d9455および81a55d6の指定範囲を静的確認: 完了。テストやDB接続は実行していない。

## Findings

- 報告（未検証）: 観測事実 — 製品の直接作成: 26d9455のspecification conflictはsrc/control-server/gate/specification-conflict-gate-repository.ts:140、:163、:463でcurrentApproverIdを保存し、管理者への未割当は同:258、:598で明示的なnullを保存する。map change approvalはsrc/control-server/persistence/map-change-approval-gate-repository.ts:305、:315、:458でcurrentApproverIdを保存する。workflowの2経路もsrc/control-server/workflow/task-workflow-production-continuation.ts:241、:248、:298、:306でトップレベルのcurrentApproverIdを保存する。これらの既存行更新も旧フィールドだけのreasonを生成しない。
- 報告（未検証）: 観測事実 — その他のPrisma更新: src/control-server/persistence/human-gate-decision-repository.ts:796は4種類の承認者フィールドのうち1つだけを受け付け、同:993、:1279は既存reasonを展開したうえでcurrentApproverIdを追加して更新する。したがって、既に旧フィールドだけの行が存在すれば、操作後に旧フィールドとcurrentApproverIdが共存する行は作り得るが、旧フィールドだけの行の新規作成元ではない。resubmissionはsrc/control-server/persistence/human-gate-resubmission-repository.ts:348でcurrentApproverIdを要求し、同:471、:618で更新する。
- 報告（未検証）: 観測事実 — migrationとfixtures: prisma/migrations/00000000000001_awop_table_definitions/migration.sql:394はreason JSONBのテーブルを定義するが、指定範囲のSQL migrationにhuman_gatesへの挿入・承認者移行書込は見つからなかった。旧名のみの形はtests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts:48でserializerに渡すメモリ上のテストデータとして確認できる。tests/fixtures/awop-12-02-control-plane/index.ts:1007にはPrismaのfixture一括作成があり、製品書込とは区別する。指定範囲で旧名のみの永続fixtureを確認したわけではない。
- 報告（未検証）: 観測事実 — 81a55d6の読み取り: src/app/api/projects/[projectId]/human-gates/route-serialization.ts:148、:523はcurrentApproverId、approverId、approverUserId、assignedApproverIdの最初に存在する値を使い、明示的nullも優先する。一方、src/control-server/persistence/human-gate-read-repository.ts:202は一覧の承認者条件にcurrentApproverIdだけを使用する。旧名のみの行は承認者本人という理由だけでは一覧に入らないが、Task担当者条件など別の条件で取得されればserializerは旧名を解釈できる。
- 報告（未検証）: 未解決 — 外部移行データや既存DBの実データは調査対象に含まれず、存在、件数、生成元、実際のJSON形状は確定できない。スキーマはreasonをJSONBとして許容するため、静的な製品書込の調査だけでは外部由来の旧名のみの行が存在しないとは結論できない。

## Follow-up

- なし
