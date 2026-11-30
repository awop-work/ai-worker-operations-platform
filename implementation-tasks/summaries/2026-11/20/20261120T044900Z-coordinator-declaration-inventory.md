# テスト宣言候補の暫定台帳

## 範囲と方法

今回の独立監査317報告とAST候補の対応をファイル単位で整理し、各候補について元報告の行番号と明示分類を抽出した。抽出は機械的であり、元報告に記載された分類の再検証や、全登録ケースの網羅的な分類ではない。

ASTの初期候補5,218行にはセットアップ・後片付けのhook 24行、登録helper内の汎用呼出し4行が含まれた。これらを除き、実際のhelper呼出し13行を追加した候補は5,203行。内訳はControl Plane 2,917、Runner 1,285、Protocol 258、Web 627、Spec 116。別のラッパーや動的登録、宣言内部の条件分岐の網羅は未証明であり、5,203を実行テスト数としない。

主分類を直接抽出でき、元報告が受理されている宣言候補のAとCを暫定値として採用した。元報告の差し戻し、行対応不足、判定の競合、Dが実行状態と固有価値で混在する箇所、完全同値未検証のB・E・F、既知の分類訂正が未反映の箇所はUとした。Control Plane 022・024・027の受理済み再照合およびRunner 076・079の訂正は、確認済みの範囲を反映した。021・025を含むその他の再照合の全件反映は未確認である。BはControl Plane 022の具体的代替を照合済みの1宣言のみ。Webの独立pilot 2宣言を含めた。

| Repository | 宣言候補 | 暫定A | 照合済みB | 暫定C | 保留U |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control Plane | 2,917 | 1,149 | 1 | 11 | 1,756 |
| Runner | 1,285 | 677 | 0 | 6 | 602 |
| Protocol | 258 | 127 | 0 | 2 | 129 |
| Web | 627 | 385 | 0 | 5 | 237 |
| Spec | 116 | 80 | 0 | 0 | 36 |
| 合計 | 5,203 | 2,418 | 1 | 24 | 2,760 |

暫定台帳は宣言候補単位であり、ループ展開後の登録ケース数ではない。Dを0と判定したのではなく、CI選択やassertionの無効性の報告を主分類へ混在させず未整理分をUに残した。Uには未調査以外に、生成ケースの混在、機械抽出対象外、既存保留およびD軸の未統一を含む。したがってユーザーが求めた全ケースの最終A〜F集計は未完成である。

その後、元報告の `ファイル:行 | テスト名 | A |` 形式を追加で照合し、Runner 56宣言候補とSpec 4宣言候補をUから暫定Aに変更した。さらに、実行状態Dと価値Aを明示的に併記したControl Planeの26宣言候補を暫定Aへ変更し、Dの報告を別列に記録した。更新後はA 2,504、B 1、C 24、U 2,674（計5,203）である。021・025の個別照合は計20宣言について出典と潜在登録数を反映した。これらは全ケースの集計や、元報告のA判定の独立検証を意味しない。また、実行選択に関するDの記述を別途30候補抽出したが、機械的な候補であり件数確定前の照合が必要である。

## 登録ケース候補の追加照合

最新版は `batches/potential-case-provisional-v89-20261120.tsv`。Request Center APIの9宣言・11名目登録について、受理した静的報告と対象コードを照合し、9登録をUから暫定Aに変更した。409の生成3登録のうち残る2登録は、入力固有の特別扱いを他の入力では検知できず、完全重複Bの根拠が不足するためUに残した。全体はA 4,263、B 1、C 38、U 1,760（名目6,062）。fetchはスタブであり実通信・認可・DBの検証ではない。実行結果は未確認（`20261120T141952Z-test-audit-web-request-center-api-followup-slot-1-attempt-01.md:24-38`）。v89の5,203行・内訳・重複・出典欄を機械検証し、エラーはなかった。

後続の差し戻し報告から直接ソースを確認し、検出限界を `batches/execution-detection-axis-intake-20261120.tsv` に追記した。Protocol `tests/task-transport.test.ts:417` の6不正入力のうち、envelopeを置換する4入力はresultId欠落という別の不正が混在する。先頭2入力はhelperのresultIdを保持するため、6入力すべてが交絡するという再報告は誤り。Control Plane `tests/integration/request-intake-conversation.test.ts:1606` の7生成登録はdeliverの正常returnとErrorの双方を許す一方、未保存・状態などの別assertionはある。どちらも登録全体を無効と断定しない。差し戻し報告の価値分類は台帳に反映していない。

