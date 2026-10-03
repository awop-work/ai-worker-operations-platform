# AWOP-05-10-R25: アンインストールでApplicationsのRunnerも取り除く

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.2、利用者のApplications内アプリも一緒に削除する依頼
- 対応AC：下記受け入れ条件
- 依存：AWOP-05-10-R24（DONE）
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60` とR24までの受入差分

## 目的

0.1.12のアンインストールは常駐Runnerと専用データを削除しても、ApplicationsへコピーしたAWOP Runner.appを残す。利用者はアプリも一緒に消すよう明示的に依頼した。アンインストールの確認後、常駐停止と専用データ削除に加え、対象と確認したApplicationsのコピーをmacOSのゴミ箱へ移し、画面も終了できるようにする。

## 対象

- 既存NativeアンインストールactionにAppコピーの解除を接続する。対象候補はOS標準の `/Applications/AWOP Runner.app` と、OS account homeの `Applications/AWOP Runner.app` のみ。実行中Appがその候補自身の場合も処理する。AWOP-owned versions配下から起動した場合も既知候補を確認する。App候補を検索で無制限に広げたり、任意Path・HOME環境値を削除対象へ受け入れたりしない。
- 候補の親／Appのsymlink、実体のcanonical path、Bundle Identifier `app.awop.runner`、コード署名と同じRunner配布者のidentityを確認する。名前だけで削除しない。別App・偽装・不正署名・越境・未知のコピーは削除せず、必要なら未完了を正直に案内する。管理者権限を取得したり署名検査を迂回したりしない。コード署名の比較は公開identityだけを使い、秘密情報やRaw Logを画面へ出さない。
- 取消では常駐停止・ファイル移動・子Process起動を行わない。確認画面にApplicationsのアプリもゴミ箱へ移すことを日本語で表示する。Returnの安全な初期操作はキャンセルを保持する。
- App候補を安全に確認してから既存Local uninstallを実行する。常駐停止・plist解除・専用データ／対象認証削除の失敗ではApp移動へ進まない。成功後にmacOS標準のゴミ箱移動でAppコピーをApplicationsから取り除く。強制的なrecursive deleteや全アプリ管理DBリセットは使わない。
- Appの移動に失敗した場合、Local削除が終わっている可能性を含む日本語の未完了案内と再試行を用意する。次に画面を開いてもLocalインストールが消えた後のAppsコピーだけの残存を検知して操作できる。2候補の片方だけ移動した場合や既に存在しない場合も安全に再試行でき、完了を偽らない。
- 自身のAppが移動／AWOP-owned実行ファイルが削除されても、結果を表示して既存「終了」でGUIを閉じられる。常駐停止後に再登録・再起動しない。既存の登録・ペースト・system CA・終了・接続との排他・Server失効未確認の案内は保持する。UIとmacOS filesystemの処理は既存Native境界へ局所化し、汎用cleanup frameworkや不要なhelper Processを作らない。
- READMEと配布手順の「外側のAppは自動削除しない」を更新する。対象と確認できる標準Applicationsコピーは同じ操作でゴミ箱へ移す。開発用配布原本、Downloads、DMG内、他App、他Runner、利用者のRepository／Worktree／Git・AI CLI Credentialは削除対象ではない。UIに開発用保持ルールを露出させない。
- Versionをpackage.json／lockfileで0.1.13へ揃える。状態Data／Protocol／Control Plane APIを変更しない。

## Write Scope

- `native/runner-onboarding.swift`
- `native/runner-app-removal.swift`（分離が実際に必要な場合のみ）
- `native/runner-host.swift`（Native内部の接続に必要な最小変更のみ）
- `package.json`
- `package-lock.json`
- `README.md`
- `docs/dev/runner-distribution.md`
- `tests/unit/runner-onboarding-uninstall.test.ts`
- `tests/unit/runner-onboarding-finish-button.test.ts`
- `tests/unit/runner-onboarding-edit-menu.test.ts`
- `tests/unit/runner-app-removal.test.ts`（必要なfilesystem／署名境界テスト）
- `tests/integration/runner-app-self-uninstall.test.ts`（署名済み使い捨てコピーのCoordinator検証が必要な場合）

Runtime TypeScriptへの変更が本当に必要になった場合は、Workerは実装前に理由と最小ScopeをReportへ返す。勝手にScopeを広げない。

## 対象外

利用者のRunner再インストール・登録・実Keychain変更・実Server失効、未知のApp／Downloads／配布原本の削除、他Repository変更、Staging／本番公開、Commit／Push／PR、Agent Session再起動。Workerは本物のApplications・Trash・LaunchAgent・登録を変更しない。

## 受け入れ条件

- [x] 確認後、Local uninstall成功と署名／所有境界を確認した標準Applicationsコピーのゴミ箱移動が同じactionにつながり、未登録でAppsコピーだけが残る場合にも操作できる
- [x] 取消・Local失敗・不正署名／別App／symlink拒否では対象外を変更しない。App移動失敗・部分成功後の再試行・重複実行を正直に扱い、GUIを終了できる
- [x] 実actionの合成fixtureと使い捨てApp配置のfilesystem検証でApplicationsからの消失と保持対象を確認し、旧実装ではこの回帰テストが失敗する。Workerは実ユーザーのAppやKeychainを変更しない
- [x] 関連Test、型検査、Nativeを含むBuild、既存終了／Edit／system CA回帰、diff checkが成功し、Versionと文書が一致する
- [x] Coordinatorが通常Runnerへ統合し、署名・公証済み0.1.13を永続保持、ローカル配布metadataとHTTPS実取得checksumを検証する。署名済みコピーに対する署名判定と実ゴミ箱移動を隔離fixtureで確認する

## 開始Gate・検証・Coordinator担当

R24はDONE、Worker-1はIDLE、対象baselineは通常RunnerとWorkerで一致し保存済み。既存受入差分を保持して増分だけ実装する。TypeScriptのテストSource規約、choose-effective-tests、Native UIの既存設計を使う。削除・署名・排他の変更なので状態の文字列一致だけで検証を完了せず、実actionと使い捨てDirectoryで境界・失敗・再試行を検証する。テスト専用の内部依存注入は可だが、製品CLI／環境値から署名やApplications境界を緩める入口を作らない。

Coordinator用に、署名済みAppを入力として使い捨てコピーの実署名判定・FileManagerゴミ箱移動を確認できる最小のテストまたは手順をReportで引き渡す。実ユーザーのApplications・現在の登録情報を使わず、一時Directoryと同じNative関数を使える内部fixtureが望ましい。テスト入力の隔離Rootは製品から変更できないようにする。

このMacのRunnerは前の明示依頼でアンインストール済みなので、本修正のために再インストール・再登録しない。Coordinatorは通常Runnerで新版配布物を生成し、既存の同一Apple署名・公証サービスとKeychain承認を継続適用する。永続引渡し先は `implementation-tasks/acceptance-artifacts/AWOP-05-10-R25/`。署名・公証・staple・Gatekeeper・DMG検証後にローカル配布とmetadataだけを0.1.13へ更新する。旧0.1.12公開DMGとsidecarは新版確認後に整理し、R24の署名済み原本はchecksum再確認のうえ復旧用に保持する。macOSの一覧表示が即時消える保証や全体DBリセットはしない。

## Coordinator受入記録（2026-10-03）

- Worker attempt-01のReportと実差分を確認して回収。7変更PathはWrite Scope内で、通常Runnerへの増分統合後もWorker Snapshotと一致する。既存受入差分は保持した。
- 実action fixtureは取消、Local失敗、別App・不正署名・symlink拒否、部分移動、削除済みruntimeからの再試行、inode／署名変更時の拒否、終了を検証。変更前のApp残存を再現し、変更後にApplicationsコピーが消えることを確認した。
- Workerの関連7ファイルは32件成功、失敗0。通常実行でskipだった署名済み追加GateをCoordinatorが実行し、1件成功、失敗0、skip0。実Developer IDの配布者判定、改ざん拒否、macOS標準Trash移動、保持対象を使い捨てコピーで確認した。
- 型検査、Test compile、Nativeを含むBuild、終了／Edit／system CA回帰、diff checkは成功。通常Runnerでも配布生成のBuildと追加Gate用Test compileを実行した。一般全体回帰は最終統合Snapshot／PR CIの担当とする。
- 0.1.13の署名・Apple公証・staple・Gatekeeper・DMG検証が成功。永続原本と受入Evidenceは `implementation-tasks/acceptance-artifacts/AWOP-05-10-R25/` に保持し、後続Consumerの受入まで削除しない。
- ローカル配布DMG／sidecarとControl Plane配布metadataを0.1.13へ更新。HTTPSの両取得は200で、SHA-256は原本・sidecar・metadataと一致：`15f3f2a21a30fa868fa96a7916782f628f347b3675c43c951240f7e410267982`。
- 旧0.1.12の公開DMG／sidecarのみを整理し、R24署名済み復旧原本のchecksumを再確認して保持。このMacへのRunner再インストール・登録・実Keychain変更は行っていない。Commit／Push／PR、Staging／本番公開は対象外。
