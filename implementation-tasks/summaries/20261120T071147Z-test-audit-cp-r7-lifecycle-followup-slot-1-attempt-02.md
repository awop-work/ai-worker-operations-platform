# test-audit-cp-r7-lifecycle-followup 実行Summary

- Task: test-audit-cp-r7-lifecycle-followup
- Worker: slot-1
- Attempt: 07aad54a-3a28-4a5d-8c65-3dac1459f1f3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:11:47.635Z

## 実行結果

静的調査で対象21ノードを個別に限定した。A–Fの正式定義が依頼文にも指定読取範囲で確認した先行報告にもないため、分類は全件Uのままとする。DB制約のみを根拠にFとは判定しない。テスト実行、変更、外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧・検索のみ: テストおよび実装は未実行。変更なし。

## Findings

- 報告（未検証）: 数え方: control-plane/tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:301-467,703-735 の対象は親3、生成子16、独立2の計21ノード。以下の行番号は同ファイル。:321の7種類の理由は子内ループであり別ノードではない。Uは分類定義不足または代替・互換性未確定であり、無価値を意味しない。
- 報告（未検証）: 親 :301 — U。4状態の子を登録する集約ノードで、独立した追加assertionはない。親自体のA–F上の扱いが不明。
- 報告（未検証）: 子 :309 RESERVED — U。無効理由 undefined、null、空、先頭空白、改行、257文字、数値7を拒否し更新・transactionなし。有効理由ではID・project・status・version条件のCASでIN_DOUBTへ、理由保存・version増加・Task ID消去を検査。直接入口の入力検証と通常復旧の安全性は分けて評価する。
- 報告（未検証）: 子 :309 IN_DOUBT — U。同じ7理由を拒否、有効理由では既存IN_DOUBTと既存理由を保持し無更新。再照合による未解決保持は :494-513 にあるが、直接入口の無効理由検証と同一ではない。
- 報告（未検証）: 子 :309 COMMITTED — U。同じ7理由を拒否し、有効理由でCOMMITTEDを返し無変更。終端状態の保護と、終端結果より先に理由を検証する順序の必要性は別。
- 報告（未検証）: 子 :309 RELEASED — U。同じ7理由を拒否し、有効理由でRELEASEDを返し無変更。終端保護と理由検証順序を区別し、完全代替は未確定。
- 報告（未検証）: 独立 :360 — U。UNKNOWN statusに有効理由と空理由を与え拒否、更新・transactionなし、理由getter読取0。異常行の拒否・無更新は安全結果だが、理由を読まない順序そのものの製品上の保証は確認できない。
- 報告（未検証）: 親 :386 — U。Task ID付き3状態の子を登録する集約で追加assertionなし。親の分類規則が不明。
- 報告（未検証）: 子 :393 RESERVED with Task — U。Task ID付きRESERVEDからIN_DOUBTへCASしIDをnullにし、Taskを作成しない。fixtureに対応Taskがないため実DBのFKを再現しない。非null IDの現実の発生経路と消去の互換上の必要性は未確定。
- 報告（未検証）: 子 :393 IN_DOUBT with Task — U。既存のID付きIN_DOUBTを返し無更新・未作成。schemaとmapperはこの形を許すが現行・旧データに実在するかは未確認。
- 報告（未検証）: 子 :393 RELEASED with Task — U。ID付きRELEASEDを返し無更新・未作成。prisma/models/worker-task-proposal.prisma:12-13 はTask作成後のfinalization失敗によるreleaseを明記しており互換性を単に不可能と扱えない。ただし本直接入口を通る実消費者は未確認。
- 報告（未検証）: 親 :429 — U。9種類の不整合行について子を登録する集約で追加assertionなし。親の分類規則が不明。
- 報告（未検証）: 子 :442 COMMITTED without Task — U。commit時刻あり・Task ID nullを拒否し、理由getter未読・無更新。migration 35のCOMMITTED Task必須制約には違反するがunknown入力・注入境界をDB制約だけで除外できない。
- 報告（未検証）: 子 :442 COMMITTED without commit time — U。Task IDあり・commit時刻なしを拒否、理由getter未読・無更新。migration 34の状態制約違反だが、:373-410のR6 readProposal試験は別入口であり完全代替とは断定しない。
- 報告（未検証）: 子 :442 COMMITTED with release time — U。Task IDとcommit・release両時刻ありを拒否、理由getter未読・無更新。DB制約違反だが直接入口の拒否とR6別入口の検査を同一視しない。
- 報告（未検証）: 子 :442 RELEASED without release time — U。release時刻なしを拒否、理由getter未読・無更新。DB制約とR6別入口の類似検査のみではFや重複と断定できない。
- 報告（未検証）: 子 :442 RELEASED with commit time — U。commit・release両時刻ありを拒否、理由getter未読・無更新。DB制約違反と直接入口の防御を区別する。
- 報告（未検証）: 子 :442 RESERVED with commit time — U。commit時刻ありを拒否、理由getter未読・無更新。異常入力をDBだけに限定できず、同一入口の代替は未確認。
- 報告（未検証）: 子 :442 RESERVED with release time — U。release時刻ありを拒否、理由getter未読・無更新。同じくDB制約だけでは直接unknown入力を排除できない。
- 報告（未検証）: 子 :442 IN_DOUBT with commit time — U。Task IDとcommit時刻ありを拒否、理由getter未読・無更新。ID自体は許容されるが時刻は制約違反、fixtureはTask未登録でFKも再現しない。
- 報告（未検証）: 子 :442 IN_DOUBT with release time — U。Task IDとrelease時刻ありを拒否、理由getter未読・無更新。前ケースと同様、異常時刻とfake fixtureのFK不整合を区別する。
- 報告（未検証）: 独立 :703 — U。独立closureのfence、同一start Promise、注入repositoryのreceiver・差替え、未設定のfail-closedを検査。fence隔離・閉鎖という安全結果とPromise・関数同一性やreceiverという互換／実装詳細は別。:578-625のfence検査はこの組合せの完全代替とは確認できない。
- 報告（未検証）: 制約と互換性: control-plane/prisma/migrations/00000000000034_awop_04_03_durable_proposal_reservation/migration.sql:27-31 はstatusと時刻の組合せを制約。00000000000035_awop_04_03_task_handoff_integrity/migration.sql:4-27,30-47 は旧行のCOMMITTED Task欠落・参照欠落を導入時に拒否し、COMMITTED Task必須と同一project FKを追加する。非COMMITTEDのTask IDは必ずしもnullではない。制約導入前や復元後の実データの存在は未確認。
- 報告（未検証）: 呼出しと比較: control-plane/src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:599-619,984 は直接メソッドを返し、mapper後に理由検証する。一方 :805-837 の実際の再照合はmarkInDoubtDirectを呼ぶ。静的検索でsrc内の直接メソッド呼出しは見つからないが、動的・外部利用の不存在は証明しない。control-plane/tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts:373-410 は8状態で別のreadProposal入口を検査する。
- 報告（未検証）: 要求と検証の限界: spec/implementation-tasks/04-workflow/tickets/AWOP-04-03-R7-pr18-reserved-reconciliation.md:36-52 と AWOP-04-03-R10-pr18-in-doubt-reconciliation-fence.md:37-41,50-55 は安全停止と未解決維持を要求する。対象unit :237-298,494-533 と control-plane/tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts:431-479,485-564 は関連結果を扱うが、全て同一入口・異常入力の代替ではない。unit :107-109 のfake transactionはcallbackを実行するだけで実DBの原子性・rollback・競合を証明しない。
- 報告（未検証）: 指定baseline 926772ffe2e8b13644de942190671860012db6c7 は提示された開始時git情報の短縮HEADと整合するが、現在HEADとの完全一致は独立確認していない。実行結果、実DB状態、過去データ、動的利用は未検証。

## Follow-up

- ユーザーのA–F計画の各分類の正式な定義と、親集約ノードの分類規則を提示してください。提示後、上記21ノードを再分類できます。
- 必要なら、直接メソッドの利用契約と非null Task IDを持つ未完了・終端行の互換性について、許可された範囲で追加証拠を確認してください。