過去のv88は `batches/potential-case-provisional-v88-20261120.tsv`。C6 live transport `:3313` の実Runner・HTTPS・DB境界を暫定Aとした。CI通常設定でskipされることと固有価値は別軸。診断fixtureの6登録は報告がC候補としたが、live gateの証拠安全性や実行可能性への寄与を確認できていないためUのままとした（`20261120T141831Z-test-audit-cp-live-transport-followup-slot-2-attempt-01.md:24-44`）。全体はA 4,254、B 1、C 38、U 1,769（名目6,062）。

最新版は `batches/potential-case-provisional-v87-20261120.tsv`。Safety Queue／Leaseの受理済み静的レビューに基づき14名目登録をU→暫定Aとし、残り1登録はUにした。全体はA 4,253、B 1、C 38、U 1,770（名目6,062）。実DB境界を使用する設定だが、実行・CI成功は確認していない。`:1247` は永続Outboxの観測がある一方、テスト名のin-memory worker batch満杯という前提を確立していないため、価値と検出対象の双方を確定していない（`20261120T141709Z-test-audit-cp-safety-product-followup-slot-1-attempt-01.md:24-43`）。

最新版は `batches/potential-case-provisional-v86-20261120.tsv`。scope `tests/unit/awop-03-06-scope-inclusion.test.ts:55-80` の暫定CをUに戻した。この登録はdescriptor等の私的詳細だけでなく、偽装Errorのブランド識別も検査する。`isTaskPlanRepositoryError` は `src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1044,1622` と `src/control-server/persistence/task-plan-repository-storage.ts:98,119` で実際に使われるため、登録全体を低価値と判断するには利用境界の追加比較が必要である。全体はA 4,239、B 1、C 38、U 1,784（名目6,062）。

最新版は `batches/potential-case-provisional-v85-20261120.tsv`。Runner CLI adapterの受理済み個別レビューから10名目登録をU→暫定Aとした。B候補2件は比較先の類似を直接確認したが、代替の安定実行が未確認のためUに残した。RunnerはA 1,336、C 8、U 270（計1,614）、全体はA 4,239、B 1、C 39、U 1,783（計6,062）である。生成3件は登録、別の3入力反復は同一登録内として数えた。対象は実Node子processを使う箇所がある一方、実providerではなく、非起動・秘匿・process group全体停止をassertしないケースもある（`20261120T141344Z-test-audit-runner-cli-adapter-followup-slot-1-attempt-01.md:24-39`）。

最新版は `batches/potential-case-provisional-v84-20261120.tsv`。受理済みの競合Gate・Evaluator・scope・clarifyingの個別報告から47ノードをU→暫定A、1ノードをU→暫定Cに変更した。名目6,062ノードの内訳はA 4,229、B 1、C 39、U 1,793。Control PlaneはA 2,065、B 1、C 20、U 1,247（計3,333）で、他repositoryは下記v83と同じ。5,203行の重複、各行の内訳合計および出典欄を機械検証したが、分類の正しさや網羅性の証明ではない。scope・clarifyingの報告は集計行をA18/U9と記載したが、28個別行はA17/C1/U10であるため後者を採用した。競合Gateの `:174` はGate必須のassertionが欠け、scope・clarifyingにも原子性や保存値に関する部分的な検出不足がある。Aは他の有用な観測に基づく暫定判断であり、欠けた保証の実証を意味しない（`20261120T141149Z-test-audit-cp-conflict-evaluator-followup-slot-1-attempt-01.md:24-59`、`20261120T141208Z-test-audit-cp-scope-schema-followup-slot-2-attempt-01.md:24-55`）。

Web Human Gate描画の2検査について、Coordinatorが対象のassertionと表示実装を直接照合した。`tests/human-gates/render.integration.test.ts:338-353` の順序比較は、前者の文字列が存在しない場合でも `indexOf` の-1により通り得る。`:356-365` の操作非表示検査は旧文言を探しており、実フォームの見出し `src/app/human-gates/HumanGates.tsx:345` の「判断を記録」が表示される故障をそのassertion単独では検出できない。他のassertionが無効、またはテスト全体が不要という意味ではない。これらの検出上の限界を別軸台帳 `batches/execution-detection-axis-human-gates-20261120.tsv` に追加した。

