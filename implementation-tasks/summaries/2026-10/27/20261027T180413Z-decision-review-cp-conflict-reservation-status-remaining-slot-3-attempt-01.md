# decision-review-cp-conflict-reservation-status-remaining 実行Summary

- Task: decision-review-cp-conflict-reservation-status-remaining
- Worker: slot-3
- Attempt: 71eb494d-15e6-49cb-af7a-c0235111508e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T18:04:13.431Z

## 実行結果

静的比較では、Reservation statusのレコード妥当性検証と重複検証は明確に分離され、対象変更による挙動の差は認められません。残るガードは一つの入力スキーマ検証としてまとまっており、追加の分割を要する具体的な欠陥は見つかりませんでした。

## 変更Path

- なし

## 検証

- shasum -a 256 対象の変更前・現行ソースおよびUnit Test: 指定された3件のSHA-256と一致。変更前ソースは4b3471d98738e69840b00edf09ce33df4686e4c3bfae97e3f0d0be812ed8628c、現行ソースは017d9939a90a7e1432055f240e7cad3df835e0d1d0d71e57ea4c361bd4345037、Unit Testは0f7a4c279937f3de85089439a3ee5509b96d9e3aa0092aa6025ed214f2873b0d。
- 変更前ソースと現行ソースのdiffおよび関連コード・Ticket・要求の静的確認: 差分は重複検査を同じエラーを投げる独立したガードに移した箇所のみ。テスト、ビルド、DB、ネットワークは契約に従い実行していない。

## Findings

- 報告（未検証）: 観察事実: src/control-server/conflict/conflict-decision-application.ts:321 では、revisionの事前読取、各candidateのreservationId・statusの評価順と回数、短絡評価、無効値と重複での同じValidationError、seenへの追加、各出力レコードと配列のfreezeが変更前と同じ。重複判定は全フィールドが有効な場合にのみ実行される。
- 報告（未検証）: 判断: 同ファイル:328の残る条件は、非空ID、非負の安全な整数revision、非空statusという入力レコードの形と値域を同じエラーで検証する。statusがHELDか、revisionがSnapshotと一致するか、IDが重複するかという別の判断は後続にあるため、各フィールドを機械的に分割する必要は認められない。
- 報告（未検証）: 観察事実: tests/unit/awop-07-03-conflict-decision-application.test.ts:269 の追加ケースは空statusと重複IDの拒否、およびgetterの読取順と回数を検査する。freezeと全ての不正フィールドの組合せを実行時に証明するものではなく、それらの同値性は今回の差分の静的比較による。
- 報告（未検証）: 観察事実: requirements/07-conflict-and-gates.md:170 とC1 Ticketは適用・受領時の再確認を要求し、C1-R2は同一Transaction内のRestore Generation確認を要求する。対象ソース:1050付近でDB行を検証し、:1126で評価器が再検証する。WAITING_RESUMEのHELD確認と初回適用の再読込確認は別の既存判断であり、今回の変更はそれらを変更していない。
- 報告（未検証）: 限界: 対象ソース:990のFOR UPDATEと:1314のgeneration fence、およびtests/integration/awop-07-03-conflict-decision-apply.test.tsの競合・復元ケースは静的に確認したが、実DBでのロック、競合、復元世代の実行結果は今回未検証。DB Integrationは専用環境の指定がなければskipされる。Ticketに記載された過去の成功は今回の実行証拠ではない。
- 報告（未検証）: 限界: 指定されたsrc/control-server/persistence/conflict-decision-application-repository.tsは存在しない。対象ソースが参照する既存Repositoryや後続mutationの実装は指定された読取範囲外のため、その内部やProduction wiringまでの独立確認はできていない。今回の小さなガード分離で不要となる旧経路や、ファイル分割を要する新たな責務の追加は確認されなかった。

## Follow-up

- なし
