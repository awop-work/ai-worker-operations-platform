# test-audit-normalize-runner-067 実行Summary

- Task: test-audit-normalize-runner-067
- Worker: slot-1
- Attempt: 4fc19f62-920b-4535-931c-b00b02bfd964
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T03:45:56.043Z

## 実行結果

独立した静的照合の結果、受理済み batch 067 の対象は4ファイル、宣言17件・静的に登録されうるテスト17件。原分類はいずれもAで、検討した代替との同等性は示されず、分類変更は提案しない。実行数・成功数ではない。テスト実行、ファイル変更、外部接続は行っていない。

## 変更Path

- なし

## 検証

- read-only static inspection: 対象17宣言、直接import、関連代替、requirements、tsconfig、package scripts、CI workflowを照合。テスト・コマンド実行なし。

## Findings

- 報告（未検証）: 基準と限界: 原報告は spec/implementation-tasks/summaries/2026-11/19/20261119T203444Z-test-audit-runner-batch-067-slot-1-attempt-01.md:12,24-44。開始時提供情報は ceec19c を示すが、現在のHEAD・差分との一致は独立検証していない。要求の根拠は spec/requirements/08-maps.md:72-80、spec/requirements/05-local-runner.md:50、spec/requirements/13-decisions.md:34。以下の行番号は読取時の Runner ファイル。
- 報告（未検証）: 登録数: worker 2、graph 5、conversation 4、identity 6。宣言・潜在登録とも計17、各 A=17、B=0、C=0、D=0、E=0、F=0、U=0。原報告の分類は暫定的なケース単位の判断であり、各assertion単位ではない。全リポジトリに同等テストが存在しないことまでは証明していない。
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph-worker.test.ts:5 — 原A、支持。12,000関数でノード数、timer進行、正常exitとparse失敗exitがsettle前にそれぞれ1回を検査。直接解析 tests/unit/initial-analysis/static-code-graph.test.ts:20 は失敗値を見るがworker、親timer、exit順序は検査しない。timerは進行を示すだけで応答時間の上限を保証しない。
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph-worker.test.ts:41 — 原A、支持。50,001関数のlimit例外とexit 1回を確認。tests/unit/initial-analysis/static-code-graph.test.ts:36 は100,001未解決callを直接入力し結果値を検査する別の入力・故障境界であり、workerの伝播・exitを代替しない。負荷の妥当性は実測していない。
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:6 — 原A、支持。alias付きlocal callのターゲット、import辺3本とTYPE、未解決dynamic call 1件、式本文の非包含を確認。graph:20は欠落import・shadowingの別入力で同じalias/type境界を検査しない。
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:20 — 原A、支持。未解決relative import・dynamic import・shadowingと既知callからCALLS 1本、未解決3件、別の不正構文で明示的parse失敗を検査。worker:5も不正構文を扱うがworker例外とexitを対象とし、同じgraph誤辺検査ではない。
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:29 — 原A、支持。同じ既知関数への通常callとoptional callを対比し、CALLS 1本・未解決1件を検査。graph:6のdynamic memberは異なる構文と解決境界。
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:36 — 原A、支持。100,001回の未解決呼出しから直接limit失敗値を検査。worker:41は関数数超過とworker例外・終了を対象とするため同等ではない。
- 報告（未検証）: tests/unit/initial-analysis/static-code-graph.test.ts:42 — 原A、支持。指定ファイル集合に対し許可assetのanalyzedPaths・IMPORTS、欠落・scope外・.envの除外、CALLS 0、未解決1、ノード0、protocol parser通過を検査。ただし入力はメタデータであり、filesystem readの不在を監視していない。
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:14 — 原A、支持。実ファイルbinding/consent storeで未登録・同意なし・古いgeneration・別runner・registration不一致・別projectを拒否し、成功3回のroot列とcall数、停止中の保留、binding削除後の拒否を検査。tests/unit/runner-conversation-repositories.test.ts:32,65はproject/generation/consentやstopと一部重なるがstub storeを用い、全状態遷移・root列を代替しない。二つのrepositoryがある間のrootはundefinedで、二つのrootを順に渡すことを検証しているわけではない。
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:105 — 原A、支持。制御されたcontext待機中のrespond重複拒否、stop後のSAFE_STOPPED、scoped root/factoryとbase adapter stopなしを検査。inspection側の同時実行・停止は同ファイル:188の別境界。
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:162 — 原A、支持。registration欠落、runner、owner、origin、generationの5種それぞれでinspect拒否、prepare未実行を検査。5入力は単一test内のloopであり5件の登録ではない。respond側の:14ではorigin変更をこのinspect前処理境界で検査しない。
- 報告（未検証）: tests/unit/installed-conversation-cli-supervisor.test.ts:188 — 原A、支持。prepareを保留中のinspect重複拒否、stop後のpending拒否、adapter inspect 0回とstop 1回を検査。:105のrespondとscoped adapterの取消しとは入力・結果が異なる。
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:82 — 原A、支持。HTTPS、SSH、SCP、非GitHub、正規化済み、percent decode、および不正URL風2入力のfallback出力を明示し、9種の危険なremote入力はhelper :51-58で固定の匿名化errorを確認。9回は1登録のloop。malformed URL風の2件は拒否ではなくfallback受理であり、万能なURL拒否とは解釈できない。
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:122 — 原A、支持。root相対化、rootそのもの、外部・非絶対入力、separator正規化、相対traversalと絶対path拒否を検査。symlink脱出の実検証ではない。
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:153 — 原A、支持。許可済み同一project bindingとfakeGit :61-79で公開identityの正確なshapeとroot非包含を検査し、readLocalGitRepositoryIdentityも検査。:246は例外時の匿名化で故障境界が異なる。実Git動作は未検証。
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:186 — 原A、支持。mock Gitの非remote、異なるremote、missing branch、異project bindingに対して4種類の固定errorを検査。:276は検査順序とGit非実行を明示するため代替にならない。
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:246 — 原A、支持。local rootを含むmock Git例外が汎用errorへ変換され、rootがmessageに含まれないことを検査。:153の正常値非包含と障害入力が異なる。
- 報告（未検証）: tests/unit/local-repository-identity.test.ts:276 — 原A、支持。拒否bindingと無効repositoryを同時に与え、binding-invalidとGit非呼出しを検査。:186の異project errorだけでは優先順や副作用の不在は証明できない。
- 報告（未検証）: 生成・条件: worker:8-10,42のArray.fromとgraph:37のrepeatはsource生成でtest登録でない。conversation:175-184とidentity:104-119は各1登録内のloop。対象4ファイルにtestのskip/todo/条件付き・追加test登録は見当たらない。静的potentialを観測実行と混同しない。
- 報告（未検証）: 直接import: 4対象ファイルはnode:test、assert、対象実装またはprotocol parserを直接importし、相互のtest importやtest helper importはない。identity:24-79のfixture/error helperは同一ファイル内。runner全体で対象test名への明示参照検索は一致なし。ただし動的生成パスや外部からのimportを完全には排除できない。worker実装 src/initial-analysis/static-code-graph-worker.ts:14-22,31-48 はgraphを呼びexit時に結果をsettleする実経路。
- 報告（未検証）: CI選択: tsconfig.test.json:3-8 は tests/**/*.ts をコンパイル対象とし、package.json:21-22 のunit globは対象2階層を選択。 .github/workflows/ci.yml:3-7,16-18,72-76 はPR/main pushのmacOS ARM64 jobでcompile後にunit実行。ただし依存準備や前工程の成功が必要で、実際のCI履歴・実行結果は未確認。package.json:22はunit以外にfinalizerとtransportも含む。

## Follow-up

- 現在の対象snapshotと原報告時baselineの一致、およびCI実行結果が必要なら別途read-onlyで確認する。テストの負荷・時間や別の代替による完全同等性は未検証。
