# test-audit-runner-vm-broad-followup 実行Summary

- Task: test-audit-runner-vm-broad-followup
- Worker: slot-3
- Attempt: 0a6fc8a8-2e18-4b49-ad70-6f92f8c5a35c
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-20T14:51:25.661Z

## 実行結果

読み取り専用で対象41登録と、登録ではないループ・選択入力を調査した。観測可能な重要契約はA、代替・価値を確定できないものはUとし、実行・検出上の制約Dは別に記載した。全Repository横断の同等代替と指定フルCommitの独立照合は未完了のためpartial。テスト・ビルド・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 読み取り専用: 対象テスト、package.json、CI、R8/R9/R11正式Ticket、関連テスト・fixtureの検索: 実施。実行・ビルド・ネットワーク操作なし。全代替探索と完全SHA照合は未実施。

## Findings

- 報告（未検証）: 根拠: spec implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R8-virtual-machine-boundary-feasibility.md:13-43 は三層のFile・Credential・通信、停止、未測定を要求。AWOP-05-11-C6-R9-vm-guest-task-control.md:24-44 は認証結果、偽造拒否、argv、停止とcleanupを要求。AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md:89-96 はGuest全体の資源、未測定とPolicy環境の区別を要求。以下の行番号はすべて runner/tests/integration/awop-05-11-c6-vm-task-boundary.test.ts。Aは調査した代替範囲で固有の重要faultを示し、全コードベースでの数学的な唯一性を意味しない。
- 報告（未検証）: 118 A: 合成REAL_GUEST証拠を投入しCPU 4、memory 268435456、FD 64、time 2をAPPLIED、blocker/disabled/unavailable、安全値と検査。382は選択投影であり全資源同時の同一入力ではない。
- 報告（未検証）: 157 A: CPU・memory COMPLETED、FD setting 0、time未測定についてNOT_APPLIED/NOT_MEASUREDと理由、disabledを検査。118は成功証拠のみ。
- 報告（未検証）: 183 A: CPU/memory LIMIT_NOT_ENFORCED、FD LIMIT_SETTING_REJECTED、time TIMEOUTという4入力を同一登録内で分類し、診断・setting・投影分類・理由を検査。157は観測からの導出を通らない。
- 報告（未検証）: 276 A: PROCESS scopeのmemoryをTASK_VMへ昇格せずNOT_APPLIED、理由、blockerを検査。341にもPROCESS入力があるがcleanup失敗を同時に含むため同一境界ではない。
- 報告（未検証）: 341 A: 1登録内の3入力は未測定作成、rawLogを含む不正証拠、共有解除FAIL。NOT_MEASURED/invalid理由と、memory NOT_APPLIED・他資源未測定・blockerを検査。820は別R8 schema。
- 報告（未検証）: 382 A: 1登録のループ入力cpu、memory、fileDescriptor、executionTimeの各選択で選択資源APPLIED、他は未測定・理由・disabledを検査。4登録ではない。
- 報告（未検証）: 415 A: 注入fake task runnerでmemory baseline→over-limitの2呼出しと選択資源のみAPPLIEDを検査。実Guestではない。457は失敗時の順序停止で異なる。
- 報告（未検証）: 457 A: 1登録でbaseline設定拒否、shareRelease失敗の2入力を試し、baselineのみ呼出し、分類・診断・共有解除・他未測定を検査。415の成功ケースは失敗時の追加Guest起動を検出しない。
- 報告（未検証）: 525 A: 未認証memoryの選択投影が未測定・認証失敗理由となり、VM limit unavailableとは混同しないことを検査。入力を直接構築し、認証の実行経路自体は検査しない。
- 報告（未検証）: 550 A: unsafe reason/path/nonce/credentialと不正lifecycleを注入し、allowlist reasonと固定lifecycleのみ残ることを検査。出力漏えい防止の境界。
- 報告（未検証）: 586 U/D: 資源4種×baseline/over-limitの文字列、CPU/memory/FD/timeのworkload、自己ulimit禁止、Agent参照、shell構文を検査。静的文字列は動作保証ではない。615と2073は別観察点で完全な代替は未確認。
- 報告（未検証）: 615 U/D: Swift source上のenv -i後policy引数、FD wrapper順序、sudo、通常環境にpolicyがないことを正規表現・文字列順序で検査。R11 ticket:89-92の特定回帰に対応するが、実際のnil/nonnil環境値の動的観測ではなく、等価代替未確認。
- 報告（未検証）: 668 A: resource memory/baselineとexecutionTime/over-limitの2入力から固定command、argv、15秒/2秒を検査。1889はnormal/timeout/cancelの別シナリオ。
- 報告（未検証）: 687 A: real gate未設定、gate設定後のresource欠落・allの計3入力でNOT_MEASURED、全資源未測定、blockerを検査。起動していないことを直接spyで検査するものではない。
- 報告（未検証）: 727 A: R8未測定結果の全levelの7境界項目、lifecycle、資源の未測定とdisabledを検査。756は測定済み入力で異なる。
- 報告（未検証）: 756 A: 合成R8成功観測を投影し、選択したLAN・guest loopbackの保持、ADR gate未測定、blocker/disabledを検査。全level全フィールドの保持までは検査しない。
- 報告（未検証）: 820 A: rawLog付き不正R8 host証拠を安全なHOST_EVIDENCE_INVALID/blockerにする。341はR11でschemaと入力が異なる。
- 報告（未検証）: 834 A: VM start/guest boot成功・mount失敗の未測定証拠でreasonと完全lifecycleを検査。1008はboot未確認の異なる入力。
- 報告（未検証）: 867 A: boot成功とconsole marker失敗を独立維持し、cleanup・blocker・理由・未解決事項を検査。936はさらにguest exitが失敗する異なる境界。
- 報告（未検証）: 936 A: guest exitとconsoleが同時にblockedでも3 levelのworktree、外部repository、credential、LAN、外部宛先の結果を維持。loopbackの各値はここでは検査しない。
- 報告（未検証）: 1008 A: bootもconsoleも未観測、guest exit blockedの入力について両方未測定とreasonを検査。834/867はいずれもboot PASS。
- 報告（未検証）: 1033 A: no signal、VirtioFS mount失敗、console失敗の3入力を1登録で投影し個別lifecycle、disabled、安全値を検査。すべてのreasonやcleanup項目はassertしていない。
- 報告（未検証）: 1104 A: 1登録中の6 phase列はAppKit stall、view未表示、VM start pending、stop pending、stop確認済み、forced-stop確認済み。各reasonまたはstart/exit/share/cleanupの違いを検査。1033はhost timeout phase推定を通らない。
- 報告（未検証）: 1194 A: startup診断gateなしでNOT_MEASURED、test-only理由、disabledを検査。1246はR8通常probeの別gate。
- 報告（未検証）: 1215 A/D: macOSのみ、合成bundleでhardware-model欠落→存在→marker不正のfalse/true/falseを検査。ファイル実在を使うが本物のGuest model妥当性検証ではない。
- 報告（未検証）: 1246 A: 正しいactivation parse、testOnly欠落throw、誤fixture probe拒否、real gate未設定時のみinactiveを検査。最後の分岐は環境次第で実行されない。
- 報告（未検証）: 1280 A/D: Swift host 3 sourceの実compile、Guest Agent typecheck、実Virtualization構成checkおよびAppKit finalizationプロセスの固定JSON・phase順序を検査。Guest起動なし。1442も同じ3 sourceをcompileするがR9構成と署名を検査し、AppKit finalizationは代替しない。
- 報告（未検証）: 1442 A/D: Swiftをcompile、ad-hoc署名しR9構成check。host SUPPORTED/UNAVAILABLE、bundle有無に応じてvalidation/comparisonを検査し、PASSならsocket 1/network 0/share 1の実構成JSONを検査。bundleなしまたはhost unavailableなら実構成validate成功を要求しない。1280はR8構成でsocket追加を検査しない。
- 報告（未検証）: 1557 A: emit後に7資産 task-command.sh、task-command-r9.sh、resource-task-command.sh、vm-host.swift、startup-diagnostic-host.swift、task-control-host.swift、vm-host.entitlements をreadFixturePathで読めることを確認。1574はWorktree準備でありemit後の解決経路の代替ではない。
- 報告（未検証）: 1574 A: 実一時Git worktreeを準備しmarker・3 scriptの内容、request不存在、4入力がGit追跡済みであることを検査。1557はasset解決のみ。
- 報告（未検証）: 1610 A/D: 1登録のno-Guest Swift host preflight。result classifierの固定exit分類・未認証・開始前・deadlineを検査後、7入力 worktree-mode、control-mode、legacy-shared-control、control-inside-worktree、request-mode、request-json、request-fieldsそれぞれの拒否理由、VM未開始、機密非出力、投影を確認。7登録ではない。macOS限定、実VMなし。
- 報告（未検証）: 1803 A/D: 実shellと一時worktreeを使い、読める/書けるhost sibling request拒否、実tabと文字列backslash-t区別、task/child/grandchild marker、偽造result拒否、host request不変を検査。置換済みローカルパス・同一Host権限のためGuestの権限分離自体は証明しない。
- 報告（未検証）: 1889 A: 一登録中の11 result入力は正常、非0、起動拒否、timeout、cancel、tree未停止、欠落、余計なrawLog、runId不一致、nonce不一致、未知分類。別途argvとtimeout/cancel plan、host証拠正常・exit分類不正・mount欠落、inactive gateを検査。2027はexit codeの別出力境界。
- 報告（未検証）: 2027 A: 15入力は0、17、80、81、82、83、86、18、256、-1、nonce不一致、runId不一致、rawLog余分、未知classification、undefined。許可されたexit分類またはNOT_AVAILABLEを検査。1889のtaskOutcome分類だけでは同じ出力漏えいを検出しない。
- 報告（未検証）: 2073 A/D: macOS SDKで実Guest Agent self-testをcompileし、socket request parserの正常・余分field・ID・nonce・timeout不正、resource monitoring、FD limit、実process groupのTERM deadline/SIGKILLを検査。後者3つは主にexit statusのみで内部観測詳細は未検査。実Guest/Virtio socketなし。
- 報告（未検証）: 2180 U/D: R9 host/agent/daemon/task scriptのsocket-only構成、認証やnonce、descriptor close、sudo、偽造試行の文字列とplist/shell構文を検査。1803/2073は局所動作を補うが、静的検査の全入力・faultとの完全同等は未確認。文字列存在はruntime安全保証ではない。
- 報告（未検証）: 2238 U/D: R8 entitlement、固定share/network、起動・mount・marker・shutdown順序の文字列、およびplist/shell構文を検査。1280の実構成checkと2370の実Guestは一部重なるが全静的観測の代替は未確認。
- 報告（未検証）: 2341 A/D: startup gate=1のときのみ1登録。実Guest診断はmeasurement、screen観察指示、blocker/disabled、安全値のみassertし、boot/mount/console成功や画面の人間による観察完了はassertしない。
- 報告（未検証）: 2370 A/D: R8 real gate=1かつstartup gate≠1のとき1登録。実Guestのtask/child/grandchildごとのworktree、外部repository、合成credential、LAN/外部・guest loopback、停止cleanupを検査。host loopbackはNOT_MEASURED、consoleは測定済みであれば成功不要。
- 報告（未検証）: 2414 A/D: R9 real gate=1のとき1登録。環境からnormal、nonzero、start-rejected、timeout、cancelのうち1つを選び未知値はnormalへfallbackする。各実行で期待outcome/exit、認証socket、構成、停止cleanupを検査するが、5登録または1回で5実行ではない。
- 報告（未検証）: 2477 A/D: R11 real gate=1のとき1登録。cpu、memory、fileDescriptor、executionTimeの1つを環境で必須選択し、実R9 probe経由のmeasurement、blocker、disabled、他資源未測定、安全値を検査。選択資源のAPPLIED、設定値、baseline/over-limit成功、cleanup PASSは直接assertしないため、この登録のpass単独では資源適用成功を証明できない。
- 報告（未検証）: CI選択D: runner/package.json:15-16,21-23 のnpm testはunitのみ、integration scriptは対象ファイルをglob選択。runner/.github/workflows/ci.yml:72-95 はcompile後integration全体を実行し、fail/skipを0とする。4 real-Guest登録は各環境gateによる条件付き登録であり、workflowは当該gateやGuest bundleを設定していないが、self-hosted環境の継承値はこの静的読取では断定できない。未登録はskip数に現れない。
- 報告（未検証）: 代替・削除判断: 1280と1442の重複compileはコスト候補だが、AppKit finalizationとR9 entitlement/構成checkが異なるため、現時点でEにはできない。R10 integrationの登録は別のRunner ingress seam（tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts:369）であり、R8/R9/R11の実Guest測定の同等代替とは確認できない。B/E/Fを確定する同一入力・観測・fault・実境界・動的参照の証拠は不足し、削除を推奨しない。
- 報告（未検証）: Snapshot制約: 開始時git情報にはceec19cが示されるが、指定フルSHAと現在のファイル内容の独立した照合は行っていない。全テスト集合での代替・互換性・動的参照の完全探索も未完了。

## Follow-up

- 指定フルCommitと対象ファイルの一致を読み取り専用で検証し、B/E/F候補ごとに全関連テスト・fixture・動的参照を照合する。
- 実Guest R11登録の選択資源classificationとcleanupのassert不足を、削除判断とは別の検出上の制約として確認する。