Webの `tests/project-maps/interaction.integration.test.ts` は39宣言で、生成登録は `:740` と `:780` が各3、`:974`、`:1136`、`:1183`、`:1214`、`:1233` が各2であることをソースの外側ループで確認した。残る32宣言は各1で、合計48の名目登録となる。`:1183` と `:1214` の内部ループは新たな登録ではない。個別分類は別途検証が必要で、先の報告受理が時期尚早だった点は変わらない。

Protocol `tests/runner-protocol-contract.test.ts` の第4報は冒頭で78宣言と記したが、個別列挙は77件で重複がなく、AST台帳の77行と一致した。行頭検索も77件だったが、それ自体は登録の完全性や実行を証明しない。報告は内部パラメータ・代替比較も未完了のため差し戻し、追加根拠を付けて再調査した。Control Plane continuity/handoffとRunner impact/initialの報告も部分報告として差し戻した。これらの分類は台帳に取り込んでいない。

宣言候補のループ、登録helper、子テストを静的に展開し、受理済み報告の個別記述と照合した。対象候補に対する名目上の登録ノード数は6,062、内訳は暫定A 4,182、照合済みB 1、暫定C 38、保留U 1,841。Control Planeは3,333（A 2,018、B 1、C 19、U 1,295）、Runnerは1,614（A 1,326、C 8、U 280）、Protocolは258（A 165、C 3、U 90）、Webは704（A 578、C 6、U 120）、Specは153（A 95、C 2、U 56）。台帳はruntime内の `batches/potential-case-provisional-v83-20261120.tsv`。認証Bootstrapでは受理済み再調査と従来A・Cが食い違う2ケースをUに戻した（`20261120T083818Z-test-audit-cp-bootstrap-uncertain-followup-slot-2-attempt-01.md:27-29`）。Preview fixture再調査でC候補1件が追加されたが、preview endpointの振る舞いへの寄与は未解決としてUを維持した（`20261120T083823Z-test-audit-web-preview-fixtures-followup-slot-3-attempt-01.md:32`）。Deployment検査2ファイルの独立再調査は、従来Aの24ノードも代替や固有性が未確定としたため、判断相違をUに戻した。安全条件の重要性を否定する判断ではなく、個別照合待ちである（`20261120T083741Z-test-audit-spec-deployment-uncertain-followup-slot-1-attempt-01.md:25-40`）。Runner CLI bridgeの受理済み再調査から5ノードを暫定Aとし、生成7件のうちfixture内assertionが捕捉され得る3件はUに残した。実socketを使うが別processや実Control Planeの検証ではない（`20261120T083233Z-test-audit-runner-bridge-uncertain-followup-slot-3-attempt-01.md:25-40`）。Web操作テストの再調査で8ノードを暫定Aに追加する一方、従来Aと再調査Uが食い違う8ノードをUに戻したため、集計値は変わらない。再調査報告を受理した後に、報告の36宣言・44登録という集計が台帳の39宣言・48名目登録と一致しないことに気付いた。受理は時期尚早だった。ソースの `test` 呼出しは39行であることを独立に確認したが、生成数と各分類には引き続き再検証が必要である（`20261120T083144Z-test-audit-web-interaction-uncertain-followup-slot-1-attempt-01.md:12,27-67`）。認証runtime ownerの11件は受理済み報告の潜在的A候補を暫定Aに反映した。同報告は通常CIのクリーンコンパイル対象外と評価しており、他テストとの厳密な一意性は未証明である。残る3件の価値はUとした（`../19/20261119T195438Z-test-audit-control-plane-batch-062-slot-1-attempt-01.md:24-39`）。Runner Scanner再試行の受理済み報告から27ケースの暫定Aと1ケースの暫定Cを反映した。B候補のうち再送失敗ケースは、先行成功後に例外を投げる重複callbackが呼ばれないことと完了維持を検査しており、成功する同一callbackの重複送信を検査する別ケースとは観測が異なるため暫定Aとした（`tests/unit/awop-09-09-secret-scanner-retry.test.ts:386-508`）。残る偽造proofのB候補1件は同等性を保留した。Cの1件はcached再認可時に特定mockが呼ばれないことの検査であり、Scanner全体への本文非開示を立証しない（`../19/20261119T195626Z-test-audit-runner-batch-051-slot-1-attempt-01.md:26-67`、`tests/unit/awop-09-09-secret-scanner-retry.test.ts:1034-1051`）。Runner VM境界の31ケースは受理済みレビューの暫定Aを反映し、報告でUの4件と前回報告でUとされた6件は保留した。実Guest条件は一部排他的で、模擬probeは実Guestの保証を示さない（`20261120T073147Z-test-audit-runner-batch-007-slot-2-attempt-03.md:25-70`）。Control Planeの子Task再計画に関する28末端ケースへ受理済み静的レビューの暫定Aを反映し、集約親3ノードと既知拒否理由1ケースはUに残した。mock transactionは実DBの原子性を証明しない（`20261120T073018Z-test-audit-control-plane-batch-112-slot-1-attempt-03.md:24-57`）。Web Map表示の17ケースに受理済み静的レビューの暫定Aを反映し、旧dialogなど3ケースと仕様記述の相違が未解消の自動分析1ケースはUとした（`20261120T072542Z-test-audit-web-batch-019-slot-1-attempt-02.md:25-45`）。これは実ブラウザやサーバ認可の検証ではない。実DB拒否の生成21ケースのうち診断到達を確認する1ケースを暫定A、他20ケースをUとした。汎用例外検査は意図しない早期失敗を許すため、各拒否原因や書込み後rollbackを証明しない（`20261120T071604Z-test-audit-cp-admission-generated-followup-slot-2-attempt-03.md:24-48`）。予約照合fenceの独立性1ケースは暫定Aとし、直接メソッドの利用契約が未確定のケースを含む残り20ノードはUとした（`20261120T071456Z-test-audit-cp-r7-lifecycle-followup-slot-1-attempt-03.md:24-33`）。Review integrationとTask状態ガードの29ケースは受理済み報告の暫定Aを反映し、7ケースをUに残した（`20261120T070012Z-test-audit-control-plane-batch-094-slot-1-attempt-02.md:26-63`）。Control Plane transportの24ケースは受理済み再調査の暫定Aを反映し、3ケースは契約不確実としてUに残した（`20261120T065800Z-test-audit-control-plane-batch-100-slot-1-attempt-02.md:26-52`）。初期計画admissionの27ケースは受理済み報告の暫定Aを反映し、同じparserの代替候補がある1件と報告のU 7件を保留した（`20261120T065611Z-test-audit-control-plane-batch-092-slot-1-attempt-02.md:26-61`）。Web設定APIの27件は受理済み再調査の暫定Aを反映し、3件をUに残した。サーバ認可や実ネットワークの検証ではない（`20261120T065418Z-test-audit-web-batch-021-slot-1-attempt-02.md:26-55`）。Control Plane Finalizer設定の47件は受理済み報告の暫定Aを反映し、B候補1件は代替が内部反復の途中である点を考慮してUに残した（`20261120T065222Z-test-audit-control-plane-batch-139-slot-1-attempt-02.md:27-78`）。Runner HTTP transportの53ケースは受理済み再調査の暫定Aを反映し、設定検証1ケースはUとした（`20261120T064818Z-test-audit-runner-batch-043-slot-1-attempt-02.md:26-41`）。Runner会話77ケースとワークフロー67ケースは受理済み再調査の暫定Aを反映し、残る8ケースはUとした（`20261120T064230Z-test-audit-runner-batch-069-slot-1-attempt-02.md:26-60`、`20261120T064301Z-test-audit-runner-batch-018-slot-2-attempt-02.md:26-61`）。計画制御97リーフは受理済み再調査の暫定Aを反映し、子の集約である親6ノードはUに残した（`20261120T063909Z-test-audit-control-plane-batch-147-slot-1-attempt-02.md:27-60`）。Web描画の64ケースは受理済み再調査の暫定Aを反映した。実ブラウザや実サーバ認可の検証ではない（`20261120T063506Z-test-audit-web-batch-014-slot-1-attempt-02.md:24-49`）。Control Planeの会話DBテスト141ケースは受理済み再調査の暫定Aを反映した。FKロック検査1件のC判定は、DB競合保証への関係からCoordinatorは採用せずUとした（`20261120T063321Z-test-audit-control-plane-batch-047-slot-1-attempt-02.md:26-88`）。Runnerの生成9ケースは受理済み再調査の暫定判断を反映した（`20261120T063049Z-test-audit-runner-loop-followup-slot-3-attempt-01.md:32-42`）。Webの旧Contract互換1件は対象テストと正式Ticketの受入条件を直接照合した（`tests/request-contract-approval.test.ts:924-931`、`AWOP-03-09-D3-scope-review.md:24-26`）。SpecのC 2件はCoordinatorが文字列一致のみのassertionを実ソースと照合した判断で、安全Gateの実行時検証が不要という意味ではない（`scripts/deployment/rollback-recovery-policy.test.ts:95,107`）。

