# R2-W10-revalidation-review 実行Summary

- Task: R2-W10-revalidation-review
- Worker: slot-2
- Attempt: eed6138a-441d-45bc-9ae6-5708748c40ea
- Outcome: completed
- Execution Repository: workflow
- Updated At: 2026-12-21T01:33:38.699Z

## 実行結果

AWOP-17-14-C27の14ファイルを静的レビューし、再選択後に処理が停止する欠陥を4件確認しました。対象別の旧版失効、元のブランチへの復帰、差分・承認範囲・競合の照合、検証・評価結果と影響範囲の対応付けは実装されています。変更なしの再評価、別対象の統合確認待ちと自動修正、旧受領からの再検証に修正が必要です。

## 変更Path

- なし

## 検証

- git branch --show-current: phase-2/r2-w10 を確認。
- git diff --no-ext-diff ed44b74109d0 -- src tests Cargo.toml Cargo.lock: 追跡済み11ファイルの差分を確認。依存関係とDBスキーマの変更はありません。
- git ls-files --others --exclude-standard -- src tests Cargo.toml Cargo.lock: 新規3ファイルの revalidation.rs、submission_review.rs、tests/support/submission.rs を確認。合計14ファイルです。
- nl -ba -w1、rg -n --heading による要件・SQL・呼び出し元・試験コードの照合: C27、C22、C24、C5と指定要件、既存マイグレーションを照合。専用DB19件・単体101件の成功は依頼時に提示された結果です。今回のレビューでは実行、ビルド、DB操作を行っていません。

## Findings

- 報告（未検証）: [P1] 変更なしの再評価で再開不能になる証跡の重複を防ぐ — src/execution_result/revalidation.rs:185-194。2対象のAが変更なしで合格し、Bが未完了の間にAの提出先を変更して再び変更なしで合格すると、旧命令は失効しますが旧TASK_WORKFLOW_NO_CHANGESは残ります。src/execution_result/snapshot.rs:285-297は評価結果IDごとに証跡を追加し、初回だけ計画済みの影響範囲を退避します。その後に中断すると、src/resume_persistence.rs:395-398,460-484は同じ実行・対象の証跡が厳密に1件であることを要求し、2件あるため再開を拒否します。旧証跡の退避内容を引き継ぎ、現行版を一意に識別できるようにしてください。C24の再開条件とC27の対象別再検証に関わります。
- 報告（未検証）: [P1] 別対象の統合確認待ちを再選択後に復元する — src/execution_result/revalidation.rs:195-215。Aが変更なし、Bが変更ありで、Bの追跡PRが未統合のためWAITINGになった後、Aの提出先を変更するとタスク全体のwaiting_infoが消えます。Aの再評価後、src/execution_result/snapshot.rs:378-414は変更ありのBが残るためREVIEWに戻すだけで、Bの保存済み未確定結果を再判定しません。src/integration_result.rs:206-223の対象取得とsrc/integration_confirmation/request.rs:90-99の手動確認はWAITINGを要求するため、担当者がBの確認を続けられません。再検証完了時に他対象の有効な統合結果を再集約してください。requirements/04-workflow.md:213-215に反します。
- 報告（未検証）: [P2] 別対象の修正工程を理由に再選択を拒否しない — src/execution_result/revalidation.rs:154-171。Aの検証命令が発行済みでBだけが検証不合格となり、自動修正に進むと、src/execution_result/replan/implementation.rs:153-173が共有タスクの工程をIMPLEMENTINGに変更します。この間にAを再選択すると、A自身の修正命令の有無を調べる前に158行目で拒否されます。Aの命令を発行した直後にBが修正へ移った場合も、src/execution_result.rs:79-84の共有工程条件でAの検証・評価結果を受理できません。対象別の修正状態と発行済み命令を照合し、別対象の進行だけで拒否しないようにしてください。tests/support/receipt_resume.rs:296-329はAの評価を先に終える順序だけを確認しています。
- 報告（未検証）: [P2] 旧受領で選択を固定していない検証命令から新しい検証を発行できるようにする — src/execution_result/revalidation.rs:145-147。移行前にVALIDATEが発行され、提出先の固定証跡がない実行では、本人が旧受領を確認してから版2へ変更しても、直前の固定証跡が必須のため再検証を拒否します。control-planeのprisma/migrations/20261218050000_legacy_submission_confirmation/migration.sql:58-68は進行中の旧受領を移行対象とし、crates/awop-control-plane/src/task_submission/legacy.rs:152-159,171-203,224-248は既存の照合が成立しない場合も本人確認を保存できます。確認済み旧受領に限り、元の実装結果と現在の作業ブランチを再照合して新規の検証を発行する経路が必要です。旧結果の流用は引き続き拒否してください。requirements/04-workflow.md:149とdetailed-design/sequence/README.md:92-98が根拠です。

## Follow-up

- 変更なしの再選択後に中断・再開するケースと、再検証不合格後の修正で変更ありに転じるケースを専用DBで確認してください。後者ではsrc/execution_result/snapshot/impact_context.rs:59-88が必要とするPLANNED行の復元も確認対象です。
- 別対象が統合確認待ち、結果受領中、自動修正中の各時点で再選択し、順序を入れ替えて確認してください。tests/support/submission.rs:63-134の新規試験は両対象の初回審査が終わってから再選択しています。
- 完了通知の応答消失後は、既存結果の照合を新規結果の受付条件と分けて確認してください。src/execution_result/done/reflection.rs:403で完了時に実行版が進むため、src/integration_result.rs:140-143の現行版照合は完了後に成立しません。tests/support/completion.rs:421-437は保存APIを直接再送しており、受付からの再送成立は未確認です。
- C5の依存先であるAWOP-17-14-C28、AWOP-17-14-C29で、検証命令に固定した提出先の伝達とRunnerが実測した比較記録の返却を確認してください。C5のチケット12,22,53行目に依存関係と結合条件があります。両チケット本文は読取範囲外のため、個別の担当分担は未確認です。
- C5では提出先更新・record_submission・reverify_submission、および検証結果受領・record_submission_diffをそれぞれ同一トランザクションで確定し、途中失敗時の全取消しを確認してください。既存のprisma/migrations/20261218040000_finalizer_submission/migration.sql:147-204のトリガーが命令とスナップショットの挿入時に選択を固定するため、保存順序が重要です。
