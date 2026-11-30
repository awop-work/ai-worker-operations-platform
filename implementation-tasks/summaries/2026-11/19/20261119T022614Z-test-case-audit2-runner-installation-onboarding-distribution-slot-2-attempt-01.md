# test-case-audit2-runner-installation-onboarding-distribution 実行Summary

- Task: test-case-audit2-runner-installation-onboarding-distribution
- Worker: slot-2
- Attempt: 280b839a-b65e-4316-ae11-67d06468d06a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:26:14.084Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定29宣言を照合した。読み取り専用で調査し、テストや実アプリは実行していない。合成fixtureの結果は実プロセスや正式配布物の検証として扱っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|27|残す|AppからHTTPや認証情報付きURL、パス付きURL、余分な入力が渡ると、Pairing Codeの送信先や登録入力の境界が壊れる。末尾スラッシュの正規化も確認する。|src/runtime/runner-onboarding.ts:40、src/runtime/main.ts:1315、requirements/05-local-runner.md:40: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|59|残す|ApplicationsへコピーされたAppだけから導入する際、埋め込みmanifestの展開やCLIリンクが欠けるとインストールできない。DMG payloadのテストは既存distributionからのコピーであり、このApp単体からの再構成を代替しない。|packaging/release.ts:917、src/runtime/main.ts:1362、tests/unit/awop-05-10-r7-dmg-distribution.test.ts:120、requirements/05-local-runner.md:42: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|119|削除可|Proxyや失効Proxyを注入した登録応答を対象とするが、通常のApp入力はJSON経由、登録応答もHTTPクライアント経由であり、このテストの発生条件は製品境界で再現されない。通常の登録失敗とサービス起動抑止は256行で確認する。|src/runtime/main.ts:1323、src/runtime/main.ts:1416、tests/unit/awop-05-10-r7-app-onboarding.test.ts:256: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|161|削除可|登録成功時に一度登録し、その後サービスを開始してbindingだけを返す経路は、実HTTPクライアントと代替fetchを組み合わせた256行が呼出し順・出力を確認する。256行は実ネットワークや実Keychainの検証ではない。|tests/unit/awop-05-10-r7-app-onboarding.test.ts:256、src/runtime/main.ts:1323: 代替テストのassertionを静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|214|統合後削除可|登録処理が入力を含む例外を投げた場合、サービスを開始せず秘密を画面に出さない必要がある。256行のHTTP 403は失敗経路を通るが、入力を含む例外の非露出を直接確認しないため、その条件と失敗コードを256行へ移してから削除する。|src/runtime/main.ts:1354、tests/unit/awop-05-10-r7-app-onboarding.test.ts:226、tests/unit/awop-05-10-r7-app-onboarding.test.ts:283: 代替条件を静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|256|残す|登録HTTP応答の成功時にcredentialとstateを保存してから開始し、拒否時は保存も開始もしないことを確認する。順序が壊れると未登録サービス起動や登録失敗につながる。fetchとcredential storeは代替実装であり実接続・実Keychainの証拠ではない。|tests/unit/awop-05-10-r7-app-onboarding.test.ts:266、tests/unit/awop-05-10-r7-app-onboarding.test.ts:293、src/runtime/main.ts:1323、requirements/05-local-runner.md:46: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|300|残す|App向け登録失敗のJSON形式が崩れると、native側が失敗コードを解釈して復旧操作を示せない。呼出し元のテストはcallbackへ渡すコードを確認するが、シリアライズを確認しない。|src/runtime/main.ts:1299、src/runtime/main.ts:1539、native/runner-onboarding.swift:456、native/runner-onboarding.swift:491: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|309|残す|登録成功後のサービス開始失敗を登録自体の失敗と混同すると、利用者が再登録を試みるなど復旧が難しくなる。専用コードと入力・内部詳細を出さない挙動を確認する。|src/runtime/main.ts:1333、native/runner-onboarding.swift:491、tests/unit/awop-05-10-r7-app-onboarding.test.ts:351: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|358|残す|登録済みAppからのサービス再開時に、開始呼出しと成功応答が欠けると画面が再開を完了できない。309行は登録後の開始失敗であり別経路。|src/runtime/main.ts:1392、src/runtime/main.ts:1555、native/runner-onboarding.swift:326: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|376|残す|登録済みAppの再開で開始が失敗した際、失敗終了と安全な案内が必要。309行の登録中エラーとは別のコマンド経路である。|src/runtime/main.ts:1392、src/runtime/main.ts:1410、native/runner-onboarding.swift:326: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|76|残す|配布物が大きくなった場合の容量計算や丸めが壊れるとDMG作成が容量不足で失敗する。値の例と不正サイズ拒否を確認するが、実DMG作成そのものは確認しない。|packaging/release.ts:1351、packaging/release.ts:1403: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|120|残す|DMG payloadのApp、Applicationsリンク、manifest、CLIリンクやFinder表示が壊れると導入または後続の配布検証が失敗する。macOS以外ではFinderフラグを検証しない。|packaging/release.ts:998、packaging/release.ts:1031、requirements/05-local-runner.md:34: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|163|残す|macOSでFinder非表示設定に失敗した場合、中途半端なpayloadを成功扱いせず一時コピーを消し、元distributionを変更しないことが必要。chflagsは故障注入であり実配布物検証ではない。|packaging/release.ts:1031、tests/unit/awop-05-10-r7-dmg-distribution.test.ts:170: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|193|残す|異なる形式のmanifestをDMG payloadとして受け入れると配布形式の整合が失われる。正常なDMG manifestを使う120行は拒否経路を代替しない。|packaging/release.ts:984、packaging/release.ts:1006、requirements/13-decisions.md:180: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|207|残す|検証失敗と非busyのdetach失敗が同時に起きると、両原因を保持し、無条件再試行やマウント中ディレクトリの削除を避ける必要がある。|packaging/release.ts:1210、packaging/release.ts:1298、tests/unit/awop-05-10-r7-dmg-distribution.test.ts:220: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|244|残す|DMG内容の検証失敗後でも最初のdetachが成功した場合、一時マウントディレクトリを削除し元の検証失敗を保持する。276行は一度busyになった後の成功であり、最初のdetach成功を直接確認しない。|packaging/release.ts:1210、packaging/release.ts:1298、tests/unit/awop-05-10-r7-dmg-distribution.test.ts:276: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|276|残す|一時的なbusyでdetachが失敗してから成功する場合、再試行し、元の検証失敗を保持したまま一時ディレクトリを片付ける必要がある。実hdiutilは使わない故障注入。|packaging/release.ts:1210、tests/unit/awop-05-10-r7-dmg-distribution.test.ts:285: 静的照合
- CASE|tests/unit/awop-05-10-r7-dmg-distribution.test.ts|310|残す|busyが継続する場合、再試行が無限に続く、またはマウント中の場所を消すと配布検証や復旧に影響する。回数制限とマウント保持を故障注入で確認する。|packaging/release.ts:1210、tests/unit/awop-05-10-r7-dmg-distribution.test.ts:329: 静的照合
- CASE|tests/integration/awop-05-10-c1-runtime-adapter.test.ts|49|残す|既存entrypointと隔離された合成adapterの接続で、可用性、heartbeat、lease、再接続とcleanupの遷移が切れると安全停止や復旧に影響する。このケースは実プロセス、socket、実接続の動作や性能の証拠ではない。|tests/integration/awop-05-10-c1-runtime-adapter.test.ts:49、tests/integration/awop-05-10-c1-runtime-adapter.test.ts:73、requirements/05-local-runner.md:54: 静的照合
- CASE|tests/integration/awop-05-10-c1-runtime-adapter.test.ts|111|削除可|選択distributionの検査対象はコンパイル済みworktreeへのsymlinkを置いた合成レイアウトであり、実配布Appの内容や起動を確認しない。49行のruntime検証を維持し、実配布物は別の配布検証で扱う。|tests/integration/awop-05-10-c1-runtime-adapter.test.ts:23、tests/integration/awop-05-10-c1-runtime-adapter.test.ts:111、packaging/release.ts:1228: 静的照合
- CASE|tests/integration/awop-05-10-c1-runtime-adapter.test.ts|127|削除可|test-only activationやfixture固有フィールドの拒否を確認するケースで、通常の製品入力経路ではない。利用者の登録入力は別の製品パーサーと27行で確認する。|tests/integration/awop-05-10-c1-runtime-adapter.test.ts:127、src/runtime/runner-onboarding.ts:40、tests/unit/awop-05-10-r7-app-onboarding.test.ts:27: 静的照合
- CASE|tests/integration/awop-05-10-c1-runtime-adapter.test.ts|164|削除可|合成fixtureの明示initialize、再利用禁止、snapshotと二度目のcleanupを検証する。実サービスのprocessやsocket解放を観測しておらず、通常の合成実行完了後のcleanupは49行が確認する。|tests/integration/awop-05-10-c1-runtime-adapter.test.ts:164、tests/integration/awop-05-10-c1-runtime-adapter.test.ts:97: 静的照合
- CASE|tests/integration/awop-05-10-c1-runtime-adapter.test.ts|205|削除可|fixture一文件から特定のimport文字列がないことと固定のゼロ値を確認するが、推移的な依存や実process・socketの解放は証明しない。49行もこの合成実行のゼロ値を確認する。|tests/integration/awop-05-10-c1-runtime-adapter.test.ts:205、tests/integration/awop-05-10-c1-runtime-adapter.test.ts:97: 静的照合
- CASE|tests/integration/awop-05-10-c1-runtime-adapter.test.ts|245|削除可|テストファイル自身を選択entrypointにし、Proxy例外を注入してfixtureのエラー分類と仮想状態のcleanupを確認する。通常の製品entrypointへProxy例外が渡る経路や実リソース解放を示していない。|tests/integration/awop-05-10-c1-runtime-adapter.test.ts:234、tests/integration/awop-05-10-c1-runtime-adapter.test.ts:245: 静的照合
- CASE|tests/unit/runner-local-control.test.ts|6|残す|未登録でもCUIのhelpからAI選択、起動、タスクと会話の入口を発見できなければ利用者が初期操作を進めにくい。helpは登録操作より前に処理される。|src/runtime/runner-local-control.ts:7、src/runtime/runner-local-control.ts:69: 静的照合
- CASE|tests/unit/runner-local-control.test.ts|22|残す|保存設定がなく環境のproviderが不正な場合、サービスを開始せず入力値を含まない診断を返す必要がある。設定の優先順位を調べる39行とは失敗条件が異なる。|src/runtime/main.ts:1446、src/runtime/main.ts:1476、src/runtime/runner-ai-agent-settings.ts:36: 静的照合
- CASE|tests/unit/runner-local-control.test.ts|39|残す|利用者が保存したproviderが旧環境設定より優先されず、または設定が公開権限で保存されると、意図しないCLI選択やローカル設定の露出につながる。GUIの合成テストは保存ファイルの権限と環境変数の優先順位を代替しない。|src/runtime/runner-ai-agent-settings.ts:20、src/runtime/runner-ai-agent-settings.ts:36、src/runtime/runner-ai-agent-settings.ts:41、tests/unit/runner-ai-agent-ui.test.ts:44: 静的照合
- CASE|tests/unit/runner-local-control.test.ts|50|残す|設定先がsymlinkの場合に対象を上書きせず、公開権限の設定を読み込まない必要がある。39行の正常保存ではこれらの故障条件を確認しない。|src/runtime/runner-ai-agent-settings.ts:20、src/runtime/runner-ai-agent-settings.ts:41、tests/unit/runner-local-control.test.ts:50: 静的照合
- CASE|tests/unit/runner-local-control.test.ts|63|残す|CUIの選択保存後に明示startで一度だけサービスを呼び、不正なstart引数では呼ばないことが必要。設定関数単体の39行やApp用開始コマンドはCUIの引数処理を代替しない。|src/runtime/runner-local-control.ts:69、tests/unit/runner-local-control.test.ts:69、src/runtime/main.ts:1392: 静的照合

## Findings

- 報告（未検証）: 指定29宣言の内訳は、残す22件、削除可6件、統合後削除可1件。削除可の判断は、指定ケースが観測する実行経路と近い代替に基づく。
- 報告（未検証）: requirements/05-local-runner.md:34、42、46、54はDMG、App登録、credential保存、LaunchAgentを定める。fixtureによる成功を正式署名・公証済み配布物や実Keychainの検証と同一視できない。
- 報告（未検証）: package.json:15、21-23と.github/workflows/ci.yml:72-87から、通常のnpm testはunitを実行し、CIはintegrationも別に実行することを確認した。今回いずれも実行していない。

## Follow-up

- なし
