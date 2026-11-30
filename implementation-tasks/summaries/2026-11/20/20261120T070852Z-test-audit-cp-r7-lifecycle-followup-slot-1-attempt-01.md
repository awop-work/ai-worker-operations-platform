# test-audit-cp-r7-lifecycle-followup 実行Summary

- Task: test-audit-cp-r7-lifecycle-followup
- Worker: slot-1
- Attempt: e6eb28cd-800c-40f8-82bd-9e160c08d8a8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:08:52.048Z

## 実行結果

静的調査で旧Uの21ノード（親3、生成子16、独立2）を個別に確認した。ユーザーのA–F計画の正式な定義が提示されず、許可された読取範囲でも確認できないため、分類は全21件をUに明示的に限定する。DB制約だけを根拠にFや重複とは判定しない。テスト実行・ファイル変更・外部接続なし。

## 変更Path

- なし

## 検証

- 静的読取のみ: テスト・コマンド実行なし。指定baselineの現在HEADとの一致は独立確認できず、提示された開始時git statusと旧報告のみを根拠とする。実DB状態、過去データ、動的利用、実際のテスト成否は未検証。

## Findings

- 報告（未検証）: 共通の証拠: control-plane:tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:301-467,703-735。以下の行番号はこのファイル相対。前回報告 spec:implementation-tasks/summaries/2026-11/19/20261119T201235Z-test-audit-control-plane-batch-078-slot-1-attempt-01.md:12,29-48,57-63 は親と子を別ノードで数えている。子のループ内の理由値は独立テスト登録ではない。分類UはA–Fの定義不足による保留で、価値なしの判定ではない。
- 報告（未検証）: 親 :301 U — 4子の集約。自体は独立した追加アサーションを持たず、子の値を足し合わせた振る舞いを表す。
- 報告（未検証）: 子 :309 RESERVED U — 無効理由 undefined/null/空/先頭空白/改行/257文字/数値7を拒否、transaction・更新なし。有効理由では予約ID・project・status・versionでCASしIN_DOUBT、Task ID消去、理由保存、version増加を検査。正常な復旧経路にも安全性があるが、直接公開メソッドの理由検証と内部読取順の価値は分ける必要がある。
- 報告（未検証）: 子 :309 IN_DOUBT U — 同7理由を拒否し、有効理由で既存状態と理由を維持、書込みなし。内部再照合もIN_DOUBTを未解決に保持するが、直接メソッドの無効理由先行検証とは同じ境界ではない。
- 報告（未検証）: 子 :309 COMMITTED U — 同7理由を拒否、有効理由ではCOMMITTEDを返し行を維持する。終端状態を壊さない安全性と、理由を終端判定より先に検証する直接API固有の順序を同一視しない。
- 報告（未検証）: 子 :309 RELEASED U — 同7理由を拒否、有効理由ではRELEASEDを返し行を維持。COMMITTED同様、終端保持と理由検証順序は別の保証。
- 報告（未検証）: 独立 :360 U — UNKNOWN statusと有効・空理由をそれぞれ拒否し更新・transactionなし、理由getter読取0。異常行の安全拒否は意味がある一方、getterを読まない評価順そのものが製品要件である証拠はない。
- 報告（未検証）: 親 :386 U — Task IDを持つ3状態の子を集約、独立アサーションなし。
- 報告（未検証）: 子 :393 RESERVED with Task U — Task ID付きRESERVEDに有効理由を与えるとIN_DOUBTにしTask IDをnull化、CAS引数と行・Task未作成を検査。DB上は同一projectに実在Taskがあれば許容可能だが、fixtureにはTaskがないためFKを再現しない。既存ID消去の復旧上の必要性は確定しない。
- 報告（未検証）: 子 :393 IN_DOUBT with Task U — ID付き行でIN_DOUBTを返し変更・作成なし。schemaはこの形を禁止しないが、実際の書込み経路や旧データに存在することまでは確認できない。
- 報告（未検証）: 子 :393 RELEASED with Task U — ID付きRELEASEDを返し変更・作成なし。schemaとmapperは形を許容するが、現行・旧データの実在やこの直接APIの必要性は未確定。
- 報告（未検証）: 親 :429 U — 不整合9子の集約で、それ自体は独立アサーションなし。
- 報告（未検証）: 子 :442 COMMITTED without Task U — committedAtあり・taskId nullを拒否、理由getter未読、更新なし。migration 35のCOMMITTED Task必須制約に違反するが、直接unknown入力や注入repositoryの境界を制約だけで排除できない。
- 報告（未検証）: 子 :442 COMMITTED without commit time U — Task IDあり・committedAt nullを拒否、理由未読・更新なし。migration 34状態制約違反だが、異常入力拒否と内部順序を分け、Fは未認定。
- 報告（未検証）: 子 :442 COMMITTED with release time U — Task IDと両時刻ありを拒否、理由未読・更新なし。状態制約違反だが制約のみでは直接入力や注入値を排除できない。
- 報告（未検証）: 子 :442 RELEASED without release time U — releasedAt nullを拒否、理由未読・更新なし。状態制約違反だが制約のみでは直接入力や注入値を排除できない。
- 報告（未検証）: 子 :442 RELEASED with commit time U — 両時刻ありを拒否、理由未読・更新なし。状態制約違反だが制約のみでは直接入力や注入値を排除できない。
- 報告（未検証）: 子 :442 RESERVED with commit time U — committedAtありを拒否、理由未読・更新なし。状態制約違反だが制約のみでは直接入力や注入値を排除できない。
- 報告（未検証）: 子 :442 RESERVED with release time U — releasedAtありを拒否、理由未読・更新なし。状態制約違反だが制約のみでは直接入力や注入値を排除できない。
- 報告（未検証）: 子 :442 IN_DOUBT with commit time U — Task IDとcommittedAtありを拒否、理由未読・更新なし。Task ID自体は許容されるが時刻は状態制約違反。fixtureに実TaskがなくFKも満たさないため、実DB事例と区別する。
- 報告（未検証）: 子 :442 IN_DOUBT with release time U — Task IDとreleasedAtありを拒否、理由未読・更新なし。Task ID自体は許容されるが時刻は状態制約違反。fixtureに実TaskがなくFKも満たさない。
- 報告（未検証）: 独立 :703 U — 2 closureのfence独立、start Promise再利用、repository receiver維持と差替え、未設定時fail-closedを検査。fence隔離と失敗時閉鎖は安全上の結果、参照同一性・receiver・Promise同一性は実装や注入互換性の細部であり、同一視しない。:578-625およびintegration :485-564には閉鎖の類似検査があるが、この2 closure・注入receiverの組合せと同等ではない。
- 報告（未検証）: スキーマ・互換性: control-plane:prisma/migrations/00000000000034_awop_04_03_durable_proposal_reservation/migration.sql:27-31 は状態と時刻の組合せを制約し、同:35-38は一意性を規定。migration 35 :4-27 は既存COMMITTEDのTask欠落または非null Taskの参照欠落を事前拒否し、:30-47 はTask必須・形式・同一project FKを追加する。非COMMITTEDのTask IDはnull必須ではない。control-plane:prisma/models/worker-task-proposal.prisma:1-36 と src/control-server/persistence/worker-task-proposal-reservation.ts:388-403,406-456 は対応するnullable項目とmapperのlifecycle検証を示す。現行の制約適用済みDBと、直接unknown入力・注入repository・制約導入前または復元データの互換性は別問題であり、後者の実在は未検証。
- 報告（未検証）: 呼出し: control-plane:src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:599-619 は返却されるmarkInDoubtProposalの入力をmapperで検証してからreasonを検証し、:984で外部に露出する。一方実際の再照合は :805-837 のmarkInDoubtDirectを使用し、直接メソッドのreason検証経路を経ない。src/control-server/workflow/controller-restart-reconciliation.ts:211-236 はproduction Prisma delegateがある場合に照合器を構成する。静的検索では直接メソッドのsrc内消費者は見つからなかったが、動的・外部消費者が存在しないことは証明できない。
- 報告（未検証）: 比較と安全性: spec:implementation-tasks/04-workflow/tickets/AWOP-04-03-R7-pr18-reserved-reconciliation.md:36-52 と R10-pr18-in-doubt-reconciliation-fence.md:37-41,52-53 は照合不能時の安全停止・未解決保持を要求。control-plane:tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:237-298 は各reader失敗等でIN_DOUBT・fence閉鎖、:494-535は再読込を検査。integration同名ファイル:431-479,485-564はDB経由の既存Task収束とIN_DOUBT再起動・fenceを検査するが、不正理由・不整合行・getter順序を同一入力で代替していない。fake transactionは unit :107-109 の単なるcallback呼出しで、実DBの原子性やrollback、競合を証明しない。

## Follow-up

- ユーザーのA–F計画の正式な各分類定義と親集約ノードの扱いを提示してください。定義入手後、個々の安全結果とprivate read-orderを分離して再分類する。
- 必要なら同一境界・同一故障を検出する代替テスト、および許可された範囲の旧データ／注入契約の証拠を追加確認する。
