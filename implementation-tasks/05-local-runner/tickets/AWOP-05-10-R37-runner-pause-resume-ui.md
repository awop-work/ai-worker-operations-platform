# AWOP-05-10-R37: Owner用Runner一時停止・再開UI

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.2
- 依存：AWOP-05-10-R27（DONE）、AWOP-05-10-R35（共有契約Mockで先行、受入前に実API必須）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的

Webの自分の名前→「Runner」の自分のRunner一覧に「一時停止／再開」を置く。R35のOwner APIと共有契約を正本として操作し、Project単位の受領状態を新設しない。利用可能なら「一時停止」、MANUALLY_PAUSEDなら「再開」。未設定なら設定完了が必要と説明し再開で迂回しない。ENABLEDかつNOT_READYは「接続・実行準備を確認中」と表示し利用可能と偽らない。この待機中にもOwnerは一時停止できる。OFFLINE／初回未登録／削除済みは取得結果に応じて安全に扱う。

一時停止は新しいTaskの受け取りを止め、現在のTaskは取消さないと簡潔に示す。送信中は同じ操作と登録削除の重複を防ぎ、クリック／キーボード操作を検証する。GETで得たversionをPOSTへ渡し、409時は再取得して最新状態を表示する。操作完了Responseを使い、再開受付だけでAVAILABLEを楽観表示しない。認証／CSRF／失効／通信失敗は日本語にし秘密やRaw logを表示しない。Runner削除やProject切替の遅延Responseを別Runnerへ反映しない。

Browser UIと既存BrowserApiClient／CSRF境界を使う。直接DB、Dev Tooling、外部LibraryやPackageの追加、Runner Native UI変更は対象外。

## Write Scope

- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/current-user/current-user-api.ts`
- `src/app/current-user/RunnerAvailabilityControl.tsx`
- `src/app/current-user/RunnerRegistrationRemoval.tsx`（操作競合の最小接続）
- `src/app/runner-settings/runner-settings.module.css`
- `tests/unit/current-user-runner-availability.test.ts`
- `tests/current-user/api.test.ts`
- `tests/current-user/interaction.integration.test.ts`
- `tests/current-user/render.integration.test.ts`
- `tests/integration/runner-availability-ui.test.ts`
- `tests/fixtures/runner-availability-browser.tsx`（実Componentの隔離Browser Fixture）
- `tests/fixtures/runner-availability-browser-build.ts`（既存依存によるFixture Build）

実際の既存テストPathが異なる場合はCoordinatorへScope修正依頼。関係ないUI刷新、Repository解除、Taskキャンセルを追加しない。

## attempt-01レビューと継続

固定契約はこの内部APIの正式入力であり、Protocol公開DTOや依存pin更新を本Ticketの追加前提にしない。API adapterの局所型と厳密parserを維持し、仮実装／公開DTO待ちのコメント・Reportを訂正する。

再開ResponseがPAUSED／NOT_READYのとき、現在は画面に再取得操作がなく、Runnerが照合を完了しても同じ画面では利用可能へ更新できない。状態取得を再実行できる「接続状態を更新」等の明示操作を置き、再開受付だけでAVAILABLEにせず、GET成功後の状態を表示する。操作中は更新／停止再開／削除を相互排他にし、遅延応答・409再取得・フォーカスを保持する。対象操作Testを追加する。無制御pollingは不要。

実API GateとネイティブEnter／Space・focusの確認はCoordinatorが統合時に担当する。Workerは実行可能な操作Test・型検査・対象Lintを実施し、未確認境界を具体的に引き渡す。Protocol Repository・Package変更、外部接続は不要。

## 受け入れ条件

実API結合と実ブラウザ受入へ継続する。Workerは上記Scopeで、実RunnerAvailabilityControl／RunnerRegistrationRemovalを描画する隔離Fixtureを用意する。APIは合成Runnerの固定契約Mock、遅延GET／POST・AVAILABLE／MANUALLY_PAUSED／NOT_READYを再現し、Enter／Space、操作中削除無効、focus保持をCoordinatorが確認できるようにする。実ユーザーの登録やSessionは使わない。静的HTML／BundleをGit対象外distへ生成し、既存Next／webpack／TypeScriptなど既存依存だけを使う。外部CDN・Package追加・手書きJavaScript Source禁止。TypeScript FixtureとBuildは型検査する。生成Artifactは仕様Repositoryの永続acceptance-artifacts/AWOP-05-10-R37/browserへCoordinatorが保持してブラウザ確認する。localhostのlistenやGUIがWorker内で拒否されてもBuild・引渡しを続ける。Component／製品の挙動変更・成功済みTest反復は不要。

- [x] Owner一覧から一時停止／再開でき、送信中は重複を防ぎ、失敗後は再試行できる
- [x] intentと実効状態を区別し、初回設定待ち／手動停止／実行準備待ちを分かる日本語で表示する
- [x] 最新version／409再取得／CSRF／失効／遅延応答を処理し、削除・Project切替と競合して別Runnerの状態を上書きしない
- [x] 関連型検査／UI操作テスト成功。Mock検証を実API検証と区別し、R35との結合GateをCoordinatorへ渡す

## attempt-02回収・レビュー

completed Reportと追加差分を確認して回収した。状態取得成功時にも「接続状態を更新」を同じ位置に表示し、再開受付はNOT_READYのまま、明示GET後だけ利用可能表示へ変更する。既存ロックを再利用して更新・停止再開・削除を相互排他とし、最新version、失敗後再試行、409中の再取得、Project切替後の遅延応答を対象操作テストで検証している。公開Protocol DTO待ちのコメントは内部正式契約の説明へ訂正済み。

Workerは型検査、current-user対象68件、最終操作Test変更後38件、対象ESLint、diff check成功を報告。Coordinatorの差分確認とdiff checkも成功。いずれも実API／実ブラウザ操作の証明ではなく、R35実APIとの結合およびネイティブEnter／Space・フォーカス確認を残す。IN_PROGRESS／REVIEWを維持し、通常Checkoutへの統合と正式受入はまだ行わない。

## attempt-03実ブラウザ検証・修正依頼

実API結合は成功済み。型検査済み受入Fixtureの実Web API adapterでOwner Session／CSRF／version競合を確認した。永続EvidenceはR38のreadiness-e2e.mts／log。

隔離FixtureをBraveのネイティブTab→Enterで操作するとPAUSEは一度だけ送信され手動停止となるが、送信中のdisabledによりfocusがBODYへ移り、応答後にも操作ボタンへ戻らない。記録はPOST開始のfocusがfixture-availableを一時停止、POST完了がBODY。直後のEnterで再開できない。これは受入条件のfocus保持不成立であり、同じTicketで製品Componentの最小修正を行う。停止再開・更新・削除の相互排他と同一操作重複防止を保ち、応答後のフォーカスを安全に保持／復帰する。遅延応答、409再取得、失敗、Scope切替／アンマウント後に古い対象へfocusを移さない。削除確認のCancel／Escape／復帰も既存動作を保つ。UI操作Testで回帰確認し、既存Fixtureを再Buildして引き渡す。外部依存不要、実ユーザーRunner操作禁止。CoordinatorがEnter／Spaceと実ブラウザfocusを再確認する。

## attempt-04最終受入

修正差分を確認・回収し、46操作Test、型検査・対象Lint・Fixture Buildを確認した。フォーカス退避を除いた場合の追加八件失敗もWorkerが検証済み。通常Webへ対象差分を統合し、型検査とdiff check成功。Native Braveの実Component FixtureでTab→Enterの停止、直後のSpaceによる再開、重複入力時の単一送信、応答後の同じボタンへのfocus復帰を確認した。再開受付はNOT_READYのまま、明示GET後にだけ利用可能となり、更新ボタンのfocusも復帰する。削除確認のCancel focusとEscape後の削除ボタンへの復帰も確認した。送信中排他、失敗／409、Scope変更／unmount後の古いfocus抑止は46操作TestのEvidenceと区別する。

実Owner Session／CSRF／version競合とAPI adapterの結合成功はR38のreadiness-e2e.mts／log。Native成功記録は永続acceptance-artifacts/AWOP-05-10-R37/native-browser-attempt04.json。四ACを確認して受け入れる。実ユーザー登録への操作は行っていない。
