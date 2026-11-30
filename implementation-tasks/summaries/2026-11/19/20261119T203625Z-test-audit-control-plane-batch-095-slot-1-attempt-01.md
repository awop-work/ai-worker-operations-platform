# test-audit-control-plane-batch-095 実行Summary

- Task: test-audit-control-plane-batch-095
- Worker: slot-1
- Attempt: c7c76b9a-6c39-4604-9609-8003d2ebc614
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:36:25.614Z

## 実行結果

読み取り専用の独立監査。対象は静的宣言11件、登録されるテスト11件。主分類はA 9件、U 2件、B/C/D/E/Fは各0件。実行状況とテスト価値は別軸であり、分類はCIで実行された事実を意味しない。基準926772ffe2e8b13644de942190671860012db6c7について、提示された開始時スナップショットの短縮HEADは926772fと一致するが、現在のHEADは検証していない。テスト実行なし。

## 変更Path

- なし

## 検証

- 静的読み取りのみ: 対象テスト、関連実装、関連unit・integration、CI設定、コンパイル対象、テスト収集・除外ロジック、および要件・正式Ticketを確認。テスト・コマンドは実行していない。

## Findings

- 報告（未検証）: CI経路: .github/workflows/ci.yml:18-39 のcheckはRUN_DATABASE_INTEGRATION=0でnpm run checkを実行。package.json:51-53、tsconfig.control-plane-tests.json:69により対象がコンパイルされ、scripts/quality/run-compiled-tests.ts:44-60,71-87,98-125が.test.jsを収集してnode --testに渡す。scripts/quality/database-gate-test-paths.ts:11-13,126-153の除外対象はintegrationパスに限定されるため、このunitファイルは通常のDB gate除外には該当しない。静的経路であり実際のCI成功や実行を確認したわけではない。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:333 — A: 発行時刻・TTL、PENDING、目的/version、Owner、正規化Origin、Generation、未登録状態、平文不保存をまとめて検証。平文不保存・owner-bound・有効期限は implementation-tasks/05-local-runner/tickets/AWOP-05-02-C0-pairing-exchange.md:11-13,31-34,40-44 に対応。実DB側 tests/integration/awop-05-02-pairing-store.test.ts:188-225 は一部類似するが全assertionを代替せず、そのファイル自体はtsconfig.control-plane-tests.jsonの個別指定に見当たらず安定したCI代替とは確認できない。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:362 — A: TTL直前の成功、使用後再送の拒否、期限ちょうどと直後の拒否とPENDING維持を同一ケースで検出。requirements/05-local-runner.md:40-44 およびC0 ticket:31-33,46-49の明示境界。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:387 — A: 異なるOrigin、改竄Code、古いRestore Generationの3入力について拒否し、各レコードをPENDINGに維持することを検出。C0 ticket:31-33,40-44に対応。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:407 — A: 同一Codeの並列consumeで成功1件、CONSUMED、version 1、以降の再送拒否を検証。Serializable指定もassertするがこれは実装寄りの副次assertion。fakeは単一プロセスの条件付き更新を模倣するのみで、実DBの競合・分離性を証明しない。類似する実DBケースはtests/integration/awop-05-02-pairing-store.test.ts:372-418だがCIで安定実行される代替との証拠はない。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:428 — A: store.consumeのtransactionにPrisma P2034を注入し、敗者をnullに変換してPENDINGを維持することを検証。通常の並列fakeケースはこの例外経路を注入しないため同一故障を検証しない。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:450 — A: Runner create失敗時の安全なエラー、PENDINGと未紐付け、Runner不在、その後の再試行成功と同一Runner replayを検証。AWOP-05-02-R2-pr40-atomic-registration.md:13-15,35-40,51-54の回復契約に対応。fakeのsnapshot rollbackは実DB rollbackの証明ではない。実DB別ケースtests/integration/awop-05-02-pairing-store.test.ts:296-369はcreate後のhandler例外であり注入故障が異なる。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:515 — A: handler内のRunner作成後にGenerationを変え、null結果、PENDING・未紐付け、Runner不在を検証。AWOP-05-02-R2-pr40-atomic-registration.md:35-40,55のstale拒否に対応。fakeでありDB競合時の分離性そのものは実証しない。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:547 — A: client指定Owner、Project、Generationを含む入力を拒否し未消費維持、その後の正常交換ではserver由来Owner・Origin・Generationだけを返しCode等を返さないことを検証。C0 ticket:33-34,40-44の境界に対応。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:585 — U: 1つのtest内ループで {ownerUserId:'',runnerId:'runner'} と {ownerUserId:'owner',runnerId:''} の2入力を順次実行し、どちらも固定のunavailable errorを要求する。src/control-server/pairing-exchange.ts:268-285からstoreへ渡し例外を変換するが、fakeにはRunnerが存在しないため識別子検証を除去しても後段のRunner不在で同じエラーになり得る。入力検証そのものの検出力・他境界との重複は未確定。ただしエラー応答の変化は検出するので無条件にDとはしない。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:602 — A: failingStoreによるissue、exchange/consume、issueReauthenticationの3故障について固定unavailable errorを要求し、注入した内部詳細をメッセージに含めないことを検証。C0 ticket:33-34,43の安全なエラーに対応。failingStore.consumeAndRegisterも定義されるが、このテストでは呼び出されない。
- 報告（未検証）: tests/unit/awop-05-02-pairing.test.ts:654 — U: path付きcontrolServerOriginの設定で固定configuration-invalid errorを検証。src/control-server/pairing-exchange.ts:236-252の設定境界を通るが、その維持価値または安定した同一境界・同一故障の代替を確認できず、C/B/Fとは断定しない。
- 報告（未検証）: 動的登録: 対象ファイルではtest()登録はすべてトップレベルの11宣言で、test.each・登録ループ・サブテストはない。:590-599の2要素ループは1登録内の逐次入力であり、2登録ではない。ほか複数assertion／複数入力もそれぞれ1登録のまま。
- 報告（未検証）: 実DBの参考ケースには RUN_DATABASE_INTEGRATION=1 と専用DBが必要（tests/integration/awop-05-02-pairing-store.test.ts:11-35,188-191）。対象unitには同様のskip条件はない。未実行の証拠や無意味なassertionの証拠のみでDと判定しない。B/Eは一致する安定した代替の証拠が必要であり、今回は採用しない。

## Follow-up

- なし
