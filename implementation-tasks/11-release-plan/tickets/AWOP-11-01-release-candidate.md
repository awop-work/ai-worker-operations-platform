# AWOP-11-01: Release CandidateとFeature Freeze

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.1、19.5
- 対応AC：Release Readiness
- 依存：AWOP-01〜AWOP-10の基準機能

## 第1フェーズの終了（2026-12-14）

第1リリース向けの候補固定と機能凍結の追跡を終了した。第2リリースの候補は[AWOP-17-25-C1](../../17-phase-2/tickets/AWOP-17-25-C1.md)で改めて固定する。

## 目的

同じBuild、Migration、設定を受け入れ試験と公開判断に使えるよう固定する。

## 対象

- [ ] Release Commit、Build、Migration、設定Versionを記録する
- [ ] 未完了の追加機能を無効化する
- [x] Feature Freeze後に許可する変更種別を記録する

## 対象外

- 19.3の新機能
- Security条件を緩める例外

## 受け入れ条件

- [ ] Data Modelと外部連携をFreeze後に追加しない
- [ ] 全Test結果を一つのRelease Candidateへ追跡できる
- [ ] Scope変更は承認者、理由、影響を記録する

## 検証

- [ ] Build再現確認
- [x] Migration一覧確認
- [ ] 追加機能無効化確認

## 実装メモ

既存のBuild情報と追跡表を使う。Release管理用の新しいServiceは作らない。

## Coordinator割当（2026-10-03）

利用者の残作業を進める依頼に基づき、既存基準機能の完了記録を入力としてCandidateのローカル固定を先行する。AWOP-10-09の実復元演習とRelease Readiness全体の受入は未完了であり、Candidate選定と本番公開許可を区別する。利用者が完了を確認した09-21／09-22、各受入追補、05-10-R6、10-33を再調査・再Dispatchしない。

- Group：`awop-release-readiness-20261003`
- 実行先Repository：`spec`、Environment Profile：`none`
- Group Branch：`coordination/awop-10-32-runtime-audit-20261002`（現在の非main作業Branchを継続利用）、Base：`2f9676caea05da37a86fd8d77de683d1321824dc`、統合先：`main`
- 所有者：割当Worker。既存の調査・状態整理差分は本TicketのScope外。Stage／Commit／Push／Mergeは行わない。
- 入力Source：Control Plane `a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`（develop）、Web `ba687ac34183f3ae50e49812d87b310f250660bc`（develop）、Runner `76a2b60a1378b9c225dc18ad8c7cf145401ac126`（main）、Protocol `8b77771b9c94705b1474b14031d312f0714b24e6`（main）。これらのCommitの読み取りを基準とし、各通常Checkoutを変更しない。

### 今回の実行範囲

既存のpackage.json、lockfile、Migration、Deployment設定、正式受入記録、永続配布Artifactの非秘密Metadataを照合し、同じCandidateへ追跡する表を作る。Source Commit、Build Command／入力Version、Migration一覧とchecksum、設定の項目名・非秘密Version、Freeze後の変更条件、未完了追加機能の除外条件を明記する。Webの既存`next-env.d.ts`差分を含め、他者差分は変更しない。

Sourceと配布ArtifactのVersion／由来が異なる場合は不一致として記録する。署名済み配布物は既存の永続`local-artifacts/`引渡し先の実体とchecksumを読み取り確認し、削除・再署名・公証再送信を行わない。既存Evidenceを現在のCandidateで実行した結果とみなさない。Build再現、設定確定、追加機能の実無効化等を確認できなければ、必要な入力と次の検証を有限の一覧へまとめ、`partial`として返す。

今回許可するのは文書作成と安全な読み取り確認。Runtime製品Source・DB・稼働サービス・配布Metadataの変更、新たな依存取得、外部接続・外部API・Deployは行わない。秘密値、接続URL、Raw Log、ローカル絶対Pathを成果へ記載しない。新しいRelease管理ServiceやTicket専用Testは作らない。正式Ticket／Summaryの更新はCoordinatorが行う。

## Source inventory段階のWrite Scope（回収済み）

- `docs/dev/release-candidate.md`

## Coordinator回収・限定修正（2026-10-03）

attempt 1の暫定Candidate記録を回収した。69件のMigration表とSource Commitの追跡は有効だが、次の2点を修正してから後続の入力にする。全体のBuild再現・設定・実環境Gateは未確認のままとする。

1. Protocolのlockfile pin `862ba4e43fc13982b5973ab59c9d8d52c88f25bf`と入力Source `8b77771b9c94705b1474b14031d312f0714b24e6`はCommit履歴が異なるが、Coordinatorが両Git treeを照合し、ともに`76d8189bcecb5552134613bb868efa641339a4fd`と確認した。SHA差だけで製品不整合や依存pin変更を必須と判定しない。履歴の対応と同一Source tree、生成物の由来・未確認項目を分けて記録する。pin変更は行わない。
2. 既存Runner配布の最新受入はAWOP-05-10-R7親の0.1.7 DMG。正式引渡し記録は`implementation-tasks/acceptance-artifacts/AWOP-05-10-R7/release-0.1.7/signed/`、SHA-256は`75eb452a683a7c9be5dc7ca71e19cba7d4cac17e9cb3ab71ebbe26c5bcf7c0b6`。R6の0.1.5を最新としたVersion不一致の主張を撤回し、R7の受入記録を参照する。R7は後から統合したmainのCLI変更を同DMGへ再生成したEvidenceを含めないと明記しているため、現在のCandidate Sourceとの由来は別の未確認事項として保つ。

