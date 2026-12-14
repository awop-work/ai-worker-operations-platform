# R2-W00-proposals-review 実行Summary

- Task: R2-W00-proposals-review
- Worker: slot-3
- Attempt: fbb7e2eb-e9d5-497c-aff0-7eabbb29e049
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T07:32:50.671Z

## 実行結果

物理設計案を既存の移行SQLと照合し、再送結果の照会、改善Taskの特定、再発判定、復元時の実行枠解放に4件の設計上の指摘があります。報告2件・提案1件・出典3リンクを保持する構造、並行採用の排他、承認前後の公開範囲は要件と整合しています。後続実装やDB移行を完了済みとする記載はありません。

## 変更Path

- なし

## 検証

- git --no-optional-locks status --short --untracked-files=all -- <指定されたspecファイル>: 指定範囲に変更14ファイル。未追跡ファイルなし。
- git diff HEAD -U0 -- <指定されたspecファイル>: 変更内容を確認し、レビュー終了時にも同じ差分であることを確認。
- git -C ../awop-control-plane diff --stat 82266bea7c -- prisma/migrations: 設計の照合版との相違なし。移行SQL81件、CREATE TABLE 89件、DROP TABLE 5件を確認。
- rg -n --heading および nl -ba -w1 による指定要件・設計・移行SQLの静的照合: 既存の複合キー、状態制約、実行履歴、契約版、採用・再送・復元の処理経路を確認。実装、DB操作、ビルド、テストは依頼範囲外のため未実施。

## Findings

- 報告（未検証）: [重要] detailed-design/api/README.md:380-381,393,105-108。解析予約の保存後に202応答を失うと、依頼者は解析IDを取得できません。照会には解析IDが必要で、保存結果が不明な間は再送禁止です。detailed-design/database/README.md:473,490には操作記録がありますが、Webから元の操作IDで確定結果を照会する経路がありません。新しい操作IDで再実行すると別予約になり得ます。本人と現在の権限を照合して操作IDから予約を復元できる照会方法、または同一操作の安全な再照合手順を定めてください。
- 報告（未検証）: [重要] detailed-design/database/README.md:482-483,498、detailed-design/api/README.md:388-389。依頼と承認版だけでは、同一計画に属する調査Taskと実装Taskのどちらが検証項目を担当するか決まりません。requirements/03-request-contract.md:169-178,229では同一計画から両方を作成でき、個別の実行範囲も異なります。awop-control-plane/prisma/migrations/00000000000001_awop_table_definitions/migration.sql:260-276,356-372でも、Taskは計画を、ExecutionはTaskと契約版を参照するだけです。結果未登録時には対象外のTaskと未実施の改善Taskを区別できません。計画検証時に承認版・項目と担当Taskの対応を確定し、結果保存と照会の両方で使う設計が必要です。
- 報告（未検証）: [中] detailed-design/database/README.md:477,492,500。改善版を使った後に同じ原因の問題が再発し、今回は別の修正が必要になった場合、原因と修正の組が異なるため別提案になります。再発判定にも同じ提案IDを要求すると、元の改善の適用記録に到達できません。requirements/15-improvement-proposals.md:102およびrequirements/17-second-release.md:275の判定基準は同一原因と改善版の使用です。提案をまとめる条件と再発を照合する条件を分け、同一Project・原因・対象・適用版から元の改善との関係を確認できるようにしてください。
- 報告（未検証）: [中] detailed-design/database/README.md:472,488,504。解析が枠を保持している時点のバックアップを復元すると、旧世代の解析行も復元されます。runner_id単独の部分一意索引は世代を区別せず、旧予約を再利用しないだけでは保持行が残ります。requirements/12-acceptance-scenarios.md:252-258では復元後も同じRunner IDを使用できます。旧解析の終了通知を受け付けない状態で、新規解析や通常受領が枠を取得できなくなるため、復元世代の更新時に旧世代の解析を失効させ、保持枠を解放してから受付を再開する順序を明記してください。
- 報告（未検証）: [確認済み] detailed-design/database/README.md:468-481,490-494ではProjectを含む操作・連番の主キー、報告と発生記録の対応、原因・修正の一意性、提案とTaskの一意性を分離しています。A/BとB/Cの両報告を保存し、Bのリンクを共有できます。採用行の部分一意索引、提案行のロック、依頼との同時確定、取り下げ後の採用履歴保持はrequirements/12-acceptance-scenarios.md:431-433と整合しています。
- 報告（未検証）: [確認済み] detailed-design/api/README.md:385-399、detailed-design/ui/README.md:489-497は出典の元の閲覧権限、非公開依頼の存在の保護、承認後も会話を公開しない条件を維持しています。既存SQLのrequests.withdrawn_atとstatus制約にも対応しています。detailed-design/database/README.md:496,502-504は承認版の保存、既存行を変更しない移行、DDL失敗時のロールバック、採用後の旧処理への切り戻し禁止を明示しています。
- 報告（未検証）: [未確認] 公表済みProtocolの原本は指定読取範囲外です。detailed-design/api/README.md:370-376,401の照合記録と未決事項までを確認しました。実DBでの競合・失敗復旧、既存データの移行、実際の認可応答は後続実装の検証事項です。AWOP-17-18-C1はIN_PROGRESS、C6はBACKLOGであり、今回の文書は設計案と既存定義を区別しています。

## Follow-up

- 設計承認前に、操作IDによる保存結果の照会、検証項目と担当Taskの対応、修正内容が変わった再発の照合、復元時の旧解析枠解放をDB・API設計に反映し、上記条件で再照合してください。
