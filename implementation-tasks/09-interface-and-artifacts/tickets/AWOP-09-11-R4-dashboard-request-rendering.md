# AWOP-09-11-R4: 概要ページの過剰取得と重複更新を減らす

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 関連親チケット：AWOP-09-11
- 依存：AWOP-09-11-R2、AWOP-09-11-R3、AWOP-09-23（すべてDONE）
- 対応要件：requirements/09-interface-and-artifacts.md の概要・本人担当Task・Project設定、既存認証／認可境界
- Execution Repository：`awop-web`
- Environment Profile：`none`
- Group：AWOP-09-11
- Integration target：develop
- Group Branch：coordination/awop-release-demo-20261001
- Base：develop `278fe264`
- 所有者：Coordinator／割当Worker

## 目的と確認済みの原因

利用者が概要ページ一回の表示で多数のAPI呼出と不要なレンダリングを報告し、調査後に修正を依頼した。

ProjectDashboardはRepository未登録の案内のためにgetSettingsを呼び、設定本体だけでなくmembers、invites、roles/assignmentsと8種類のoperation権限を取得する。CurrentUserと概要が本人情報を別々に取得し、ProjectSettingsNavigationと概要の設定取得がPROJECT_SETTINGS_MANAGE権限を重複取得する。Project名通知も同じ値に対し新しいStateオブジェクトを設定する。NextのStrict Modeは維持する。静的調査で無限取得ループは認めていない。

既存APIを使い、概要に必要なReadだけへ絞る。本人情報・設定管理権限はProjectの共通表示内で共有し、初回表示の重複取得を減らす。新しいAPI／Protocol／DB契約やデータ取得ライブラリは追加しない。設定画面自身の一覧・権限取得は維持する。新しい大規模キャッシュ基盤、無期限のmodule-global認証／権限キャッシュは作らない。

## Write Scope

- `src/app/projects/[projectId]/layout.tsx`
- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-settings/project-settings-api.ts`
- `src/app/current-user/CurrentUser.tsx`
- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/project-switcher/ProjectSwitcher.tsx`
- `src/app/project-shell-data.tsx`
- `tests/project-dashboard/`
- `tests/project-settings/`
- `tests/current-user/`
- `tests/project-switcher/`
- `tests/project-shell-data.test.tsx`
- `tests/project-shell-data.test.ts`
- `tests/unauthenticated-login-redirect.test.ts`
- `tests/task-creation-access.test.ts`（既存Fixtureの必須API Method不足だけを修正）

## 受け入れ条件

- [x] 概要表示でmembers／invites／roles/assignments／8操作すべての権限読取を発生させず、Repository未登録案内と管理者のみの設定導線を維持する
- [x] 共通Project表示で本人情報とPROJECT_SETTINGS_MANAGE権限を重複取得しない。Strict Modeを無効化しない
- [x] 同じProject名通知で不要なState更新を起こさない。安定した再レンダリングで追加のAPI取得を起こさない
- [x] 本人担当Task、未ログイン時の遷移、設定管理の拒否、Project切替・古い応答の破棄・必要な再試行を維持する。失敗を権限許可に変えない
- [x] 変更前後のアプリ起因のAPI呼出数を、合成データの同じ初回表示条件で示す。Reactの開発時検証による重複と本番の取得を区別し、実ブラウザのProfiler未計測なら回数を推測して報告しない
- [x] 関連する最小限の回帰検証・Typecheck・変更Path Lint・差分検査が成功する

## 実行と検証の制約

単一の局所Follow-upとして実装し、他者のAWOP-09-21関連の製品機能を変更しない。Standalone Componentの既存Test注入経路も保持する。Provider等が必要なら上記の一つの共有表示Moduleに局所化し、過剰な抽象化や機械的なmemo追加を行わない。

まず既存Testの取得・再試行・古い応答・認可否定の安全網を確認し、今回の過剰取得や重複更新を検出する最小限のTestだけ更新する。成功後の全体Test反復、Test専用npm script、新しい依存、Install、外部接続、Commit／Push／PR、正式Ticket／Summary変更は禁止。既存固定Protocolの生成物不足があればCoordinatorへ具体的に報告する。実Credential・製品DB・利用者本文は使わない。

Workerは製品修正と局所検証を担当し、Coordinatorが実差分・ACと最終Snapshotを確認して受け入れる。Routing／Client境界変更に必要なBuildは最終Snapshotで一回確認し、同じ結果をWorkerとCoordinatorで繰り返さない。

## Coordinator中間Review