今回の仕様Checkoutと通常Runner Checkout、仕様Repository隣の`local-artifacts/`では上記0.1.7実体を確認できない。正式引渡し記録の値は保持するが、本体checksumを今回確認したとは記載しない。保存場所が判明するまで実体確認を保留し、DONEのR7／R6を再開・再Dispatchしない。旧ZIP形式と現在のDMGを混同しない。受入済みのApp導入・DMG配布を未完了追加機能として無効化対象にしない。

今回は上記の文書訂正と既存受入記録への参照追加だけを行う。新しいBuild／Test／署名／外部操作や製品修正は不要。Workerは全体の残Gateを保持し、`partial`で返す。

### attempt 2回収後の最小訂正

Protocol treeとR7配布記録の訂正を確認して回収した。残る文書不備は、追加機能の除外一覧に「macOS Installerと自動Update」が一括記載され、受入済みApp導入／DMG配布も無効化対象と読める点。自動Updateと未受入の追加機能だけを除外対象とし、受入済みのApp導入／DMG配布を維持することを明記する。要件19.3の将来追加機能と現在の受入済み基準機能を区別し、既存DONE Ticketから未完了を推測しない。この文書訂正だけを行い、他の成功済み確認やTestは繰り返さない。

## Coordinator確認（2026-10-03、attempt 3）

限定訂正のpartial ReportとCandidate文書を確認して回収した。Source Commit、69 Migration、lockfile hash、Freeze条件、R7の最新DMG記録、Protocol同一treeの対応を記録し、受入済みApp導入／DMG配布を除外対象にしないことを確認した。Source inventoryは後続の準備入力として使えるが、再現BuildとそのArtifact、設定Version、配布実体の今回照合、追加機能の実無効化は未確認であり、本TicketはIN_PROGRESSを維持する。

## 継続割当：Protocol再現Build（2026-10-03）

今回の実行先は`protocol`、Environment Profileは`none`。Group／Group Branchは上記を継続し、所有者は割当Worker、Baseは`8b77771b9c94705b1474b14031d312f0714b24e6`、統合先は`main`。中央Candidate文書は読み取り入力であり、Workerは仕様Repositoryの同文書を変更しない。既存4 Runtime Source pinと完了Ticketは維持する。

外部環境・署名を要しないProtocolの局所Buildを先行する。Source HEADを確認し、既存Node 24.18.0と通常Protocol Checkoutの既存依存を読み取り再利用する。Worktreeに`node_modules`がない場合だけ同依存へのsymlinkを作れる。依存取得・共有依存の変更・lockfile追加・Source編集は行わない。

新規Worktreeの既存`npm run build`で現在のSourceをCompileし、生成FileのRepository相対PathとSHA-256を集計する。生成物を取り除く広いclean／Resetは行わず、同じSource／Toolchain／Build Commandをもう一度実行し、出力File集合とbytesの一致を確認する。これは本TicketのBuild再現ACに必要な二回の検証であり、無関係な全面Testは繰り返さない。

Source、tree、Node／npm／TypeScript Version、Build Command、各回の結果、出力File数・集合hash、再現比較をScope内の検証文書へ記録する。Protocol一Componentの局所Buildとして扱い、4 Runtime全体のBuild、配布Artifactの永続引渡し、既存Applicationのnode_modules内生成物の由来、実環境Release、署名・公証を代替しない。生成`dist`はこのWorkerの局所検証出力であり、他Repositoryや配布入口へ配置せず、下流へ受入済み配布Artifactとして渡さない。

DB、稼働サービス、外部接続、署名・公証、Commit／Push／Merge／Deployは行わない。秘密値・Raw Log・接続URL・ローカル絶対PathはReport／検証文書へ含めない。全体のACが残るためpartialで返す。

## Protocol段階のWrite Scope（回収済み）

- `docs/validation/release-candidate-build.md`
- `dist/`

## Coordinator回収（2026-10-03、attempt 4）

Protocol Source HEADと差分、生成44 Fileの相対Path・SHA-256を確認し、partial Reportを回収した。同じSource tree `76d8189bcecb5552134613bb868efa641339a4fd`、Node 24.18.0／npm 11.16.0／TypeScript 6.0.3で既存`npm run build`を2回実行し、File集合・bytesが一致した。Manifest SHA-256は`4426a36efc071e5b130d521aec44a147a9c9467320751150ed8a7b900a55e4d5`、Path集合SHA-256は`00f0ecd99d7f80ed76111c049a94cf4f74980edffe1162fc4f924c0e5e05eeac`。Coordinatorによる生成実体との照合も44件すべて一致。

