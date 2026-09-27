# AWOP-09-14-I1: Control Plane全体BuildのPrerender修復

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親チケット：AWOP-09-14
- 依存：AWOP-09-14-C1の受入済みControl Plane Snapshot
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/instrumentation.ts`のNext Runtime登録境界
- `src/auth/server-bootstrap.ts`、`src/auth/server-production-runtime.ts`、`src/auth/server-runtime-owner.ts`のBuildに関わるComposition境界
- `src/app/`直下のError／Not Found／Layout境界File
- `next.config.ts`のBuild設定
- `tests/unit/`内の本Build問題に対象を絞ったTest

## 目的

AWOP-09-14の親Gateに残るControl Plane全体Buildを、認証・Runtime初期化を退行させず完走させる。

## 対象

- [x] Next.jsの`/_global-error`／`/_not-found` Prerenderで起きる`Expected workStore to be initialized`の原因を特定し、最小の修正を行う
- [x] C1のTask Comment Routeと既存Auth／InstrumentationのProduction接続を維持する

## 対象外

- Task CommentのContract／DB／認可変更、Web UI、無関係なAPI・Domain変更、検証を無効化するBuild回避

## 受け入れ条件

- [x] `APP_BASE_URL=http://localhost:3000 npm run build:web:compiled`が既定Buildで完走する
- [x] Node RuntimeのAuth登録と、Edge／Static経路でNode専用依存を実行しない境界を維持する
- [x] Task Comment RouteのCompile／Typecheck、既存AuthとError表示の対象Testが成功する

## 検証

- [x] 最終差分で既定Web Buildを完走し、Prerenderエラーがないことを確認
- [x] 対象Typecheck・Lint・Testと`git diff --check`

## Coordinator開始判断（2026-09-24）

C0／C1の受入済みBranchで`APP_BASE_URL=http://localhost:3000 npm run build:web:compiled`を再現し、Compile／Typecheck後にTurbopackは`/_not-found`、Webpack指定時は`/_global-error`で同じNext.js `InvariantError`となることを確認した。C1専用Routeの問題とは断定しない。C2のWeb WorktreeとWrite Scopeは重複せず、Control Plane Worktreeは同Group Branchでcleanである。原因が上記Write Scope外なら変更を広げずReportへ必要範囲を返す。

## Coordinator attempt 1再判断（2026-09-24）

WorkerはNext.js内部のPrerender不具合を報告したが、Control PlaneのlockfileはNext.js 16.3.4を固定し、実際の`node_modules`だけが16.3.1だった。まず既存lockfileとローカル依存の整合をオフラインで回復し、既定Buildを再検証する。Source／Contractを変更せずに解消できる可能性があるため、外部Blockerとは扱わず同じTicketを継続する。依存取得が必要なら外部接続の要否を具体的に報告する。

## Coordinator受入確認（2026-09-24）

Workerは既存lockfileに従ってオフラインで依存を整合した。Coordinatorもインストール済みNext.jsが16.3.4であること、Control Plane Worktreeがcleanであることを確認した。既定BuildのPrerender完走、Web／Test Typecheck、Lint、Task Comment 9件とAuth 19件の対象Test、`git diff --check`が成功した。Source／lockfile変更はなく、最初の失敗は実インストールがlockfileより古いことによる環境不一致として解消した。既存のEdge Runtime Node API警告は残るが、Build失敗はない。
