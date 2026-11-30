# test-audit-cp-availability-followup 実行Summary

- Task: test-audit-cp-availability-followup
- Worker: slot-2
- Attempt: 9efac007-96df-471f-a50e-fda9053034d3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T06:17:14.620Z

## 実行結果

静的なケース別監査。6親と40子を暫定A（保持）と評価し、親内の重複assertionを特定した。CI非選択は独立した実行経路上の問題であり、価値判定とは分離した。正式な最適化計画本文は指定読取範囲内で特定できず、A–Fの厳密な定義と基準commit一致は未検証のため結果はpartial。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象テスト、対応実装・正式Ticket・関連テスト・一部compile設定を確認。指示どおりテスト、外部接続、変更は実施していない。

## Findings

- 報告（未検証）: 分類の根拠: 指定範囲内の過去の分類記録 implementation-tasks/summaries/2026-11/18/20261118T133809Z-coordinator-test-suite-classification.md:11-20 における A=保持、B=重複、C=過剰詳細、D=実行経路・条件、E=高コスト、F=旧経路を暫定使用。Aは固有保証または暫定保持であり、他の全テストに同等例が存在しないとの証明ではない。計画本文の厳密な判定規則は未確認。以下の短縮パス T は tests/unit/awop-09-21-c12-d2/cli-availability.test.ts。
- 報告（未検証）: 要件: spec の implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C12-D2-control-cli-availability.md:12-14,23-27,35-43 は現行Sessionへの紐付け、古い状態の抑止、本人限定、秘密情報非保存・非返却、専用DB試験を要求。requirements/09-interface-and-artifacts.md:87 は現行Session・CLIの利用可能性を自動初期解析の条件とし、:150-152 は2種類のCLIを要求。
- 報告（未検証）: 実装経路: src/control-server/runner-transport/task-transport.ts:1207-1211,3425-3443,3525-3528 がCLI reportを明示ingressから認証後保存に繋ぐ。src/control-server/persistence/runner-cli-availability-repository.ts:171-203,227-315 が保存とfail-closed投影を担当。投影は src/control-server/persistence/project-settings-read-repository.ts:568-576、src/control-server/persistence/project-dashboard-read-model-reader.ts:894-902、src/control-server/task-assignment/web-self-task-receipt.ts:102-109 に使われる。Browser serializerは src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts:54-85 で余剰項目と不正reportを拒否する。
- 報告（未検証）: 登録構造: T:56,102,136,168,251,321 の6親。:102は22子を:128で、:136は18子を:158でawait登録する。親を削除すると全子が失われる。:56の5反復は独立したtest nodeではなく、先行assertion失敗時は後続も実行されない。
- 報告（未検証）: T:56 親 A: 正常report、offlineと4つの異常を直接投影して確認。内部反復 :69 closed session は :147 子と同じ closedAt=NOW・UNKNOWN、:70 old session は :150 と session/stored IDの値の置き方が異なり厳密な同一入力ではない、:71 stale heartbeat は :155 と同じ NOW-30001ms・UNKNOWN、:72 offline は同親内固有、:73 old stored generation は :151 と同じ stored=2n・UNKNOWN。:69/:71/:73の同一故障は子でも検出されるが、親全体はoffline等を含むためBではない。子はさらにfreezeを確認する。
- 報告（未検証）: T:102 親 A: 以下22子の登録・共通fixtureであり単独削除は全子の喪失。各子はT:128-131の同一関数境界でUNKNOWN定数への参照同一性を確認する。異常入力の分類別にfail-closedの独立した回帰を防ぐため暫定保持。
- 報告（未検証）: T:104 A missing runner identifier=null; T:105 A empty runner identifier=''; T:106 A whitespace runner identifier=' runner-d2'; T:107 A path-shaped runner identifier='runner/d2'; T:108 A oversized runner identifier='r'.repeat(513)。各々ID不正時のUNKNOWN、異なる入力分類。
- 報告（未検証）: T:109 A missing clock=null; T:110 A invalid clock=Invalid Date; T:111 A missing session=null; T:112 A missing stored report=null。各々欠損／invalid時に古い状態を表示しない。
- 報告（未検証）: T:113 A invalid session identifier='bad session'; T:114 A missing stored session identifier=undefined; T:115 A invalid stored session identifier='bad/session'。検証対象のsession側とstored側は異なる。
- 報告（未検証）: T:116 A negative session generation=-1n; T:117 A fractional session generation=3.5; T:118 A missing session generation=undefined; T:119 A negative stored generation=-1n; T:120 A unsafe stored generation=MAX_SAFE_INTEGER+1; T:121 A missing stored generation=null。sessionとstoredの判定箇所および境界が異なる。
- 報告（未検証）: T:122 A missing heartbeat=null; T:123 A invalid heartbeat=Invalid Date; T:124 A missing report payload=undefined; T:125 A malformed report payload=entries[]。date妥当性とreport parser失敗でUNKNOWNへ倒す別条件。
- 報告（未検証）: T:136 親 A: 以下18子の登録・共通fixtureであり単独削除は全子の喪失。各子はT:158-163で値に加え配列と各entryのfreezeを観測。欠損credentialの扱いやfreezeの必要性は正式Ticketから直接は確定できないが、削除可能とは断定せず保持。
- 報告（未検証）: T:138 A credential omitted → REPORT; T:139 A explicitly undefined → REPORT; T:140 A true → REPORT; T:141 A false → UNKNOWN; T:142 A null → UNKNOWN; T:143 A string 'true' → UNKNOWN; T:144 A number 1 → UNKNOWN。omittedとundefinedはプロパティ形状が異なるため厳密同一入力Bとしない。実装:286-290 はundefinedを許容しtrue以外を拒否。
- 報告（未検証）: T:145 A normalized numeric session/stored generations=3 → REPORT; T:146 A disconnected status → UNKNOWN; T:147 A closedAt=NOW → UNKNOWN; T:148 A session runner mismatch → UNKNOWN; T:149 A stored runner mismatch → UNKNOWN; T:150 A stored session mismatch → UNKNOWN; T:151 A stored generation=2n → UNKNOWN。:147/:151の値assertionはT:69/:73と同一だが、それらはfreeze未確認のため子全体をBとしない。
- 報告（未検証）: T:152 A heartbeat NOW+1ms → UNKNOWN; T:153 A NOW-29999ms → REPORT; T:154 A NOW-30000ms → UNKNOWN; T:155 A NOW-30001ms → UNKNOWN。:155の値assertionはT:71と同一入力・同一観測・同一遅延失効故障を検出するが、親の反復はfreezeを観測しないので子全体をBとしない。閾値実装は src/control-server/persistence/runner-cli-availability-repository.ts:41,304-308。
- 報告（未検証）: T:168 親 A: mock upsertのcreate/update形状・version・generation、rawOutput拒否かつ書込みなし、storage error伝播を同一宣言で確認。実DBのatomicityや認証は証明しない。tests/integration/awop-09-21-c12-d2/cli-availability.test.ts:340-368 は別境界で実保存とread/replayを確認するが、同一invalid rawOutput入力やupsert引数観測ではない。
- 報告（未検証）: T:251 親 A: serializerのREPORT通過、localPath付entry拒否、runner余剰field拒否。tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:252-276 は同じserializerで有効CLIとextraを検査するが、入力全体が異なりlocalPath付entryを検査しないため親全体の厳密Bではない。とくにlocalPath fixtureはentryが1件で、余剰field以外の理由で拒否されても通るため、そのfield単独の拒否を証明しない。
- 報告（未検証）: T:321 親 A: explicit CLI handlerに1回渡すこととhandler未指定時のINGRESS_REJECTEDを確認。assertionは配送内容そのものの同値性や独立した認証・DB検証を保証しない。実DB counterpart tests/integration/awop-09-21-c12-d2/cli-availability.test.ts:340-358 はproduction wiringで正常受信を確認するが、handler欠落という同一入力ではない。
- 報告（未検証）: 実行経路は別軸: 過去調査 implementation-tasks/summaries/2026-11/20/20261120T020121Z-test-audit-control-plane-batch-144-slot-3-attempt-01.md:24 は対象ディレクトリが通常クリーンCI compileのinclude外と報告。tsconfig.control-plane-tests.json:69-74 の直下globと個別includeを静的確認したが、全CI経路と現在HEADを独立再検証していない。Dはテスト価値の低さを意味しない。
- 報告（未検証）: 未解決: 厳密な最適化計画本文はread_scope外または未特定であり、A判断は上記分類記録に基づく暫定判断。実行環境にgitコマンドツールはなく、指定baseline 926772ffe2e8b13644de942190671860012db6c7 と現在の読取内容の一致は検証できない。実行・網羅的な全テスト同等性・計測・依存protocol実装は未確認。B/C/E/Fの不採用は存在しないことの証明ではない。

## Follow-up

- 指定baselineと調査対象HEADの一致を、許可された読み取り専用Git手段で確認する。
- awop-test-suite-optimization-plan本文を指定読取範囲に追加するか、A–Fの正式定義を提示して分類を照合する。
- CIへの組込みは価値分類と切り離して、対象compile設定とDB gateを含め担当側で判断する。