これはProtocol一Componentの局所Compile再現確認であり、全4 RuntimeのBuild再現・配布Artifactの受入ではない。使用Node／npmはenginesの範囲内だが、`.nvmrc`の24.14.0とpackageManagerのnpm 11.9.0と異なるため、実使用ToolchainをCandidateへ明記する。依存の新規取得・共有依存変更・製品Source変更はない。設定Version、他Componentの再現Build、配布実体／由来、実環境Gateが残るためIN_PROGRESSを維持する。永続Reportは[attempt 4 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261002T222003Z-worker-1-attempt-04.md)を参照。

## Coordinator Migration局所確認（2026-10-03）

採用Control Plane Sourceの69 Migrationを専用`awop_test`の新しい隔離Schemaへ既存Prisma 6.17.1 CLIでFresh適用し、69件すべて完了、SQL checksum一致、初期current世代0を確認した。隔離Schemaは検証後に削除済み。Target Staging／Productionの適用履歴・運用互換性・Rollbackを確認した結果ではない。併行したSecurity IntegrationにFixture Cleanupの失敗が1件あり、10-09-C0の限定retryとして記録した。Candidate全体の受入や実復旧成功へ変更しない。

## 継続割当：Runner局所Build（2026-10-03）

今回の実行先は`runner`、Environment Profileは`none`。Group／Group Branchは上記を継続し、Baseは`76a2b60a1378b9c225dc18ad8c7cf145401ac126`、統合先は`main`、担当は割当Worker。10-09-C0のControl Plane Test修正とは非重複。中央Candidate文書と正式TicketはWorkerの読み取り入力とする。

外部環境やSecretを要しない既存`npm run build`を使い、TypeScriptとmacOS Native 3本をBuildする。最初にSource HEAD、現在の差分、実際のNode／npm／TypeScript／Swift Versionを確認する。Node 24.18.0、通常Runner Checkoutの既存依存を読み取り再利用し、Worktreeに`node_modules`がない場合だけ同依存へのsymlinkを作れる。既存依存／link、Source、lockfileは変更せず、依存取得は行わない。

Runner標準BuildはWorktreeの`dist`を削除して再生成するため、初回に`dist`が存在しないこと、または本割当所有の局所生成物であることを確認する。不明な既存Artifactがあれば削除せずCoordinatorへ返す。Build Scriptの既存Swift module cacheへの書込みは許可するが、共用cacheの削除・Resetは行わない。`dist`以外の広いcleanは行わない。生成Native Binaryを実行せず、Keychain、VM、利用者HOME、稼働Runnerを操作しない。

Build成功後に出力の相対Path・SHA-256を集計し、同じSource／Toolchainで2回目の標準Buildを行う。File集合とbytesを比較して一致／差異を記録する。Native UUID等の差異があればFileと確認できた原因だけを記録し、一致するためにSourceやBuild設定を変更しない。新しいTest／Scriptを作らず、成功済みのSecret／Egress37件や無関係な全面Testは繰り返さない。

結果を`docs/validation/release-candidate-build.md`にSource／tree、実使用Toolchain、Command、2回の結果、File数・Manifest hash、比較結果、未確認の配布Artifact／全体Gateとして記録する。生成`dist`は局所検証用であり、正式配布物や下流入力として受け入れない。署名、公証、Artifact公開、外部接続、DB、Commit／Push／Merge／Deployは行わない。秘密値・Raw Log・ローカル絶対PathをEvidenceへ含めず、全体ACが残るためpartialで返す。

## Runner段階のWrite Scope（回収済み）

- `docs/validation/release-candidate-build.md`
- `dist/`

## Coordinator回収（2026-10-03、attempt 5）

RunnerのSource HEAD、差分、生成135 FileのSHA-256と検証文書を確認してpartial Reportを回収した。Node 24.18.0／npm 11.16.0／TypeScript 6.0.3／Swift 6.3.3で標準`npm run build`が2回成功し、TypeScriptとNative 3本を含む135 FileのPath・bytesが一致した。TSV Manifest SHA-256は`011713a9aa2932ff497e9ba8dbba9ddc617e1c78e1e21e33f35186325257599f`、改行区切りPath集合SHA-256は`78af6e4bfeab3c4a366a656030199dce9e564cc94d69bc72b5194acabf4690f4`。Coordinatorの生成実体との照合も135件すべて一致。永続記録は[attempt 5 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261002T224640Z-worker-2-attempt-05.md)。

Native Binaryは実行していない。これは署名・公証済み配布Artifactの受入ではなく、既存R7のDONEを再開していない。Web／Control Planeの局所Build、設定Version、配布実体／由来、追加機能の無効化、全体Gateは残る。10-09-C0のFixture修正後の局所Integration15件成功は同Ticketの最終確認に記録し、実復旧の代替にはしない。

## 継続割当：Web局所Build（2026-10-03）

実行先は`web`、Environment Profileは`none`。Group／Group Branchは上記を継続し、Baseは`ba687ac34183f3ae50e49812d87b310f250660bc`、統合先は`develop`、担当は割当Worker。中央Candidate文書と正式Ticketは読み取り入力とする。最初にSource HEAD、差分、Toolchainを確認する。通常Web Checkoutの他者差分`next-env.d.ts`を取り込まず、Commit版の固定Sourceから開始する。

