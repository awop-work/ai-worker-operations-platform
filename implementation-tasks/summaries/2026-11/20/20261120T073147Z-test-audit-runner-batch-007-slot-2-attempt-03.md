# test-audit-runner-batch-007 実行Summary

- Task: test-audit-runner-batch-007
- Worker: slot-2
- Attempt: 6e347dd6-81f2-4d81-ad05-5214f5086fcf
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T07:31:47.411Z

## 実行結果

静的監査: test宣言41、無条件37、条件付き4。登録数は環境により37〜40件で、実行や成功を意味しない。一次分類はA=37、U=4、B/C/D/E/F=0。Aは指定Ticketと対象ファイル内の境界を根拠とする暫定保持判断であり、リポジトリ全体のあらゆる代替実装について一意性を証明したものではない。実行状態と検出価値は重なり得る。条件付き実Guestテストも価値分類とは別にCI登録を確認する必要がある。以前の監査分類は使用せず、テスト実行・変更は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象test、package.json、CI/release workflow、R8/R9/R11正式Ticket、対象fixture定数: 宣言と条件、assertionを確認。テスト・build・外部接続は契約に従い未実施。
- 静的検索: 対象fixtureの主要projection/classifier呼出しをtests内で検索: 検索した識別子について対象integrationファイル以外のtest呼出しは見つからず。別名や異なる経路の完全な重複は未証明。

## Findings

