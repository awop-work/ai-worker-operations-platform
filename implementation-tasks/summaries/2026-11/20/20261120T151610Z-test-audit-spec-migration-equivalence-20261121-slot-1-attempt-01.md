# test-audit-spec-migration-equivalence-20261121 実行Summary

- Task: test-audit-spec-migration-equivalence-20261121
- Worker: slot-1
- Attempt: bc503f0e-adeb-49a6-8007-0d6162a25649
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-20T15:16:10.832Z

## 実行結果

静的監査: test()宣言29箇所、通常登録33件。暫定分類はA 24、U 9、B/C/E/F 0。Aは確認できた観測境界での重要な故障検出を示し、全リポジトリで代替が存在しない証明ではない。Uは無価値ではなく、同等性または固有価値の証拠不足を示す。実行状況は価値と別軸。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、deployment test/実装、package/tsconfig、両workflow、requirements、正式Ticket、関連監査記録: 完了。テスト・ビルド・ネットワークは契約に従い未実行。実DB、実権限、Actionsでの動作・CI実績は未検証。

## Findings

- 報告（未検証）: 登録の展開: scripts/deployment/migration-verification.test.ts:154-157 の2組は migration / AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN と compatibility / AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN。各組が158、172、182、197行の4件を登録し、合計8件。各配列の第3要素は分割代入されず、期待値にも使われない。以下の入力反復は登録追加ではない。
- 報告（未検証）: M:28 A — 127.0.0.1、専用名、public schemaを受理しhost/port/name/schemaを返し、資格情報を返さない。別portの正常入力も受理。危険な対象の誤分類や秘密返却を検出。M:43は拒否側で代替しない。以下Mは scripts/deployment/migration-verification.test.ts。
- 報告（未検証）: M:43 A — remote、接尾辞なし専用名、別DB名、private schema、余分なqueryの5入力を拒否し秘密・URL非露出、さらに2つの別名の固定拒否文を検査。危険DB選択と情報漏洩を検出。M:182はremote 1入力のみのCLI境界で他の入力を代替しない。
- 報告（未検証）: M:64 A — 完全一致のみtrue、末尾空白・別名はfalse。誤った確認文字列の受理を検出。M:80は確認を常に成功として注入し代替しない。TTY上の実確認や中止時のDB副作用までは観測しない。
- 報告（未検証）: M:71 A — 不在のPrisma CLIで起動失敗し、固定の出力抑制メッセージと秘密値非露出を検査。実Prismaが秘密を出力する失敗は再現していない。M:252は別の子プロセスラッパー境界。
- 報告（未検証）: M:80 A — 8ステージ各失敗、final-result、final-throw、temporary-throw、noneの12反復は1登録。注入境界の呼出順・失敗後停止、最終cleanupのSQL/引数、一時領域削除、終了code、成功表示、cleanup警告、秘密非露出を検査。破壊的操作後の後始末欠落を検出するが、実DB変更や実cleanupは証明しない。M:356は静的文字列順で代替しない。
- 報告（未検証）: M:158 migration A — opt-inと専用URLがあり引数がない実子プロセスでstatus 1、stdout空、stderrがUsageで始まる。migration CLIの引数検証停止を検出。compatibilityは異なる入口。接続不発は直接監視しない。
- 報告（未検証）: M:158 compatibility A — 同入力条件でcompatibility CLIがstatus 1、stdout空、Usageを返すことを検査。M:158 migrationは別の引数処理・入口であり代替しない。接続不発は直接監視しない。
- 報告（未検証）: M:172 migration A — 空環境でstatus 1、stdout空、explicit opt-inと該当変数名のstderrを検査。M:461は同じ未設定opt-inでも専用URLを与える入力であり、空環境・変数名の観測が一致しない。
- 報告（未検証）: M:172 compatibility A — 空環境でstatus 1、stdout空、explicit opt-inと該当変数名を検査。M:494は専用URLありの入力で、空環境・変数名の観測が一致しない。
- 報告（未検証）: M:182 migration A — 正しい形式の引数とremote DB URLでstatus 1、stdout空、固定loopback拒否文を検査。M:43は共有parserの直接呼出しでCLI配線や出力を代替しない。接続不発は直接監視しない。
- 報告（未検証）: M:182 compatibility A — opt-inと同じremote DB URLでstatus 1、stdout空、固定loopback拒否文を検査。M:43はparser単体であり、このCLIの配線を代替しない。
- 報告（未検証）: M:197 migration A — 正しい形式の引数とopt-inで専用URLなしの場合、status 1、stdout空、専用DB要求文を検査。M:528はDATABASE_URLが存在する異なる入力で、stdout空と同じ完全な観測ではない。
- 報告（未検証）: M:197 compatibility A — opt-inあり専用URLなしでstatus 1、stdout空、専用DB要求文を検査。M:494はDATABASE_URLありという異なるfallback入力。
- 報告（未検証）: M:211 A — 不在checkoutについてsource、commit order、migration tree、Prisma runtimeの4関数がそれぞれ固定拒否を返す。Git/source失敗の誤成功・不要な詳細の返却を検出。M:222はcompatibilityの別実装。
- 報告（未検証）: M:222 A — 不在checkoutについてcompatibilityのsource parserがGit失敗のstage、exit 128、出力抑制を返す。M:211は別CLIの関数境界で代替しない。
- 報告（未検証）: M:230 A — opt-inは未設定とtrueを拒否しyesを受理、TAPは1 pass/0 skipを受理し1 skipを拒否。誤ったopt-inやskipを成功扱いする故障を検出。M:172/494は別CLI観測でTAP判定を含まない。タイトルと異なり専用DBの検査はない。
- 報告（未検証）: M:244 A — stage/exit codeとnull時のunavailableを確認し、特定の秘密語・改行が書式結果にないことを検査。M:252は出力を伴う別stage入力で、このnull書式を代替しない。任意の秘密入力をformatterが安全に扱う証明ではない。
- 報告（未検証）: M:252 A — 実子プロセスがstderrにsentinelを出してexit 2した場合に固定失敗を返し秘密を抑制、成功時はstdoutを返す。M:244の純粋formatterは子プロセス出力抑制を代替しない。
- 報告（未検証）: M:263 A — guard変更と期待seed欠落の2反復で固定エラーと元ファイル不変を検査。旧fixtureの安全前提が変わった際の不用意な書換えを検出。実際の旧commitや正常書換えの互換性は未検証。
- 報告（未検証）: M:277 U — 固定2 commit、confirm呼出し、compile、alias rewrite、Prisma generate、integration test、PENDING、scratch削除のソース文字列を検査。実行到達・終了順・実DB互換は示さず、表記変更に脆い。M:230はTAP判定のみ、M:252はprocess wrapperのみで同等ではない。固定commitの必要性・この静的検査の代替は未確定。
- 報告（未検証）: M:291 A — 追加を受理し、既存migrationの削除/位置不一致およびchecksum変更を拒否する純粋関数を検査。適用済みmigrationの変更・削除防止は implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md:77-81 の契約。M:307はexportの別境界、実DBへの適用ではない。
- 報告（未検証）: M:307 A — 一時Git commitからschema、nested model、lock、migrationをexportし内容、非Prisma README除外、checksumと各0600 modeを検査。multi-file schema欠落による障害は同ticket:15-17に根拠。M:291は配列比較のみでGit/exportを代替しない。実Prismaの検証ではない。
- 報告（未検証）: M:356 U — prior/target validate文字列と確認文字列のsource上の順序を検査。M:80は注入されたvalidateの呼出順を確認するが、確認との相対順や拒否時reset不発を観測しない。ソース順は実行順の証明ではなく、同等な置換は未確認。
- 報告（未検証）: M:374 U — staging workflow内のcontrol-plane build:web分岐、build禁止、Docker関連文字列を検査。workflow実行や分岐到達を確認しない。scripts/deployment/workflow-runtime-package.test.tsのpackage境界はworkflow分岐の同一観測ではない。
- 報告（未検証）: M:391 U — preflightとdeploy各shell内のOAuth credential名と環境変数割当文字列を検査。scripts/deployment/clean-deploy.test.ts:1573-1584はpreflightのclient-id読取不能拒否を実行するが、2 shellの両credential割当の同一入力・観測ではない。実認証やdeployでの拒否は示さない。
- 報告（未検証）: M:404 U — workflowにsourceReleaseId、artifactDigest、および両者のreleaseId式があることを検査。clean-deploy.test.ts:1134-1148は同一source・異なるartifactのIDとdeployを検査するがfixture側でIDを作成しており、workflow生成式の実行とは異なる。
- 報告（未検証）: M:416 U — privileged tree check文字列がservice-user validation文字列より前にあることと旧条件の不在を検査。保護tree検査の必要性はAWOP-10-02-C0 ticket:49-51にあるが、文字列は実権限・到達・拒否を保証しない。同一観測の代替は未確認。
- 報告（未検証）: M:429 U — staging workflowにPrisma schema directory指定があり単一schema file指定がないことを検査。AWOP-10-02-C0 ticket:15-17は実際のmulti-file障害を記録。M:307はexportを確認するがworkflowでのPrisma実行を代替しない。
- 報告（未検証）: M:435 U — workflowのpackage→deploy→cleanup文字列順、release directoryの直接引渡し、旧artifact/別job文字列の不在を検査。workflow-runtime-package.test.tsはpackage内容の別境界でありActions上の引渡し・artifact不使用は未確認。
- 報告（未検証）: M:454 U — remote deploy sourceのschema directoryを使うvalidate、status文字列4箇所と旧file指定不在を検査。M:429はworkflow境界であり同一ではない。directory指定は実障害に関係するが、4という個数は実装表現にも依存し、実Prisma実行を証明しない。
- 報告（未検証）: M:461 A — migration CLIでopt-in欠落時の拒否とURL非露出、空文字/YES/true/末尾空白の4反復で固定拒否、yesではUsageまで進むことを検査。M:172 migrationは空環境のみで不正値・URL非露出・yes経路を代替しない。
- 報告（未検証）: M:494 A — compatibility CLIでopt-in欠落時のURL非露出と、opt-inありDATABASE_URLのみの場合に専用URLを要求し秘密を出さないことを検査。M:172/197 compatibilityはDATABASE_URLを与えずfallback故障を検出できない。checkout読取り・接続の不発は直接監視しない。
- 報告（未検証）: M:528 A — migration CLIで有効形式の引数、opt-in、アプリDATABASE_URLのみを与え、専用URL要求とその値の非露出を検査。M:197 migrationはDATABASE_URLがないためfallback故障の同一入力でない。
- 報告（未検証）: B/E/Fを付与しない: 調査した候補は上記のとおり入力・観測または境界が異なり、同一故障を同等に検出する代替や安価な同境界置換は確立できない。Fについては package.json:18-19 に2つのCLI caller、run-local-application-compatibility.ts:7,233 に共有parser利用、同ticket:80-94に旧Application互換確認の要求があり、固定commit probeの実利用・互換性廃止を証明できない。調査範囲外のcaller不存在も主張しない。
- 報告（未検証）: CI選択: package.json:17 と tsconfig.deployment-tests.json:3-8 は対象をcompileし deployment/*.test.js をnode --testへ渡す定義。.github/workflows/deploy-staging.yml:3-13,31-50 と deploy-production.yml:3-13,31-50 は対象script変更等のPRおよびdispatchでvalidate jobを定義する。先行step・self-hosted runnerに依存し、実行・成功・skip・branch protectionは確認していない。
- 報告（未検証）: 限界: 監査は指定read scope内の静的資料に限定。deployment/stagingのshell本体はscope外のため、M:391、416、454のテストが読む実shell自体は独立確認していない。提示された開始時Git状態を現在のHEADや差分の証明とは扱わない。

## Follow-up

- Uの9件は、対象shellを含む必要なread scopeを明示したうえで、同一入力・観測・故障を比較し、静的source checkと実行境界の代替可能性を再評価する。
- 実行許可と安全な専用環境が別途ある場合に限り、確認拒否時のreset不発、実Prisma/migration、互換probeおよびCI実績を検証する。