Node 24.18.0と通常Webの既存依存を読み取り再利用し、Worktreeに依存がない場合だけ同依存への一時symlinkを作れる。既存の`npm run build`を2回実行する。Build子Processへ渡す入力は安全なPATH、`NEXT_TELEMETRY_DISABLED=1`と必要なローカル一時cache指定だけに限定し、通常Checkoutの`.env`／`.env.local`やSecretを読み込まない。Install、Protocol再生成、共有依存変更、外部通信、DB、稼働サービス操作は行わない。外部通信を要する処理が見つかれば実行せず、必要条件を具体化する。

標準Next BuildはBuild IDやtrace時刻等が変わるため、全出力bytesの一致を前提にしない。2回のBuild成功／失敗、File数・集合／Manifest hash、変動Fileと確認できた理由を記録する。差異を消すためにSource・Next設定・Build Scriptは変更せず、完全一致とBuild成功を区別する。Nextが生成する`.next`とWorktree内`next-env.d.ts`だけを局所生成物として扱い、通常CheckoutのFileは変更しない。広いclean／Resetは行わない。

`docs/validation/release-candidate-build.md`にSource／tree、実使用Toolchain、Command、結果、出力比較、未確認の配布／全体Gateを記す。Artifactを配布・下流入力として引き渡さず、新しいTest／Scriptや全面Testは追加しない。Commit／Push／Merge／Deploy、秘密値・Raw Log・ローカル絶対Pathの記録は禁止。全体ACが残るためpartialで返す。

## Web段階のWrite Scope（回収済み）

- `docs/validation/release-candidate-build.md`
- `.next/`
- `next-env.d.ts`

## Coordinator回収（2026-10-03、attempt 6）

WebのSource HEADと差分、検証文書を確認し、partial Reportを回収した。固定Source `ba687ac34183f3ae50e49812d87b310f250660bc`、Node 24.18.0／npm 11.16.0／TypeScript 6.0.3／Next 16.3.4で標準`npm run build`が2回成功した。出力は193 Fileと196 Fileで、共通34 Fileのbytes差、追加5 File・削除2 Fileがある。Build IDを含むPath、manifest、trace、cache等の変動を記録しており、全出力の完全一致は確認していない。

2回目のTSV Manifest SHA-256は`20e9743c793d125eb9c0bf95aa42f9a20827dbb4864dc5340758361f5261669b`、改行区切りPath集合SHA-256は`525b88b4ea58e1af456c2d892825e02be97c41bcbef1b0804ef2b741ff9e9b73`。Coordinatorは`.next/`を含むRepository相対Pathで生成実体196件を照合し、両hashの一致を確認した。差分はWorktreeの局所生成物と検証文書だけで、通常Webの既存`next-env.d.ts`差分を変更していない。永続記録は[attempt 6 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261002T230214Z-worker-1-attempt-06.md)。

## 継続割当：Control Plane局所Build（2026-10-03）

実行先は`control-plane`、Environment Profileは`none`。Group／Group Branchは上記を継続し、Baseは`a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`、統合先は`develop`、担当は割当Worker。既存10-09-C0のTest Fixture Cleanup修正5行と検証文書を保存する。中央Candidate文書、正式Ticket、他Runtimeの検証文書は読み取り入力とする。

Source HEAD、差分、既存出力、Toolchainを確認し、Node 24.18.0と通常Control Plane Checkoutの既存依存を読み取り再利用する。Worktreeに依存がない場合だけ同依存への一時symlinkを作れる。既存Prisma 6.17.1生成Clientは採用Sourceの83 modelと照合済みである。共有依存を書き換える`db:generate`を含む標準`npm run build`は実行せず、既存の`npm run build:web:compiled`と`npm run build:repository:compiled`を各2回実行する。標準wrapper未実行とcompiled入口の結果を明確に分ける。

Build子Processへ渡す環境は安全なPATH、`NEXT_TELEMETRY_DISABLED=1`、`APP_BASE_URL`の非秘密loopback Fixture Origin、必要な一時cache指定だけに限定する。Fixture Originは局所Buildの入力であり、Production設定Versionではない。通常Checkoutの`.env`／`.env.local`、DB URL、Credential、Secretは使わない。実行時のSecret／外部環境が必要となった場合は値を追加せず、必要条件を具体化してpartialで返す。DB、API起動、稼働サービス操作、外部通信、依存取得、Protocol再生成、共有Client生成は行わない。

初回の`dist`は存在しないことを確認してから生成する。不明な既存Artifactは消さずCoordinatorへ返す。自分が作成した局所出力以外のclean／Resetは禁止。同じSourceとToolchainで2回の結果、`.next`と`dist`それぞれのFile数・Manifest hash・Path集合hashを記録し、File集合とbytesを比較する。NextのBuild ID・trace・cache等の変動は実際の差異として記録し、一致させるためにSource・設定・Scriptを変更しない。

