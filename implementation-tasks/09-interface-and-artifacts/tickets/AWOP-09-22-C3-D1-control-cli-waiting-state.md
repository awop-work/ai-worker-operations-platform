# AWOP-09-22-C3-D1: CLI追加判断待ちを正式Task状態へ反映する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/04-workflow.md` §4、`requirements/05-local-runner.md` §8.7、`requirements/09-interface-and-artifacts.md` §15
- 対応AC：AWOP-09-22-C3の正式WAITING・解除条件
- 親：AWOP-09-22-C3
- 依存：AWOP-09-22-C0、AWOP-09-22-C1
- 所有Repository：`awop-control-plane`

## 目的

Runnerからの追加判断待ち・受領元CLI Session不在・失効を、認証済みTask／Executionに照合し、Control Serverの正式WAITING状態と安全な理由・解除条件へ反映する。単なるExecution Event記録で終わらせない。

## Write Scope

- `src/control-server/runner-transport/`
- `src/control-server/task-assignment/`
- `tests/unit/awop-09-22-c3-d1/`
- `tests/integration/awop-09-22-c3-d1/`

## 対象

- [x] Runner認証、Project、Task、Execution、Session、Restore Generation、Operation IDを検査し、追加判断待ち・Session不在／失効の構造化通知を受ける
- [x] 重複・古い通知・越境を拒否または冪等に扱い、正式Task／ExecutionをWAITINGへ遷移させ、安全な理由と次の操作者・解除条件を保存する
- [x] 判断が未回答の間は再開・Finalizerを許さず、回答・再接続後の既存の再開規則と整合する

## 対象外

- Runner側の判断生成、Web表示、CLI会話全文やRaw Logの保存、許可の代行

## 受け入れ条件

- [x] 本人の現行Task／Executionからの通知だけが正式WAITINGへ反映され、Webの既存Read Modelから安全な理由を取得できる
- [x] 他Project、他Session、失効済みRestore Generation、重複・改変通知で状態を変えない
- [x] 同じ判断をRunnerとControl Serverが二重に確定せず、無回答では実行再開しない

## 検証

- [x] 専用`awop_test`で正常、越境、失効、重複、Version競争、再開拒否を確認する
- [x] Typecheck、Lint、Build、`git diff --check`

## Coordinator Review（readiness前）

C0／C1はDONE。ただしControl PlaneではAWOP-09-21-C5が`src/control-server/`と`tests/`の共有Scopeを使用中であり、同時Dispatchしない。C5解放後、既存Runner TransportのEvent／ResultとTask WAITING遷移に再利用できる契約を確認してREADYを判定する。新しい公開ProtocolやSchemaを当然の前提にしない。

2026-09-30更新：C5はDONE。現在はC12-D2が本Ticketと同じ`src/control-server/runner-transport/`を使用中であり、そのScope解放後にREADYを判定する。C3-D0もDONEで、Runner側の構造化通知Producerは確認済み。

2026-09-30更新2：C12-D2 attempt 1の製品Source接続は確認済みで、残るretryを固有DB Fixtureへ限定した。C0／C1／C3-D0の依存はDONE、C5もDONEで、本TicketのSource予約は可能。Test Scopeも固有Directoryへ絞りREADYとする。C12-D2の受入前Sourceを保持し、CLI利用可否Report処理を上書きしない。既存の構造化Execution Eventと正式WAITING規則へ接続し、公開Protocolの追加を当然の前提にしない。共有生成物を削除するCompile／Buildは並行実行せず必要時Coordinatorへ順序調整を求める。

## Coordinator Review（attempt 1）

partial Reportを回収。認証済みExecution Eventの構造化WAITING理由を既存Task Waiting Infoへ写し、Task／Executionの同一Transaction遷移・Operation ID／Digestによる再送照合を追加した。Coordinatorが専用`awop_test`で局所5件を実行した結果、全件がcleanupの`project_automation_settings_project_id_fkey`違反で失敗・skip0。Project削除前に当該FixtureのAutomation Settingsを削除し、関連Fixtureの依存順をまとめて確認する。前回失敗のFixtureも残存し得るため、今回Testが生成したIDだけを根拠に限定清掃し、他TicketのDBデータやSchemaを削除しない。

受信側Testを完成させる局所修正であり、外部Blockerではない。Runnerの送信側は本Ticketの対象外で、C3本体に接続確認を記録する。受信側を完成済み通知の注入だけで親完了と扱わない。

## Coordinator Review（attempt 2）

専用DB5件を実行し、4件成功・1件失敗・skip0、cleanup成功。越境・旧Session・重複改変・競争・未回答再開拒否の確認は成功した。正常WAITING保存のsafeSummaryには安全なtaskWaitingReason: ANSWERが追加されており、Test期待値だけが未反映で失敗した。既存assertionを弱めず当該期待値を修正する。製品Source変更や成功済み全体Buildの再実行は不要。IN_PROGRESSを維持し、同じ専用DB Gateで受入Evidenceを確定する。

## Coordinator Review（attempt 3）

Hostのlocal-test-db環境Profile確認で実行開始前に停止。changed_pathsは空でCodex実行なし。直前にCoordinatorの専用DB実行が成立しており、外部前提不足ではない。IN_PROGRESSを維持し、既知の期待値修正をnone Profileで再割当する。DBの最終検証はCoordinatorが承認済みの専用環境で実施する。

## Coordinator Review（最終受入・attempt 4）

期待値のtaskWaitingReason: ANSWER追加だけを確認しcompleted Reportを回収した。承認済み専用awop_testで正常WAITINGのTask／Execution同一Transaction、越境・旧Session、重複・改変、Version競争、未回答再開拒否の5件が成功、失敗0・skip0。各Fixtureのcleanupも成功。過去attemptのUnit3件・Typecheck／Lint／Compile／Buildと今回のTest型検査・Lint成功を合わせてACを確認した。Runnerの送信側接続はC3本体で継続し、実接続E2Eは親最終Gateへ残す。
