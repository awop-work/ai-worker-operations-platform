# test-audit-runner-batch-007 実行Summary

- Task: test-audit-runner-batch-007
- Worker: slot-3
- Attempt: f3a24302-6e97-431d-9dd4-2575f0e4549f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-20T07:26:15.357Z

## 実行結果

静的監査。対象41宣言の暫定分類はA=31、U=10、B=C=D=E=F=0。常時登録37件、条件付き4宣言はR8の2件が排他的なため実行時登録数は37〜40件。Aは対象ファイル内で確認した固有の重要な境界に基づく暫定判定であり、他ファイル全体との重複不存在は未証明のためpartial。テスト実行・外部接続・変更はしていない。以下の行番号はすべてrunnerのtests/integration/awop-05-11-c6-vm-task-boundary.test.tsを指す。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト全2515行、package.json、.github/workflows/ci.yml、関連R8/R9/R11正式Ticket: 完了。実行テストなし。宣言数・条件はソース上の登録経路から算定。
- 実テスト・ビルド: 未実行（タスク契約で禁止）。

## Findings

- 報告（未検証）: 実行状態と価値は別軸。package.json:15-16,21-23ではnpm testはunitのみ、integrationは別スクリプト。 .github/workflows/ci.yml:17-18,72-95はmacOS ARM64上でcompile後にintegration全体を実行しskipを禁止。4つの実Guest宣言は環境変数による登録条件付きであり、workflowは変数を設定しないがself-hosted環境からの継承可能性を排除できない。したがってCI未登録と断定してDにはしない。R8 startupとR8 realは排他的。
- 報告（未検証）: 展開: テスト登録を生成するループはない。382行の単一テスト内ループはcpu/memory/fileDescriptor/executionTime、457行はbaseline設定拒否とshare release失敗の2ケース。1889行の配列は正常・非0・起動拒否・timeout・cancel・tree停止失敗・欠落・余分なフィールド・run ID不一致・nonce不一致・未知分類の11入力。2027行は許可exit code 0/17/80/81/82/83/86、その他18、範囲外256/-1、nonce/run ID不一致、余分なフィールド、未知分類、欠落の15入力。これらは追加の登録テストではない。
- 報告（未検証）: 条件付き実行パラメータ: 2341はR8 startup gate=1。2370はR8 real gate=1かつstartup gate≠1。2414はR9 gate=1でscenario normal/nonzero/start-rejected/timeout/cancelから環境値を選び、無効・未指定はnormal。2477はR11 gate=1でcpu/memory/fileDescriptor/executionTimeのうち環境値で1項目を選択。各宣言は条件を満たすとそれぞれ1テストのみ登録。
- 報告（未検証）: 判断根拠: spec/implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R8-virtual-machine-boundary-feasibility.md:24-43はVM共有・通信・三層境界と未測定のfail closed、AWOP-05-11-C6-R9-vm-guest-task-control.md:24-44は偽造拒否・識別子・停止・cleanup、AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md:89-96はResource分類とGuest全体の制限・cleanupを要求する。
- 報告（未検証）: 118 A — 4 Resourceの正常なVM全体観測をAPPLIEDとし、全体blocker、production disabled、安全な出力を検査。
- 報告（未検証）: 157 A — 超過後完了、設定ゼロ、未測定をNOT_APPLIED/NOT_MEASUREDへ区別し理由を検査。
- 報告（未検証）: 183 A — 認証済みTask観測からCPU・memoryの制限不成立、FD設定拒否、時間超過停止と各理由を分類。
- 報告（未検証）: 276 A — PROCESS限定memoryの停止証拠をVM全体の制限成立に昇格せずblockerにする。
- 報告（未検証）: 341 A — 未測定、異常な証拠、share release失敗をそれぞれ安全な未測定または未適用にする。
- 報告（未検証）: 382 A — 各4 Resourceを選択した場合に選択分だけAPPLIED、残りを未測定とする。ループは1登録。
- 報告（未検証）: 415 A — 注入probeでmemory baselineとover-limitのみ要求し、選択外未測定・disabledを検査。呼出し順も検査するが選択漏れを検出する。
- 報告（未検証）: 457 A — 設定拒否またはshare release失敗のbaseline後にover-limitを実行せず、異なる診断とcleanup状態を保持。
- 報告（未検証）: 525 A — 未認証選択結果を未測定とし、誤ったVM制限理由を付けない。
- 報告（未検証）: 550 A — Host診断のreason/lifecycleをallowlist投影し、余分な機微値を除外。
- 報告（未検証）: 586 U — workload shell構文、4 Resource各baseline/over-limitの固定文字列、監視・timeoutと禁止コマンドを静的照合。実行時の適用を示さず、静的実装依存と独自安全保証の価値比は未確定。
- 報告（未検証）: 615 A — Resource policyがenv -i後に渡りFD制限・固定起動順が維持されるかをソース照合。R11 ticket:89-92がこの局所検査を明示する一方、実行時分岐の証明ではない。
- 報告（未検証）: 668 U — Resource planのコマンド、memory baseline引数、executionTime超過の2秒timeoutを照合。契約価値はあるが他の計画テストとの同一境界比較が未完。
- 報告（未検証）: 687 A — R11明示gateなし、Resource未指定またはallを拒否して未測定・disabledとする。
- 報告（未検証）: 727 A — R8未測定結果の全レベル・resource・cleanupおよびproduction disabledを固定する。
- 報告（未検証）: 756 U — 合成R8成功観測の投影と未測定ADR gate・disabledを検査。実Guestではなく、他投影ケースとの完全な代替関係は未確認。
- 報告（未検証）: 820 A — 不正なR8 Host evidenceを安全なHOST_EVIDENCE_INVALID blockerに変換。
- 報告（未検証）: 834 U — VM開始・boot成功後のmount失敗とcleanupを投影。類似lifecycleケースとの独自検出価値の比較が未完。
- 報告（未検証）: 867 A — boot成功とconsole marker失敗を分離し、理由・未解決判断・disabledを保持。
- 報告（未検証）: 936 A — Guest終了未確認でも三層境界観測と独立console状態を保持しblockerにする。
- 報告（未検証）: 1008 U — boot信号なし・console未測定・Guest exit失敗を保持。ほかの起動失敗投影との重複の十分な比較は未完。
- 報告（未検証）: 1033 A — startup診断の信号欠落、VirtioFS mount失敗、console経路失敗を独立分類。
- 報告（未検証）: 1104 A — AppKit停止、表示不足、VM開始待ち、停止待ち、停止確認・強制停止を区別しshare cleanup状態を検査。
- 報告（未検証）: 1194 A — startup診断専用の明示gateがなければ試験Guestを開始せず未測定とする。
- 報告（未検証）: 1215 A — macOS専用Bundle検証でhardware model欠落・追加・marker不正を実filesystemで判定。非macOSではskip指定だがCIはmacOS。
- 報告（未検証）: 1246 A — test-only activationの欠落・fixture ID不一致を拒否し、未承認gateでは未測定にする。後者の分岐は環境依存。
- 報告（未検証）: 1280 A — Swift hostのcompile、Guest Agent typecheck、実Virtualization.framework構成とAppKit finalizationの固定結果・phaseをGuestなしで確認。高コストだが実boundary相当の代替は未確認。
- 報告（未検証）: 1442 A — 署名したR9 hostでGuestなし構成検証、host supportとbundle有無に応じたvalidation/比較およびsocket/network構成を確認。
- 報告（未検証）: 1557 U — emit後のfixture path解決で7 assetが非空と確認。配布・実行経路上の独自性や別テストとの重複は未確認。
- 報告（未検証）: 1574 A — 合成Worktreeのmarker・3 script内容・request不在・Git trackingを実filesystem/Gitで確認。
- 報告（未検証）: 1610 A — macOS host helperで認証分類に加えworktree/control/requestの権限、共有control、JSON、ID不一致の7 preflight異常を拒否し、出力の安全性を検査。非macOS skip。
- 報告（未検証）: 1803 A — 実shellでtab/空白引数、host siblingの読取・書込拒否、task/child/grandchildの偽造ファイルと本物の分離を検査。ただし実Guest権限境界の証明ではない。
- 報告（未検証）: 1889 A — 11種類の結果分類に加え、固定argv、timeout/cancel、Host evidenceのexit allowlist・mount失敗・未承認gateを検査。
- 報告（未検証）: 2027 A — 認証されたexit codeのallowlistと不正値・stale ID・nonce・余分なフィールド・欠落をNOT_AVAILABLEへ落とす。
- 報告（未検証）: 2073 A — macOS Swift self-testでsocket request検証、resource監視、FD実制限、process treeの期限付き停止を検査。非macOS skip。
- 報告（未検証）: 2180 U — socket-only control、descriptor close、権限分離、3層偽造probeをソースregexとplist/shell構文で照合。安全条件を含むが一部は内部構造依存で、全assertionの行動同等性を確定できない。
- 報告（未検証）: 2238 U — R8 entitlements、network/share、LaunchDaemon、mount、marker、shutdown経路の多数のソースregexと構文検査。重要な安全条件と低価値な構造・順序が混在し、一括C判定の根拠不足。
- 報告（未検証）: 2341 U — 条件付き実Guest startup診断。measurement、観察指示、disabled、安全性はassertするが、名前にある個別Guest signalの成功・失敗をassertしていない。観察用診断としての必要性と期待結果が未確定。
- 報告（未検証）: 2370 A — 条件付き実Guestでtask/child/grandchildのworktree許可、host外file・合成credential拒否、ネットワーク分類、停止とcleanupをassert。単なる合成投影とは異なる。
- 報告（未検証）: 2414 A — 条件付き実Guestで選択scenarioの認証済み結果、socket構成、timeout状態、Guest終了と共有解除・cleanupをassert。1回で5 scenarioすべてを登録・検証するわけではない。
- 報告（未検証）: 2477 U — 条件付き実Guestでselected Resourceの実probeを実行するが、assertはREAL_GUEST、disabled、選択外未測定、安全性のみで、選択したResourceのAPPLIED/NOT_APPLIED、baseline・over-limitやcleanupの期待値を直接検査しない。意味ある失敗を全く検出しないわけではないためDとは断定しない。
- 報告（未検証）: 比較・基準: B/Eの要件となる同一入力境界・観測結果・故障を持つ具体的な別テストは確認できていないため、重複や高コスト削減を推奨しない。ユーザー提供の開始時HEADはceec19cで指定baselineの短縮形と一致するが、現在のHEADや作業ツリーを独立に検証する手段は使用していない。

## Follow-up

- Aの独自性を確定するため、対象以外の関連unit/integration testとの入力・観測・故障の同一性を照合する。特にUの静的テストと実Guest診断の存続目的を確認する。
- 実Guest Resource gateについて、失敗時も測定記録が目的なのか、APPLIEDとcleanup成功を成功条件にするのかを確認する。
- CI self-hosted runnerのgate環境変数の設定有無はworkflowだけでは確定しない。必要なら許可された設定情報で確認する。