これは全ケースの最終集計ではない。候補網羅性は未証明で、親と子をともに数え、suiteを含まず、条件付き登録や先行失敗による未登録を含む。異なる経路での同一ファイル読込も実行回数と区別する。A・Cの大半は受理報告の暫定判断の転記であり、全assertionの独立再検証ではない。Uは未確定の価値判断だけでなく、差し戻し報告や機械照合不足を含む。Dは実行選択とassertionの検出力不足を区別する別軸であり、この表の不在はD・E・Fがゼロという結論ではない。

実行選択と検出力の部分台帳はruntime内の `batches/execution-detection-axis-verified-v16-20261120.tsv`。静的報告に基づきCIのcompile対象外189ノード、opt-in未選択48ノード、実行glob対象外1ノード、guardの検出力に問題のある3ケース、timeoutの故障を隔離できない可能性のある1ケースを記録した。実際のCI履歴を確認したものでも、Dの全件集計でもない。例えばRunnerのcheckpoint監査では、期限切れ等の3生成ケースについて、別の拒否経路により対象guardの欠陥を検出できない可能性を報告している。3ケースは価値分類をUに残した（`../19/20261119T151327Z-test-audit-runner-batch-017-slot-2-attempt-01.md:26`）。

Runnerの `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts:2340-2370` では、startup診断と実Guest検証の2登録条件が排他的である。名目候補には両方を含むが、同じ環境で両方が登録される数ではない。2回目の報告は他テストとの同一境界比較が未完のため差し戻したが、その後の3回目を受理し、前回との分類不一致を除く31ケースを反映した（`20261120T072615Z-test-audit-runner-batch-007-slot-3-attempt-02.md:12,25-27,70-75`、`20261120T073147Z-test-audit-runner-batch-007-slot-2-attempt-03.md:25-70`）。