結果を`docs/validation/release-candidate-build.md`へSource／tree、実使用Toolchain・生成Client Version、実行Command、入力の非秘密項目名、2回の結果・出力比較、標準wrapper／配布／実環境の未確認事項として記録する。10-09-C0で成功済みのUnit57件・Integration15件を再実行せず、Testの新設、製品Source・既存Testの変更、Commit／Push／Merge／Deployを行わない。生成物を配布Artifactとして下流へ渡さず、秘密値・Raw Log・ローカル絶対PathはEvidenceへ含めない。全体ACが残るためpartialで返す。

## Coordinator回収と実行Context補足（2026-10-03、attempt 7）

attempt 7はBuild未実行のpartialとして回収した。Workerは既定Node 22.12.0だけを検出し、指定Nodeと通常Checkoutの依存を見つけられなかったが、CoordinatorはローカルのNode 24.18.0実体と通常Control Plane依存の存在を確認した。環境が実際に失われたとは判断せず、次の割当feedbackで非公開の具体的な実行Pathを指定する。新規Installは不要。

既存C0 FixtureのSHA-256は`ce182d1fea1548f7075829a875bdae589e15da1f2d649777661ad37275bd8e0d`のまま。Reportのchanged_pathsには同Fileが含まれるが、本attemptでの編集ではない。回収時のScope照合のため保持専用の参照Scopeを一時的に明示した。次回BuildのWrite Scopeからは同Fileを外し、既存差分を保持・読み取りだけにする。製品・Test編集は許可しない。永続記録は[attempt 7 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261002T230910Z-worker-1-attempt-07.md)。

次回は同じControl Plane段階だけを再開し、検証文書の「依存が利用できない」という記載はWorkerが検索できなかった当時の結果へ限定する。成功済み試験の再実行や他の完了Ticketの再開を行わない。追加機能除外の文書は現在の確定仕様と受入済みArtifact Lifecycle／未割当Gate再割当を維持するよう訂正済みで、未受入追加分の実無効化は未確認のまま。

## Control Plane Build段階のWrite Scope（回収済み）

- `docs/validation/release-candidate-build.md`
- `.next/`
- `dist/`
- `next-env.d.ts`

## Coordinator回収・Manifest記録の限定確認（2026-10-03、attempt 8）

compiled入口2種の各2回成功、Source HEAD、Scope、C0 Fixtureの同一SHAと依存symlink削除を確認してpartial Reportを回収した。標準wrapperは実行していない。WorkerはRepository出力1,340 File一致と、Next出力451→457 File・変動を報告した。永続記録は[attempt 8 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261002T231720Z-worker-1-attempt-08.md)。

Coordinatorの終了後実体確認ではNext出力456 File、Repository出力1,340 Fileだった。ReportのManifestはPathの基準・並び順・hash対象bytesの形式が未記載で、CoordinatorがRepository相対Pathのコードポイント順TSVで集計したhashとは一致しない。原因を推測して成功へ補正せず、Buildを繰り返さずに文書を限定訂正する。

### 次回の限定実行範囲

実行先は同じ`control-plane`、Profileは`none`、Source／Group／Branchは維持する。変更は検証文書だけ。既存出力を読み取り集計し、Repository相対Path（`.next/`または`dist/`を含む）をコードポイント順に並べた`Path + tab + SHA-256 + LF`をManifest、同じ順の`Path + LF`をPath集合と定義する。集計時刻と最終実体のFile数・hashを記録する。過去のManifest形式・保存inventoryを読み取りだけで再構成できればその形式を記録する。できない場合は過去値をWorker報告の履歴へ限定し、Coordinatorがそのhashや2回のbytes一致を独立確認したとは書かない。Nextの1件差の理由も根拠なしに断定しない。

Coordinatorの最終実体集計：Next 456 File、TSV SHA-256 `21844c36b54f8c170f3d171b4cef6356a414c2048ea17f0f8f7e804e66469901`、Path集合`28e0549e6fe59aa67b735008b6e78de30333fa149dd0a684d8d12bd1435c5089`。Repository 1,340 File、TSV SHA-256 `a08560a64306a71f433f2187ca17d5f7f7dab85b559eeeeb7a7ae2f0b3ab8a48`、Path集合`ef20f1669ee03261e0a9e3cee8deccbba0e429863213c324975d1577abac5f3b`。

Fixture Originの具体URLは文書から除き、`APP_BASE_URL`へ非秘密loopback Fixtureを渡した事実だけにする。Build／Test／Install／Prisma生成、出力・Source・既存Testの変更、共有依存・DB・外部操作は禁止。既存出力は局所検証用のままとし、全体AC未完了のpartialで返す。

## Manifest限定確認段階のWrite Scope（回収済み）

- `docs/validation/release-candidate-build.md`

## Coordinator最終局所確認（2026-10-03、attempt 9）

文書限定のpartial Reportと実差分を確認して回収した。Build／Testは再実行せず、最終実体Next 456 File・Repository 1,340 Fileの定義済みTSV／Path集合hashがCoordinatorの集計と一致することを確認した。Fixture URLは除かれ、既存C0 Testと他者差分の保持も確認した。[attempt 9 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261002T232008Z-worker-1-attempt-09.md)を参照。