- 報告（未検証）: 根拠: specのimplementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R8-virtual-machine-boundary-feasibility.md:13-48、AWOP-05-11-C6-R9-vm-guest-task-control.md:13-49、AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md:78-102は、三層隔離・認証済み結果・停止とcleanup・資源分類・未測定のfail-closedを要求する。
- 報告（未検証）: CI: runner/package.json:15-23は通常npm testをunitに限定し、integrationのglobに対象を含める。runner/.github/workflows/ci.yml:16-19,72-95はmacOS ARM64でintegrationを実行しskip=0を要求する。条件付き未登録はskipとして数えられない。workflowには実Guest gateの設定がないが、self-hosted環境の継承値は不明なので絶対に登録されないとは断定できない。runner/.github/workflows/runner-release.yml:86-94はintegrationを実行しない。
- 報告（未検証）: 登録: runner/tests/integration/awop-05-11-c6-vm-task-boundary.test.ts:2340-2477の条件付き4宣言のうちR8 startupとR8 realは排他的。R9とR11は各々独立。R8 startupはSTARTUP_DIAGNOSTIC=1、R8 realはREAL_GATES=1かつstartup!=1、R9/R11はそれぞれのREAL_GATES=1。各Guest bundleなども必要。R9はnormal/nonzero/start-rejected/timeout/cancelから環境で1つ選択し、R11はcpu/memory/fileDescriptor/executionTimeから1つ選択する。これらはループ登録ではなく各宣言につき実行時最大1ケース。
- 報告（未検証）: 以下のパスはすべて runner/tests/integration/awop-05-11-c6-vm-task-boundary.test.ts。:118 A — R11全4資源の正常観測をAPPLIEDに分類し、全体blocker・disabled・安全値を確認。
- 報告（未検証）: 同:157 A — 超過完了、未設定、未測定をNOT_APPLIED/NOT_MEASUREDに区別し理由を確認。
- 報告（未検証）: 同:183 A — 認証Guest観測からCPU・memoryの未強制、FD設定拒否、時間超過停止と理由を分類。
- 報告（未検証）: 同:276 A — process単位memory観測をVM全体の適用済みに昇格しない。
- 報告（未検証）: 同:341 A — 不正evidence、未測定初期値、共有解除失敗時のfail-closedを確認。
- 報告（未検証）: 同:382 A — 選択資源だけAPPLIED、残りは未測定。cpu/memory/fileDescriptor/executionTimeをテスト本体内で反復し、別登録しない。
- 報告（未検証）: 同:415 A — 疑似Task結果で選択memoryのbaseline→over-limitのみ実行し、他資源は未測定であることを確認。
- 報告（未検証）: 同:457 A — baseline設定拒否とshare release失敗の2通りでover-limitを起動せず適切な診断にする。2シナリオは1登録内。
- 報告（未検証）: 同:525 A — 未認証の選択結果を未測定のまま保ち、適切な理由だけ返す。
- 報告（未検証）: 同:550 A — Host診断の理由・lifecycleの許可値だけを出力し、機密やpathを除外。
- 報告（未検証）: 同:586 A — 固定資源workloadのshell構文、資源別phase、自己制限や外部通信を含まないことなどを静的検査。脆い文字列検査も混在するが、R11 Ticket:39-51,89-96の自己制限禁止に対応。
- 報告（未検証）: 同:615 A — env -i後の資源Policy引渡し、FD wrapper順序、通常Task環境非混入をソース検査。Ticket R11:89-92が局所検査を明示。
- 報告（未検証）: 同:668 A — memory baselineとexecutionTime over-limitを固定R9 command/argvおよびそれぞれ15秒・2秒に計画。
- 報告（未検証）: 同:687 A — 明示gateなし、resource省略、all指定を拒否し未測定・disabledとする。3入力は1登録内。
- 報告（未検証）: 同:727 A — R8未測定結果の全level、lifecycle、資源およびdisabledを検証。levelはROOT/CHILD/GRANDCHILDの本体内ループ。
- 報告（未検証）: 同:756 A — 固定Guest観測を投影し、未証明ADR gateやproduction能力に昇格しない。
- 報告（未検証）: 同:820 A — 余分なrawデータを含む不正Host evidenceを安全なblockerに変換。
- 報告（未検証）: 同:834 A — VM開始成功・Guest boot成功・Worktree mount失敗を個別に保持。
- 報告（未検証）: 同:867 A — boot成功とconsole marker失敗、理由、cleanup、未測定gateを分離。
- 報告（未検証）: 同:936 A — Guest終了blockerでも3階層の結果とconsole状態を維持。
- 報告（未検証）: 同:1008 A — bootおよびconsole信号がない場合の未測定と終了blockerを保持。
- 報告（未検証）: 同:1033 A — 起動信号欠落、VirtioFS mount失敗、console失敗の3診断を1登録内で区別。
- 報告（未検証）: 同:1104 A — 6つのtimeout phase列でAppKit、表示、VM開始・停止と共有解除の状態を分離。
- 報告（未検証）: 同:1194 A — startup専用gateがない場合に実Guestを開始せず未測定にする。
- 報告（未検証）: 同:1215 A — macOS用Guest bundleのhardware model欠落・追加・marker不正を検査。非Darwinではskip指定、CIはDarwin。
- 報告（未検証）: 同:1246 A — testOnlyとfixture IDを厳密検査し、不正入力または未承認gateを拒否。後者は環境次第でassertion自体を通らない。
- 報告（未検証）: 同:1280 A — macOS SDKを使う実Swift compile/typecheck、VM設定、AppKit finalizationとphase順序を検査。unit mockでは実SDK境界を置換できない。
- 報告（未検証）: 同:1442 A — 署名付き実Swift helperのR9 VM構成、host support別のfail-closedとbundle有無の分岐を検査。bundle未設定の場合は構成実検証PASSを要求しない。
- 報告（未検証）: 同:1557 A — TypeScript emit後に7 fixture assetsを実際に読み出せることを確認。asset反復は1登録。
- 報告（未検証）: 同:1574 A — 合成worktreeにvalidator入力を生成し、内容・Git追跡・実request不在を確認。
- 報告（未検証）: 同:1610 A — 実Swift Host preflightで7つのworktree/control/request異常と認証結果分類、漏えい防止を検査。macOS以外skip。7異常は1登録内。
- 報告（未検証）: 同:1803 A — 実shellでtabを含むargv、control sibling読書き拒否、task/child/grandchildの偽造結果拒否とHost request保護を検査。
- 報告（未検証）: 同:1889 A — 正常・非0・起動拒否・timeout・cancel・停止未完了・欠落・余分なfield・run ID不一致・nonce不一致・未知分類の11入力、計画とHost projection・gateも検査。11入力は1登録。
- 報告（未検証）: 同:2027 A — 認証済み出口コードの許可分類と範囲外、異なるrun ID/nonce、余分なfield等の15入力を検査。15入力は1登録。
- 報告（未検証）: 同:2073 A — 実Swift self-testでsocket request検証、資源監視、FD制限、TERM期限後のprocess group全体停止を確認。macOS以外skip。
- 報告（未検証）: 同:2180 U — plist/shell構文とsocket、認証、権限分離、偽造防止の多数のsource文字列を検査。安全上の目的はあるが、個々の正規表現は振る舞いを証明せず、低価値な実装詳細Cとの分離には追加分析が必要。
- 報告（未検証）: 同:2238 U — plist/shell構文に加えLaunchDaemon・mount・marker・shutdown等を文字列で追跡。安全に関係するが広範な実装詳細との混在により一次価値を確定できない。
- 報告（未検証）: 同:2341 U — 明示startup gate時の実Guest診断。STARTUP_DIAGNOSTIC、画面観測指示、blockerと安全値はassertするが、個々のGuest signalの成功はassertしない。観察用途としての価値とCI外での運用要件の確証が必要。
- 報告（未検証）: 同:2370 A — 明示gate付き実Guestで3階層のworktree許可、外部repository/合成credential拒否、network分類、stop/exit/share/cleanupをassert。R8 Ticket:24-48に対応し、unit投影の代替ではない。
- 報告（未検証）: 同:2414 A — 明示gate付き実Guestで選択したR9シナリオの認証結果、終了分類、装置、停止とcleanupをassert。5選択肢は1実行に1シナリオ。
- 報告（未検証）: 同:2477 U — 明示gate付き実Guestで1資源を測定するが、選択資源のAPPLIEDやbaseline/超過、cleanup成功を直接assertせず、非選択資源の未測定・安全値等をassertする。テスト成功だけでR11受入を意味しない。Ticket R11:21-23,89-102の実測Evidenceは別途確認が必要。
- 報告（未検証）: B/Eの具体的な同一境界・結果・障害を満たす代替は確認できず割り当てていない。Dは『workflowがgateを設定していない』だけではself-hosted継承環境の不可能性を証明できず、また:2477も意味あるassertionを含むため割り当てていない。Fも互換性・動的参照を含む廃止証拠不足。
- 報告（未検証）: baselineは依頼記載ceec19caf5a86c11c8bd5c9709473338aa5586ae。提供された開始時git statusは短縮ceec19cで整合するが、完全hashや調査中の変更は独立検証していない。

## Follow-up

- 条件付きケースの実際のCI登録状況を判断するには、権限あるCoordinatorがself-hosted runnerの該当gate設定の有無と実行レポートを確認する。値やGuest情報の公開は不要。
- Uの4件は、静的な安全契約と実装文字列を分離し、特にR11選択資源・cleanupの判定が外部Evidence手順で保証されるか確認する。