対象の `tests/integration/awop-04-13-initial-plan-admission.test.ts` については、TypeScriptの設定展開とimport解決後のProgramを静的に調べ、`tsconfig.control-plane-tests.json` の対象にも、そのimport経由にも含まれないことを確認した。したがって通常のクリーンなコンパイル対象外という既存台帳の記録を維持する。`RUN_DATABASE_INTEGRATION=0` によるskipは、仮に別経路で発見された場合の条件であり、コンパイル対象外と同じ事実ではない。既存の出力ファイルやCI実行履歴は確認していない。

## 検証と保留

- 台帳5,203行について、候補識別子の重複0、出典欠落0、分類値の不正0を機械的に確認した。この検査は抽出や意味判断の正しさを保証しない。
- 5リポジトリの対象ディレクトリのTypeScriptについて、`node:test` の名前空間import・require・動的importと、`test`／`it` の角括弧呼出し・`each`等の修飾形式を文字列検索し、一致はなかった。これは対象外の拡張子、別名、複数行表記、独自helperを含む全登録の網羅性を証明しない。
- 5リポジトリのHEADは指定基準commitと一致し、それぞれの対象testsまたはscripts配下の作業差分はなかった。
- 元報告の大規模整理を3件に分割して依頼したが、Control Planeの2件はプランモードを終了できず部分報告、Runnerも元報告の照合が未完了であり、いずれも差し戻した。
- 製品ソースやテストの変更、実行、Commit、Push、外部接続はしていない。

## 追加照合 v90

`potential-case-provisional-v90-20261120.tsv` はv89の6,062名目登録候補のうち、Control Planeの `tests/integration/request-intake-conversation.test.ts:1305-1344` をUから暫定Aへ変更した。実PostgreSQLの外部キーによるロック競合、タイムアウト時の未書込、解放後のenqueueをCoordinatorが直接確認した。実行はしていない。集計はA 4,264、B 1、C 38、U 1,759であり、実行数ではない。

