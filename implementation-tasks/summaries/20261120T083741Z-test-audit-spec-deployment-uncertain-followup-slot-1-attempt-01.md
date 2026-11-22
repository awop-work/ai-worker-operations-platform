# test-audit-spec-deployment-uncertain-followup 実行Summary

- Task: test-audit-spec-deployment-uncertain-followup
- Worker: slot-1
- Attempt: 5d884a3d-2edb-4460-b22a-8faa234cd5c1
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-20T08:37:41.745Z

## 実行結果

2ファイルの全テストと生成ケースを静的に調査。静的な文字列存在検査は運用上重要な条件を対象としていても実行保証ではなく、同等性・一意性を証明できないものはUとした。CI選択と検出価値は別に評価。

## 変更Path

- なし

## 検証

- read-only: 対象テスト、関連テスト、workflow、package/tsconfig、requirements、対象実装を静的確認: 完了。テスト・ビルド・ネットワーク接続は契約により未実行。CI実績は未確認。

## Findings

- 報告（未検証）: 判定基準: Uは無価値の意味ではなく、必要な固有検出または同じ入力・観測・失敗を持つ代替の証拠が不足することを意味する。A/B/E/Fは証明要件を満たさない場合に推定しない。Dは本質価値と別軸。以下のMはscripts/deployment/migration-verification.test.ts、Pはscripts/deployment/production-workflow.test.ts。
- 報告（未検証）: M:28 U — loopbackの指定DB名・schemaを受理し構造化結果から秘密値を除く。M:43の拒否とは入力・受理結果が違う。M:43 U — remote、専用名そのもの、別名、private schema、余分なqueryを拒否しURLと秘密値を隠し、2件の拒否文言を検査。M:182のCLI拒否はremote一例のみで同じ境界全体ではない。M:64 U — exact名だけtrue、末尾空白・別名false。実際のTTY確認・reset中止は直接観測しない。
- 報告（未検証）: M:71 U — 存在しないPrismaを起動した失敗が固定の抑制メッセージとなり秘密値を含まない。実Prismaが接続情報を出力した失敗は再現しない。M:80 U — failureは8段階（initial cleanup、clean deploy/status、upgrade cleanup、prior deploy/status、target upgrade/status）、final-result、final-throw、temporary-throw、noneの計12値。モック呼出順、失敗時停止、最終DB cleanup SQL・一時ディレクトリ削除、exit、成功表示、cleanup失敗警告・秘密抑制を検査。実DBでの原子性や削除は未観測。M:356の静的順序検査は確認と初期resetの実境界を置き換えない。
- 報告（未検証）: M:154–207 U — 各script（migration、compatibility）×4生成テスト: 引数不足はstatus 1・stdout空・Usage、opt-in欠落はstatus 1・stdout空・変数名付き拒否、remote URLはstatus 1・stdout空・固定拒否、専用URL欠落はstatus 1・stdout空・設定指示。子プロセスの出力を検査するが接続を監視していないため「without connecting」は証明されない。M:461/494は類似の欠落opt-inでも秘密URLを与え、M:461は不正opt-inの追加値も扱うため一括Bとしない。
- 報告（未検証）: M:211 U — 不在checkoutに対しsource、commit order、tree、Prisma lockfileの各エラーを検査。M:222 U — 不在checkoutのcompatibility Git拒否文と終了コード128を検査。いずれも成功経路や任意のGit出力漏出を証明しない。M:230 U — opt-inはyesのみ受理、TAP 1 pass/0 skipはtrue・1 skippedはfalse。DB接続そのものは検査しない。M:244 U — failure書式のstage/exit code、null表現と特定秘密語・改行の不存在。M:252 U — 子プロセス失敗出力にsecretを与えて非漏出、成功stdoutを捕捉。M:244の純粋formatterとは入力境界が異なる。
- 報告（未検証）: M:263 U — 2生成入力: guard変更、guardありseed変更。固定エラーと元ファイル無変更を確認。実際の旧版fixture互換や正常な書換え後の挙動は未確認。M:277 U — 固定2 commit、確認呼出、test/compile/alias rewrite/Prisma generate、seed状態、scratch削除の文字列存在。固定commit選定と確認・後片付けは意味のある安全契約だが、到達可能性、実際の実行・終了処理は証明せず、正当な構文変更にも弱い。実装 scripts/deployment/run-local-application-compatibility.ts:9、:177、:247、:348。
- 報告（未検証）: M:291 U — append成功、prior削除/順序不一致、checksum変更の結果を純粋関数で確認。実Git export・実DB deployとは別境界。M:307 U — 一時Git commitからschema、nested model、lock、migrationの内容・checksum・0600 modeを確認、README非exportも確認。実Prisma検証は行わず、README除外や正確な実装modeが独立契約かは未確認。M:356 U — prior/target validateの正確な文字列と確認のソース上の順序のみ。M:80はモックされた正常確認時の検証呼出を観測するが拒否・非TTY・実Prismaが異なり同等ではない。
- 報告（未検証）: M:374 U — staging workflowのcontrol-plane build:web分岐、build禁止、Docker実行に至る文字列順を確認。実行・有効な分岐を保証しない。M:391 U — preflight/deploy両shellでOAuth credential名と環境変数割当を文字列確認。clean-deploy.test.ts:1573は読み取り不能credentialのpreflight拒否を実行するが両scriptの設定値やdeploy時の同じ失敗を網羅しない。M:404 U — sourceReleaseIdとartifactDigest、releaseId式の文字列。clean-deploy.test.ts:1134は同一source・異なるartifactのrelease IDの実動作を別fixtureで検査し、workflow生成式の実行を直接代替しない。
- 報告（未検証）: M:416 U — 特権tree確認のheredocがservice-user validation文字列より前、旧形式存在チェックの不存在を確認。実権限・拒否・symlink安全は非観測。M:429 U — staging workflowにschema directory指定を含みschema.prisma単体指定を含まない。M:454 U — remote deployのvalidate 1形式、migrate status文字列4個、単一schema指定禁止。両者は異なる運用境界で、4回という数は実装形式だがdirectory指定は複数ファイルschemaの意味を持ち得る。M:307のexport検査ではPrismaが全modelを読むことは保証されない。
- 報告（未検証）: M:435 U — package→deploy→cleanupの文字列順、release directory渡し、artifact upload/download等の旧文字列・独立deploy jobの不存在。直接引渡しは運用経路であり、特定のstep名や記法は実装形式。workflow-runtime-package.test.ts:27–98は実packageとruntime内容を検証するがworkflow deploy先やArtifact経路の不使用は同じ観測ではない。
- 報告（未検証）: M:461 U — opt-in欠落で拒否・URL非漏出、不正値 ['', 'YES', 'true', 'yes ']ごとに固定拒否、yesでUsageに進む。M:494 U — compatibilityのopt-in欠落とDATABASE_URLのみ指定時の拒否・URL非漏出。M:528 U — migrationでDATABASE_URLだけを与え専用URL要求・漏出防止。M:154–207に似たテストはあるがfallback環境変数の有無や秘密露出観測が異なる。いずれも実DB通信の不発を直接監視していない。
- 報告（未検証）: P:12 U — production environment、main ref、enabled変数、release.json、production URL、host、fetch-depth、ancestor commandを存在検査。requirements/10-deployment-and-quality.md:63はproduction originを指定し、.github/workflows/deploy-production.yml:134–137は実際に条件を組合せるが、テストは各文字列が同一の有効gate内にあるか、条件論理や実行可否を検査しない。P:23 U — staging名、dispatch、environment、deploy script、host文字列の存在のみで稼働やdispatch実行を保証しない。
- 報告（未検証）: P:31 U — fetch/install/SSH準備のstep名順、credential削除trap、mirror clone、read-only mount、npm ciと一部credential文字列のinstall block不在。機密隔離は重要だがtrap実行、全資格情報の非到達、lifecycleが実際に隔離されたことは非観測。P:46 U — dispatch.shにref="main"がありAWOP_DEPLOY_REFがないことのみ。外部dispatchの実際のrefは未観測。P:52 U — productionの2 systemd unitのworking directory・port、remote scriptの部署ディレクトリ、および旧名称・port不在。レイアウトは運用契約だがunit実行・競合・remote変更を検証しない。
- 報告（未検証）: P:73 U — staging/production各1テスト、それぞれ9入力: legacy正常、forward pending正常、stale attempt、failed status、migration欠落、非array、unsafe名、非string、duplicate。実shellから抽出したNode validatorを子プロセスで実行し受理時migration JSON、拒否時終了1・指定stderr・stdout空を確認。staleはclean-deploy.test.ts:1542の同一release retryと類似するが、後者はstaging実deployと記録の境界であり9種・両環境の同一入力観測を証明しない。P:68–71の正規表現抽出はshell整形へ脆く、validatorが実deployで正しく呼ばれる保証はない。
- 報告（未検証）: P:118 U — staging/production各1テスト、それぞれ10入力: schemaVersionなしlegacy、legacy names [1,1]を受理、環境違い、failed、stage未完了、source違い、artifact違い、互換性false、migration unknown、names欠落を拒否。抽出Node validatorの終了コードとstdout/stderr空を確認。legacy許容は明示的互換挙動であり、obsoleteと判断できない。clean-deploy.test.ts:1348–1399はstagingのhealth失敗時のrollback/停止を検証するが同じ10レコード・両環境の網羅とは異なる。requirements/10-deployment-and-quality.md:140は状態・互換性不明時の停止を要求する。
- 報告（未検証）: CI別軸: package.json:17およびtsconfig.deployment-tests.json:5–8は両testをcompileしてnode --testのglobへ含める。.github/workflows/deploy-staging.yml:3–12,31–50とdeploy-production.yml:3–12,31–50は各自のpath-filtered PRおよびdispatchのvalidateで実行する定義。両workflowは自環境deployment変更を選択するが、たとえばproduction側のみの変更でstaging workflowが選択される保証はない。実CI実行・成功、branch protectionや必須check指定は未確認。Dとして全件CI非実行とは判定できない。
- 報告（未検証）: 具体的な代替案は提案段階: 静的gate検査を、workflow条件を構造的に読み、main以外・無効・PRの組合せを評価する検査に置換することは候補だがGitHub Actions実行環境自体とは等価と未証明。validatorの抽出テストを実remote-deploy fixtureへ統合すれば配線も観測できる候補だが、全入力・両環境・副作用と費用の比較が未了。したがって安価な同等E、削除可能なB/Fと断定しない。

## Follow-up

- A/B/E/Fの確定には、候補ごとに入力・観測・検出失敗を対応付け、実DB／実権限／Actions境界を保持できる根拠とCI必須設定・実行実績を追加確認する。
- 特に静的source検査の到達可能性、確認拒否後のreset不発、credential非到達、実rollback安全性は別途適切な境界で検証が必要。