attempt 8の各回inventoryとManifest形式は復元できず、当時のhashと2回比較はWorker報告の履歴へ限定する。終了後実体の一致は各回の再現比較を独立証明しない。Protocol／Runnerの各2回一致、Web標準Build各2回成功と差異、Control Plane compiled入口各2回成功と最終実体を補助結果として記録した。4 Runtimeの局所結果だけで正式配布物やRelease Readinessを受け入れず、Build再現確認の全体checkboxとTicket IN_PROGRESSを維持する。

残る入力・Gateは、実環境の非秘密設定VersionとMigration／Rollback状態、署名済みDMGの永続実体と現Candidate Sourceの由来、未受入追加機能の実除外、同一Candidateでの受入シナリオ、新規利用者／別担当者／別端末による演習、Demo三回連続。実Backup／復元演習の10月9日後への延期判断を保持する。現在の条件で進められる局所Build／文書確認は回収済みで、追加のBuild・成功済み試験を同じSnapshotで繰り返さない。Commit／Push／PR／Merge／Deployは実施していない。

## 継続割当：未受入追加機能の除外条件照合（2026-10-03）

Group／Group Branchは上記を継続。実行先は`spec`、Profileは`none`、Baseは`2f9676caea05da37a86fd8d77de683d1321824dc`、統合先は`main`、担当は割当Worker。今回の中央Candidate文書はこのWorkerだけが変更する。12-07のControl Plane確認、11-05のDemo文書とScopeは非重複。

要件19.3／19.5の未受入追加分について、固定4 Sourceの読み取りから公開入口・Runtime選択・設定の存在／到達条件を有限の表へ整理する。自動割当、複数Implementation Worker、GitHub CI Dashboard、高度なArtifact保持設定追加分、自動Update／未受入Installer追加分、Windows／Linux Runner、初期Backup先以外のObject Storage、Adminの割当済みHuman Gate強制変更を対象とする。受入済みApp／DMG、Artifact固定Lifecycle、未割当Gate再割当、既存Task Assigneeを無効化対象にしない。完了済み9件や調査追加Ticketを再開・再試験しない。

実装が存在しない／公開経路がない項目は、確認したSourceと根拠を示す。設定で切替できるものは項目名・Source上のdefaultと承認済み環境で確認する条件を示す。Sourceのdefaultだけで実環境OFFと判断しない。存在確認から新規機能の実装・削除・Flag追加・運用設定変更を推定しない。

Candidate文書の該当箇所と次の確認一覧だけを更新する。Build／Test／依存取得／DB／実Runner／署名／外部API／サービス接続／Commit／Push／Merge／Deployを行わない。現在の局所Build・Migration・hash表・歴史Evidenceを保持する。秘密値・接続URL・Raw Log・ローカル絶対Pathを記載せず、実環境条件と全体ACが残る場合partialで返す。

## 除外条件照合段階のWrite Scope（回収済み）

- `docs/dev/release-candidate.md`

## Coordinator回収（2026-10-03、attempt 11）

[attempt 11 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261003T012248Z-worker-2-attempt-11.md)と中央Candidate文書の実差分を確認して回収した。要件19.3の追加8項目の公開経路・除外条件と、受入済み基準機能の維持を区別した。Sourceの検索結果・defaultを実環境OFFの証拠にしない。設定Version・公開API／UI・配布Metadataの実確認は残る。成功済みBuild／Testを再実行せず、Source・hash・Migration・配布履歴を保持した。IN_PROGRESSを維持する。

直前attempt 10のHost開始失敗は実行事故として[回収記録](../../summaries/tickets/11-release-plan/AWOP-11-01/20261003T011538Z-worker-2-attempt-10.md)に保存した。Session／製品Sourceを変更せず直列再割当し、attempt 11のRUNNINGを確認した。外部前提BlockerやWorker完了として扱わない。

## 継続割当：標準Build入口の隔離実行可否（2026-10-03）

利用者の継続依頼と進行可能作業の確認に基づく。Group／Branchは継続し、実行先control-plane、Profile none、Base a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d、統合先develop。今回の変更は既存検証文書のみ。12-07のRunner側の試験所有確認と非重複。

Compiled入口の成功Evidenceは維持する。未実行の標準wrapper（build:web／build:repository）はdb:generateを含む。これを共有node_modulesへの書込みなし・外部依存取得なしで実行可能か静的確認する。通常Checkoutの既存依存は実行Worktreeから../../../../../awop-control-plane/node_modules。全体symlink経由のPrisma generateは共有Clientを変更するため禁止。所有する局所検証領域にPrisma generatorと生成Clientの書込先を隔離し、他の既存依存とengineを読み取り利用する有限の方法が成立するか調べる。広いdisk検索・依存Install／download・Prisma generate／Build／Testは今回行わない。

Schema generatorのoutput、engine実体、module解決、既存Clientと生成Clientの同一性、lockfile／Source保持と生成物の影響を読む。成立するなら所有File／Directoryと最小実行Command、必要な非秘密入力、後始末、既存Manifestを保持する方法を具体化する。成立しないなら不足する実体・権限・外部入力を特定する。標準wrapper未確認を一般の外部Blockerへ一括転記しない。成功済みcompiled Buildを単に繰り返さない。

