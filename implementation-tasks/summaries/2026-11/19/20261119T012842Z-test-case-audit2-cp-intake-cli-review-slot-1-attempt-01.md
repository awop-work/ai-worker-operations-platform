# test-case-audit2-cp-intake-cli-review 実行Summary

- Task: test-case-audit2-cp-intake-cli-review
- Worker: slot-1
- Attempt: 82563d39-9663-4449-93cd-a70ac10c35dd
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:28:42.501Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定26宣言を静的に照合した。通常PRではDB統合テストが実行されないため、手動DBゲートを通常PRの単体テストの代替とは扱っていない。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/cli-chat-intake.test.ts|16|残す|開始入力に利用者指定のRequest ID・actorや空本文が混入すると、本人識別やRequest作成境界が崩れる。厳密なフィールドと本文の検証を通常PRで確認する|src/control-server/runner-transport/request-cli-conversation.ts:107、:125、:290；spec/requirements/09-interface-and-artifacts.md:113: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|23|残す|Request指定なしの履歴取得や、不正な判断・版番号による承認を拒否できないと、意図しない対象や版が処理され得る|src/control-server/runner-transport/request-cli-conversation.ts:134、:137、:349；spec/requirements/09-interface-and-artifacts.md:113: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|99|残す|同一キーの同時開始・再生成後の再送や異なる本文が重複Request・メッセージ・コマンドを生む故障を確認する。実DB側の並行確認は手動ゲートである|src/control-server/runner-transport/request-cli-conversation.ts:290；tests/integration/cli-chat-intake.test.ts:79；.github/workflows/ci.yml:104: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|112|残す|自分の未承認会話の再開、存在しないRequestや異なる本人・Session・Generationの拒否が壊れると、履歴漏えいや誤った再開につながる|src/control-server/runner-transport/request-cli-conversation.ts:251、:313；tests/integration/cli-chat-intake.test.ts:137；spec/requirements/09-interface-and-artifacts.md:33: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|126|残す|Runner所有者・Binding・Session・Generationの各不一致時に履歴取得へ進むと非公開会話が漏れる。ACTIVEとALLOWEDの受理も確認する|src/control-server/runner-transport/request-cli-conversation.ts:90、:272、:329；tests/integration/cli-chat-intake.test.ts:159: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|151|残す|権限失効、撤回後の再送、承認機能不在で処理が進むと、失効後の読み書きや誤った承認につながる|src/control-server/runner-transport/request-cli-conversation.ts:251、:300、:359；tests/integration/cli-chat-intake.test.ts:339: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|166|残す|RunnerがPAUSEDまたはOFFLINEの際に受付済みRequestと本文を失う、あるいは送信済みと誤認すると相談を再開できない。両状態を同じ宣言で確認する|tests/unit/cli-chat-intake.test.ts:165；src/control-server/runner-transport/request-cli-conversation.ts:308；tests/integration/cli-chat-intake.test.ts:281: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|178|残す|不正JSONや上限超過の要求が各公開入口で拒否されないと、無効入力の処理や過大な本文の受付につながる。依存先不在の安全な応答も確認する|src/app/api/runner/v1/conversation/route-support.ts:75；tests/unit/cli-chat-intake.test.ts:173: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|188|残す|Bearerのない有効な開始要求が認証を通過するとRequestを無認証で作成できる。手動DBテストのcontext認証確認とは操作対象が異なる|src/app/api/runner/v1/conversation/route-support.ts:90；tests/integration/cli-chat-intake.test.ts:102: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|197|残す|Bearerが存在しても検証結果がnullのときに処理を続けると、認証失敗者がRequestを作成できる。Bearer欠落の188行とは別分岐|src/app/api/runner/v1/conversation/route-support.ts:97；tests/unit/cli-chat-intake.test.ts:188: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|211|残す|有効な開始応答、入力不正、権限失効、承認機能不在のHTTP結果が崩れると、CLIが成功や再試行条件を誤認する。入力検証と認証の順序も観測する|src/app/api/runner/v1/conversation/route-support.ts:83、:103；tests/unit/cli-chat-intake.test.ts:219: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|241|残す|依存先例外の直接コードと入れ子のcauseを誤分類すると、非公開の例外詳細や偽の業務エラーがHTTPへ出る。例外発生から応答までを確認する|src/app/api/runner/v1/conversation/route-support.ts:21、:33、:108；tests/unit/cli-chat-intake.test.ts:569: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|258|統合後削除可|承認成功のHTTP応答と実際のApproval ID、再送結果が壊れるとCLIが承認を誤認する。偽の決定ストア内の版・再送検証は製品永続化の証明ではない。削除前に393行側へ成功したapproval HTTP応答と返却Approval IDの一致を移し、版・再送・失効は367行と151行およびDB側で維持する|tests/unit/cli-chat-intake.test.ts:281、:299、:367、:393；tests/integration/cli-chat-intake.test.ts:186、:294: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|367|残す|APPROVE・REJECT双方で変更済み入力を同一キーで再送した際に別判断や二重Auditが生じると、承認の不変性が壊れる。実DBの確認は手動ゲート|src/control-server/persistence/task-contract-approval/store.ts:503；tests/integration/cli-chat-intake.test.ts:294、:329: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|382|残す|承認保存前またはAudit保存時の失敗後にRequestやApprovalが部分的に残ると再試行で不整合が生じる。偽トランザクションであり実DBの原子性の証明ではない|tests/unit/cli-chat-intake.test.ts:340、:382；tests/integration/cli-chat-intake.test.ts:321；.github/workflows/ci.yml:104: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|393|残す|承認後に送信先が利用不可となり再開する際、判断が重複するか送信が再開されないと、承認済み計画の相談が止まる|src/control-server/runner-transport/request-cli-conversation.ts:375；tests/integration/cli-chat-intake.test.ts:236、:281: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|412|残す|明示的な却下が承認扱いや送信・Task作成につながると、利用者の判断に反して作業が進む。手動DBテストは同じ境界の永続化を別途確認する|src/control-server/runner-transport/request-cli-conversation.ts:365；tests/integration/cli-chat-intake.test.ts:306: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|430|残す|所有会話または承認済み版の読み取り機能が欠落した構成で代替の緩い読み取りを行うと、非公開履歴や未承認版が返る|src/control-server/runner-transport/request-cli-conversation.ts:230、:239；tests/unit/cli-chat-intake.test.ts:443: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|443|削除可|承認済み版の読取機能が欠けた場合の拒否は430行で確認済み。この宣言の追加部分はhistory・contract・plan・questionsの呼出順であり、提示された要件や応答上の安全境界に順序自体を固定する根拠は見当たらない|tests/unit/cli-chat-intake.test.ts:430、:443；src/control-server/runner-transport/request-cli-conversation.ts:323: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|467|削除可|Proxyやthrowするgetterによる例外位置はJSONから生成されるHTTP入力では再現できず、例外がparser内部で変換されるか外へ出るかを固定する製品上の必要性を確認できない。HTTP入口はparse例外を400に変換する|src/app/api/runner/v1/conversation/route-support.ts:83；src/control-server/runner-transport/request-cli-conversation.ts:107: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|480|残す|承認のトランザクション内認可が欠落・拒否された場合に決定ストアへ進むと、失効直後の判断が保存され得る。欠落時の安全な失敗分類も確認する|src/control-server/request/request-api.ts:734；src/control-server/request/request-production-composition.ts:592；tests/integration/cli-chat-intake.test.ts:196: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|520|残す|承認済みRequestを本人が再開できない、または他者・撤回済みの履歴や承認版を読めると、可用性または会話の非公開性が壊れる|src/control-server/request/request-api.ts:600；tests/integration/cli-chat-intake.test.ts:259、:275；spec/requirements/09-interface-and-artifacts.md:33: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|553|残す|所有会話を取得できない状態で既存ターン送信や結果取得を許すと、他人の会話に書き込み、または結果を閲覧できる。context用の430行とは入口が異なる|src/control-server/runner-transport/request-cli-conversation.ts:170、:194、:390、:408；tests/unit/cli-chat-intake.test.ts:430: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|569|統合後削除可|偽造causeや例外の安全な分類が壊れると、誤ったHTTP応答や詳細漏えいにつながる。削除前に認証・入力・Sessionの各偽造causeを241行へ移す。入力不正・失効・承認機能不在の経路と直接コードのHTTP分類は211行と597行で維持する|tests/unit/cli-chat-intake.test.ts:241、:569、:597；src/app/api/runner/v1/conversation/route-support.ts:21: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|597|残す|各業務エラーが誤ったHTTP statusや内部詳細として返ると、CLIが入力修正・競合・一時障害を区別できない。未知コードの安全な503も確認する|src/app/api/runner/v1/conversation/route-support.ts:33；tests/unit/cli-chat-intake.test.ts:211: 静的照合
- CASE|tests/integration/cli-chat-intake.test.ts|50|残す|実DBでの同時受付、認可失効とMutationの競合、承認・却下、Audit失敗時のロールバックが壊れると、重複保存や失効後の変更が発生する。単体のMapと偽トランザクションではDB制約・実際の原子性を証明できない。認証は偽の検証器を注入しており、実Runner Token認証の証明ではない。またNOT_CREATEDとTask件数は確認するが、作成済みPlanの永続化確認ではない|tests/integration/cli-chat-intake.test.ts:74、:79、:93、:196、:294、:321；tests/unit/cli-chat-intake.test.ts:340；.github/workflows/ci.yml:104: 静的照合

## Findings

- 報告（未検証）: 通常PRのcheckはRUN_DATABASE_INTEGRATION=0で実行され、専用Request intake DBゲートはworkflow_dispatch時のみ実行される。したがって手動DBテストが同種の単体ケースを含んでも、通常PRにおける代替にはならない（.github/workflows/ci.yml:33、:104、:135）。
- 報告（未検証）: DB統合宣言は本番compositionとDBを使うが、routeの認証検証器にはスタブを注入している。CLI認証、Request・Approvalの永続化、作成済みPlanの永続化を同一の検証結果として扱うことはできない（tests/integration/cli-chat-intake.test.ts:74、:93、:294）。
- 報告（未検証）: 統合後削除可の2宣言は、指定した観測を残る単体テストへ移してから削除する判定であり、現状のままの削除可を意味しない。

## Follow-up

- なし