Protocol `tests/task-transport.test.ts:380-414` の別種IDの拒否入力は正しいIDも欠くため、両ID共存だけによる拒否を独立して確認しない。`:417-432` の6入力中、ID欠落はenvelopeを置換する4入力のみである。`runner-api/task-transport.ts:481-495,518-525,550-565` は一部の項目をIDより先に、payload.kindをIDより後に検証する。再報告の「6入力ともID欠落」は誤りとして差し戻した。

Spec `scripts/deployment/migration-verification.test.ts:263-275` の2入力は1登録の内部ループであり、登録2件とした追跡報告の記述は誤り。台帳の1件は維持する。

## 追加照合 v91

Runner `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts:756-817,834-864` を直接確認し、合成Guest証拠から未測定・blockerを維持する登録と、mount失敗時のlifecycleを区別する登録の計2件を暫定Aに変更した。実Guestでの実測を示すものではない。`potential-case-provisional-v91-20261120.tsv` はA 4,266、B 1、C 38、U 1,757、計6,062名目候補。

さらに同ファイル `:1008-1030` のGuest起動シグナル不在に対する未測定・exit blocker維持を確認し、v92では1件を暫定Aに変更した。v92はA 4,267、B 1、C 38、U 1,756、計6,062名目候補。

v93ではWeb `tests/request-contract-approval.test.ts:853-862` のconversation GETにおける返信待ち状態の保持と型不正の拒否を直接確認し、暫定Aに変更した。返信待ち状態の区別は `requirements/03-request-contract.md:80` にある。v93はA 4,268、B 1、C 38、U 1,755、計6,062名目候補。

v94では受理済み `20261120T071456Z-test-audit-cp-r7-lifecycle-followup-slot-1-attempt-03.md:24-25` とControl Planeの `tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:301-356` を照合し、生成される4子のうちRESERVEDを暫定A、他の3子をUにした。fake transactionによる検査であり実DB原子性は示さない。v94はA 4,269、B 1、C 38、U 1,754、計6,062名目候補。

v95ではControl Plane `tests/unit/application-session.test.ts:452-475` の期限切れ・logout・復元世代変更後の旧Session拒否を直接確認し、復元前Session拒否の `requirements/13-decisions.md:34` に基づき暫定Aに変更した。受理済み追跡報告ではclean通常checkのcompile対象外とされており、固有価値と実行選択は別に扱う。v95はA 4,270、B 1、C 38、U 1,753、計6,062名目候補。

v96ではControl Plane `tests/integration/github-oauth.test.ts:414-436` の不正・重複transaction binding Cookieを伴うcallback拒否と下流処理なしを直接確認し、1登録を暫定Aに変更した。6種類のCookieは登録内の入力であり6登録ではない。対象ファイルは基準HEADのblobと一致し、OAuth依存はfixtureである。clean CIへの選択は別軸で、テストは実行していない。v96はA 4,271、B 1、C 38、U 1,752、計6,062名目候補。

v97では同OAuthファイル `:247-281,319-405,439-473` の7登録について、StateとCookieの結合、別browser bindingの拒否、成功時のSession属性、State拒否・欠落、code欠落、provider error時の処理停止を直接照合し暫定Aとした。対象はroute実体とstub依存の組合せであり、実OAuth通信・実DBの証明ではない。完全な代替探索は未完で、分類は暫定。v97はA 4,278、B 1、C 38、U 1,745、計6,062名目候補。

v98では同ファイル `:283-316,475-510` の3登録を、別startのbinding差とprovider・identity・session・runtime構成障害時の固定失敗として直接照合し暫定Aに変更した。state生成や障害はfixtureであり、実OAuth Providerを検査しない。v98はA 4,281、B 1、C 38、U 1,742、計6,062名目候補。

v99ではControl Plane `tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:19-79` のProject間選択・cursor継続・handoff前のcursor不変の4登録を直接確認し暫定Aに変更した。`requirements/07-conflict-and-gates.md:130` の公平性に対応し、queue repositoryは公平Schedulerを生成する。unitの観測であり実DBの競合や本番負荷を証明しない。旧Safety Queueに関わる残りは、B-09 Revision 1の安全Worker要件との関係を未解決としてUを維持する。v99はA 4,285、B 1、C 38、U 1,738、計6,062名目候補。