製品／Schema／Test／package／lockfile／共有依存／現Build出力は変更しない。中央Candidate文書は変更せず、docs/validation/release-candidate-build.mdだけに実行可否と未確認を追記する。接続値・秘密値・Raw Log・絶対Pathを記載しない。Commit／外部API／配布／署名等も行わずpartialで返す。

## Coordinator回収と依存領域の準備（2026-10-03、attempt 12）

[attempt 12 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261003T053048Z-worker-1-attempt-12.md)とScope内文書を回収した。標準wrapperはPrisma generateを含み、共有依存のsymlinkのままでは既存Clientを書き換える。現在Scopeに隔離領域がなく、静的確認だけで安全な実行経路を確認できなかった。これはScope準備の不足であり、外部前提Blockerとは扱わない。生成outputだけを変えてImportが共有Clientを読む形も成功とみなさない。

同Group／Branch／control-plane／Profile none／Baseで、今回は所有する使い捨て依存解決領域を準備・検査する。実行Worktreeのnode_modulesが存在しないことを確認し、新しい実ディレクトリとして作成する。既存link／依存領域があれば上書きせず所有競合を報告する。通常Checkoutの既存node_modules（相対../../../../../awop-control-plane/node_modules）を入力に、書込み得るprisma、@prisma配下、.prisma/clientを所有領域へ通常Fileとしてcopyし、他の依存は読み取りsymlinkで再利用する。.binは共有ディレクトリを丸ごとlinkせず、必要なCLIがこの隔離prismaへ解決されるよう既存相対linkを照合する。必要な他packageが書込み対象なら、根拠を示して所有copyに追加できる。

既存Source・Schema・package／lockfileを変更しない。noGenerateのmodule解決確認で@prisma/client、.prisma/client、Prisma CLIとquery/schema engineが所有するClient／生成先と局所engineへ解決されることを確かめる。必須engineが揃わなければgenerate前に不足を報告する。共有ClientとPrisma関連入力の前後File checksum／Path集合の同一性、所有ディレクトリと読み取りlink、更新される生成先を文書へ記録する。秘密値・Raw Log・具体URL・絶対Pathは載せない。

今回はnpm Install／download／Prisma generate／Build／Test／DB／外部接続／署名は実行しない。既存.next／dist／next-env.d.tsやFixture差分、過去Manifestを保持する。次に標準wrapperを実行する場合の最小Command・非秘密入力と現在のBuild出力を守る方法を具体化する。準備した所有依存領域は次の確認まで保持し、通常Checkoutの共有依存へ書き込まない。Scriptが必要ならTypeScriptで所有領域内に置き型検査し、手書きJavaScript Sourceを作らない。

この準備のみでは標準wrapperも全体Releaseも未確認なのでpartialで返す。

## 依存領域準備段階のWrite Scope（回収済み）

- `docs/validation/release-candidate-build.md`
- `node_modules/`

## Coordinator回収と標準wrapperの局所確認（2026-10-03、attempt 13）

[attempt 13 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261003T054303Z-worker-1-attempt-13.md)と検証文書、Source HEAD、実依存配置を確認して回収した。Prisma関連は作業先の通常File、prisma CLIは所有copyへの相対link、Darwin ARM64 engineは所有領域に存在する。Workerは共有Prisma関連の5 Manifestが準備前後で不変、所有copyも一致と報告した。Prisma generate／Buildは未実行。準備の成功だけで標準wrapperやRelease全体を受け入れず、IN_PROGRESSを維持する。

利用者の継続依頼の範囲で、同Group／Branch／control-plane／Profile none／Base a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d／統合先developのまま、次は既存`npm run build`を1回だけ実行する。今回の目的は生成Clientを含む標準入口の未確認部分であり、既に成功したcompiled入口の二回比較・Test・DBは繰り返さない。標準wrapper内部の2回のdb:generateは既存Commandに従い、追加の独立generateは行わない。

実行前に所有overlayのClient／CLI／engine解決を再確認し、共有5領域の定義済みPath集合とchecksumを保存する。Source・Schema・package／lockfile・3件の既存Fixture差分を保持し、.env／.env.localが存在しないことを確認する。環境の秘密値を引き継がず、Node 24.18.0と所有.binを先頭にした最小PATH、非秘密loopbackのAPP_BASE_URL、NEXT_TELEMETRY_DISABLED=1、CHECKPOINT_DISABLE=1、PRISMA_HIDE_UPDATE_MESSAGE=1だけの局所Build入力を使う。必要ならSchema解決用の非秘密ダミーDATABASE_URLをloopback未使用Portへ与えられるが、接続・Migration・実Data操作は行わない。外部依存取得・engine download・更新照会は行わず、必要実体が不足する場合は失敗をそのまま報告する。

