# integration-evidence-result-atomicity-review-20261104 実行Summary

- Task: integration-evidence-result-atomicity-review-20261104
- Worker: slot-2
- Attempt: 98ff9d39-11bf-41fc-8364-ef24894d099c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T06:31:48.328Z

## 実行結果

コード上、Task Transport が後段で拒否する Runner Result から CONFIRMED Integration Evidence が確定し、後続の Confirmation 候補になり得る。Result 受入と Evidence 確定の分離は現行リファクタリング以前から存在する。ただし、宣言された読取範囲だけでは DONE 書込み側の全検査や認可失効競合後の最終状態を確認できず、実DBでの再現も行っていない。

## 変更Path

- なし

## 検証

- 対象ソース、指定テスト、要件、Ticket、および対象2ファイルの HEAD を読み取り比較: 静的調査のみ。制約に従いテスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: 【観察：入口】task-transport.ts:1149-1192 は検証済み principal の形とメッセージ識別子、payload digest を検査する。C8 テストでは Runner 認証の verifyRequest が principal を発行する（tests/integration/awop-09-21-c8-control-manual-integration.test.ts:362-382）。本番 ingress は別トランザクションで credential・session・generation、Project／Repository／Task／Execution、Claim／Lease、Binding、membership と TASK_EXECUTE を検査し（task-transport.ts:1913-1971、2080-2342、3450-3466）、該当 Command の scope と保存済みパラメータを照合する（同:2362-2393、2790）。
- 報告（未検証）: 【観察：具体例】Task が REVIEW、Execution が RUNNING で、上記認可と Command 検査を通る状態を前提とする。正しい digest を持つ payload {status: 'SUCCEEDED', resultSequence: -1, integrationConfirmation: <現在の snapshot に一致する正当な CONFIRMED Result>} は、integrationConfirmationResult が内部 Result を抽出し Evidence repository が独立の Serializable transaction で CONFIRMED Evidence を作成した後、resultSequence が負数を拒否する（task-transport.ts:2702-2718、2867-2886、1901-1910、integration-confirmation-evidence-repository.ts:376-390、472-487、511-534）。通常 Operation Result の transaction はまだ開始していないため、Evidence は残り通常 Result は保存されない。これは静的な到達経路であり実DB実証ではない。Task が WAITING かつ Execution が WAITING の場合は別の safe-stop 検査が先に働くため、この具体例をその状態に一般化しない（task-transport.ts:2147-2155、2627-2639、2839-2844）。
- 報告（未検証）: 【観察：競合と Audit】Evidence 保存後、別 transaction 内で scope 再認可、safety queue、summary、Command Result 認可と保存が行われる（task-transport.ts:2887-2953）。例えば Evidence commit 後に TASK_EXECUTE 権限が失効すれば再認可で拒否されるが、前の Evidence transaction は戻らない。Evidence repository 自体は Evidence を作成し、Audit を作成しないため、この例で durable Audit が残るとは結論できない。証拠保存時にも現行 generation、Task／Execution、契約 Version、session、Runner と Repository の Binding、snapshot と照合結果を検査する（integration-confirmation-evidence-repository.ts:262-380）。
- 報告（未検証）: 【観察：後続利用】production state reader は現行 generation の CONFIRMED Integration Evidence を取得し、Project／Task と現在 snapshot、Repository、base branch が一致すれば evidenceId を候補にする。Operation Result との結合はこの読取部にない（integration-confirmation-production-composition.ts:201-245、284-289、310-320、368-434）。Web confirm は Task version、WAITING／REVIEW、Runner online、候補と Evidence を確認し、照合と DONE 条件を評価して writer に渡す（integration-confirmation-web-operation.ts:559-628）。production writer は transaction 内の state reader を再検査に使う（integration-confirmation-production-composition.ts:537-547）。正常 Result の既存 continuity テストは Evidence を指定して DONE に至る経路を示す（tests/integration/awop-04-13-continuity-validation.test.ts:995-1027）。拒否 Result の Evidence で実際に DONE になること、失効後の writer 側認可を突破することは未検証。
- 報告（未検証）: 【要件との照合】requirements/04-workflow.md:216-228 は Assignee の Runner が Remote を照合し、照合結果を Evidence として記録し DONE 条件を再検査することを定める。正式 Ticket AWOP-09-21-C8:40-42 は「権限外、Project外、古いVersion、Runner未照合または不一致の指定ではWAITINGからDONEへ進まない」「一致したRemote統合だけをDONE条件へ渡す」と定め、同:59 は「無検証のPayloadをEvidenceに昇格させない」とする。後段の Result 認可・受入を通らない情報が候補化されることは、この受入境界を回避できる具体的な懸念である。ただし status／sequence 不正だけでは Remote 照合自体が不一致または権限外だったとは証明できず、形式要件が全 Result と Evidence の単一 transaction を明示するとまでは言えない。認可失効時の DONE 違反も後続 writer の検査を確認するまで断定しない。
- 報告（未検証）: 【既存動作】HEAD の task-transport.ts:2785-2802 にも Evidence 保存後の status／sequence 検査と再認可があり、HEAD の Evidence repository:622-623 も独立 transaction を使用する。今回観察した順序は現行リファクタリングによる新規回帰ではない。
- 報告（未検証）: 【テストの範囲と不足】C8 DB テストは正常 ingress 直後の Evidence／Operation Result、再送、競合、越境、不正な内部 Result、事前に失効した Binding と古い generation を扱う（tests/integration/awop-09-21-c8-control-manual-integration.test.ts:395-495）。Repository unit テストは repository 内の書込み後失敗と rollback をモックで扱う（tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts:246-265）。いずれも有効な内部 CONFIRMED Result と不正な外側 status／sequence、Evidence 保存後の権限失効、Result 保存・commit 失敗後の Evidence／Audit／Operation Result、および残存 Evidence の Confirmation を検証していない。

## Follow-up

- 最小修正案：外側 status／sequence を先に検証し、Evidence repository に transaction-bound の操作を用意する。再認可、Command Result の認可・保存、Evidence 保存と関連する safety queue を同じ Serializable transaction の所有下に置き、いずれかの拒否・失敗で全体を rollback する。既存の snapshot、Binding、重複・競合と認可検査は維持する。Audit は対象 Command の実際の生成経路を確認してから同じ保証が必要か判断する。
- 専用テストDBで負の sequence／無効 status、権限失効の制御された競合、後段保存失敗、再送・並行処理について Evidence、Audit、Operation Result と Confirmation／DONE を確認する。併せて宣言読取範囲を DONE fact writer と認証入口まで拡張し、最終的な認可・Version・状態フェンスを確認する。