新しい共有Resourceでは、初期のsnapshotがnullなら既にloadingを導出できるため、取得Effect内で同じloading状態を設定して余分なCommitを発生させない。またResourceを毎renderで新しいオブジェクトとして返すと、Providerのvalue useMemoが安定せず、親の無関係な更新でもContext通知が発生する。同じdata／loading／error／retryなら共有Resourceの参照を維持する。これは今回の不要なレンダリング修正に直接対応する局所調整であり、全Componentへのmemo追加や新しいCache基盤は要求しない。

既存tsconfig.test.jsonはtests/**/*.tsだけをCompileし、npm testはdist-test/tests/*.test.jsを実行する。createElementだけで書かれた新しい共有表示Testは .test.ts で既存CIに含め、.test.tsxだけの局所成功をCIの安全網とは扱わない。重複した新規Testファイルを残さない。

最終回収前にlayout.tsxのProvider開始行の末尾空白を除去し、git diff --checkを成功させる。検証済みSnapshotで全体検証を繰り返さず、Coordinatorの通常CheckoutでのBuildが残る場合はその事実をReportへ明記して返却する。

## Coordinator Build結果

WorkerのSource 5ファイルと対象Testを通常Web Checkoutの専用Branchへ反映し、`npm run build` は exit 0。Next.js 16.3.4／webpackのCompile、TypeScript、全Route生成が成功した。Sourceの実質変更がなければBuildを繰り返す必要はない。生成されたnext-env.d.tsと既存AGENTS.md差分は製品修正に含めない。

## attempt 01受入Reviewと最小の残作業

型検査、変更Path Lint、差分検査、共有表示3件、CurrentUser 10件、Dashboard 34件、Settings 26件が成功。通常CheckoutのBuildも成功済み。共有Resource参照と初期更新の指摘は修正済みで、製品Sourceをさらに広げる必要はない。

通常CIのTest Compileを成立させるため、既存tests/task-creation-access.test.tsのProjectDashboardApi Fixtureに欠けているconfirmManualIntegrationの未使用Stubだけ追加し、tsconfig.test.jsonでCompile、共有表示／未ログイン3件だけ再実行する。成功済みの全体回帰、Build、Typecheckを繰り返さない。これらの局所確認と追加FixtureのLint／差分検査後にcompleted Reportを返す。

ProjectSwitcherのCreate非同期待機不足は製品Source未変更で、今回追加したMembership取得Testは成功している。NavigationのHome同一性検査は既存の「HomeはLogin」と矛盾する旧Assertionで、当該Home Sourceも未変更。これらと既存render-runtimeのchildren不足を本Ticketの製品修正へ取り込まず、未検証事項として残す。

## Coordinator最終受入Evidence

- attempt 01、02のReportを実差分と照合して回収。attempt 02はcompletedで、未使用Fixture Stub以外の製品Source変更なし。
- `npx tsc -p tsconfig.test.json`成功、共有表示／未ログイン3件成功、追加Fixture Lint成功。attempt 01のCurrentUser 10件・Dashboard 34件・Settings 26件、Typecheck・変更Path Lintは成功済み。
- 通常Checkoutの`local/awop-09-11-r4-dashboard-requests`へ反映。対象11ファイルはWorker側とbyte一致。Snapshot SHA-256：`322229294129956f9775024077e41b399a989fbbab95d5311e730242b6814591`。
- Coordinatorの`npm run build`と`git diff --check`成功。Build後のSource変更は末尾空白の除去のみ、追加変更はTest Fixtureの未使用StubのみでBuild反復不要。
- 同じ合成Settings応答を使ったTestで、従来の全設定取得12リクエストからRepository設定だけの1リクエストへ削減。共通表示の合成Testは本人・設定管理権限・概要・Repository設定・Membership一覧の5回を観測。従来全体17回はSourceからの算出値であり、実ブラウザ測定値ではない。
- Provider初期Effectの不要なloading State更新は除去済み。Resource参照とContext valueは依存が変わらなければ維持。同じProject名のState更新は既存値を返す。Project切替／Unmount時の古い応答を破棄し、拒否は許可に変えない。
- 実ブラウザProfilerと開発Strict Mode／本番の実通信回数は未計測。既存の無関係なTest問題は上記のとおり残す。Commit／Push／PRはこの依頼の対象外で実施していない。

## PR引渡し（2026-10-01）

Web通常PR #26（develop宛て）、Head 3f7e399。最新developのProject削除機能と統合し、Typecheck・Test Compile・関連53件・Build成功。Summaryは仕様のまとめPRへ含める。Merge／Deployは未実施。