既存.next／dist／next-env.d.tsを上書きしない。新規で衝突のない`.build-validation/standard-wrapper/`を所有し、各既存Pathの有無とManifestを保存したうえで同領域のprior/へrenameして保全する。既存領域があれば上書きせず報告する。標準wrapperの新出力は終了時（失敗時も）同領域のcurrent/へrenameし、元の各Pathは保全したprior/から復元する。旧出力のPath集合とchecksumが前後一致したこと、元々不存在のPathは不存在へ戻したことを確認する。広いclean／削除／resetはしない。新出力は局所検証用として保持し、配布物や下流入力へ渡さない。

Build後は実際に生成されたClientのVersion・83 Modelとの対応・@prisma/clientと.prisma/clientの解決先が所有overlayであることを確認し、共有5領域が不変であることを検証する。Source／Schema／package／lockfile／既存Fixture差分の不変も確認する。Nextが設定変更や依存取得を要求する場合は製品Fileを変更して続行しない。所有helperが必要ならTypeScriptで同検証領域に置き、対象を明示して型検査する。手書きJavaScript Sourceは作らない。

Command・Toolchain・入力項目名・結果・生成Clientの解決・共有不変・保全復元・新出力の定義済みManifestを既存検証文書へ追記する。秘密値・Raw Log・具体URL・絶対PathはEvidenceへ載せない。外部API・サービス・署名・実Runner・Test・DB・Commit／Push／Merge／Deployは禁止。標準Build成功でも実環境設定・配布実体・横断受入・Demo等の全体Gateは未確認としてpartialで返す。

## 標準wrapper段階のWrite Scope（回収済み）

- `docs/validation/release-candidate-build.md`
- `node_modules/`
- `.build-validation/standard-wrapper/`
- `.next/`
- `dist/`
- `next-env.d.ts`

## Coordinator回収・記録形式の限定訂正（2026-10-03、attempt 14）

[attempt 14 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261003T055711Z-worker-1-attempt-14.md)と検証文書・実差分を確認して回収した。Workerは隔離overlayを使った標準npm run build 1回の成功を報告した。CoordinatorはSource HEADと既存3 FixtureのSHA保持、旧出力1,797件の保存Manifestと復元実体の一致、新出力Next 450／dist 1,340件の記録hash一致を読み取り確認した。共有4 package領域の前後Manifestは同一で、CLIを含め309 Fileの実体hashも前記録と一致した。Build／Testは再実行していない。

CLI linkのshared-before／afterはentriesとPath集合が一致するが、afterだけmanifest_sha256にFile内容hashを直接置き、link_targetを追加したためJSON全体は同一ではない。新next-env.d.tsは実体hash一致だが、inventoryのPathに検証領域prefixが入り、文書のRepository相対Path定義と異なる。これは記録形式の訂正として扱い、共有依存の改変やBuild失敗とは断定しない。

次は同Group／Branch／control-plane／Profile noneで、検証文書だけを限定訂正する。共有CLIの前後entries・Path集合・実体hashの一致とJSON metadata形式の差を明示し、JSON全体が同一とは書かない。既存Manifest JSONは当時の記録として上書きせず保持する。新next-env.d.tsについてcurrent/を論理Repository rootとしてPathをnext-env.d.tsへ正規化した読み取りManifestを文書へ記録する。定義済みTSV hashは75922c65a332ae881650eb97b0e1de4a3a56901fd03e4090f942678102c93f9e、Path集合は39a9be3187bd4084498611fde8e5c158493450a02ba4e3f0dc5bb7c56b944ba1。旧値は異なるPath表記の履歴として区別する。Next／dist・旧復元・標準Build成功のEvidenceは保持する。

Build／generate／Test／DB／依存取得を繰り返さず、Source／Test／Schema／package／lockfile／共有依存／生成Client／既存出力／Manifest JSON／中央文書は変更しない。外部操作・署名・Commit等も行わない。全体Gate未確認のpartialで返す。標準入口の1回成功をBuild再現性比較や正式配布受入へ読み替えず、TicketはIN_PROGRESSを維持する。

## Coordinator限定訂正の確認（2026-10-03、attempt 15）

[attempt 15 Summary](../../summaries/tickets/11-release-plan/AWOP-11-01/20261003T060741Z-worker-1-attempt-15.md)と検証文書を確認して回収した。CLIの前後entries／Path集合／対象File内容の一致とmetadata形式差を区別し、JSON全体一致の主張を訂正した。next-env.d.tsの旧staging Path表記を履歴として残し、論理Repository相対Pathでの正規化hashを追記した。Coordinatorの読み取り再計算でも正規化Manifest／Path集合は上記値と一致し、保存済みprior値とも一致した。Build・generate・Test・DBは再実行していない。

標準wrapper1回成功、隔離Client解決、共有依存内容保持、旧Build出力復元の局所記録整理は完了。1回の結果を再現比較や配布Artifact受入へ転記しない。実環境設定Version、配布実体とSourceの由来、追加機能の実除外、同一Candidate横断受入、別担当／新規利用者／別端末の演習、Demo三回等のGateは残る。実復元の延期条件を維持し、TicketはIN_PROGRESS、_acceptは実行しない。

## Write Scope

- `docs/validation/release-candidate-build.md`
