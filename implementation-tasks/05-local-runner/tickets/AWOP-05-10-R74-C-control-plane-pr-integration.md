# AWOP-05-10-R74-C: Control Plane全差分とCI入力の統合

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：e8dc2e2fd70670c87aa56df35f0c45c33550ba85
- Integration target：origin/develop
- 優先度：P1
- 見積もり：1.5人日
- 対応要件：既存API変更、R69/R71/R72、C19 R1/R2、親R74
- 依存：R74-Pの固定Protocol Commit（DONE）。Source統合は独立して先行可能。固定Runner SHAはCI最終確認・受入Gate。

## 最終retry要求（attempt 7、受入済み）

attempt 6のCI SHA同期は完了し変更不要。未完了はC14 DB test 1件。attempt 5後、5件中4成功・1失敗・skip0。main lifecycleのreplayed.dispatch.outcomeがREPLAY期待に対しREJECTED（Source615行付近）。初回Web結果とCLI turnでRequest snapshotが進んだ後、古いstartRequestを再送している。現在の正当なidempotent retryと進行済みsnapshot拒否を両方確認するよう、当該Testの順序/fixture/assertを修正する。単に再検証handoffだけでは完了しない。製品の不具合なら根拠を報告する。

このattemptのWrite Scopeはtests/integration/awop-09-21-c14/conversation-delivery.test.ts、docs/validation/pr-integration-handoff.md、dist/pr-integration-delivery/input-manifest.jsonのみ。本体の認可・安全性を弱めず、正規局所compileとchecksum更新を行う。DBはCoordinatorが担当するため実行しない。全体checkと既に成功したDBは繰り返さない。CI SHA889ee8e605450dba3da8546855bdddf5645c6990は固定済み・Remote Runner CIも成功。

## 目的

APIの通常CheckoutとWorker成果を統合し、新Protocolを正規依存とし、R71必須DB/Runner process GateをCIで再現できるようにする。

## Write Scope

- `.gitignore`
- `.github/workflows/ci.yml`
- `.github/actions/setup-node-dependencies/`
- `.github/actions/setup-request-intake-runner/`
- `scripts/quality/`
- `src/`
- `tests/`
- `tsconfig.control-plane-tests.json`
- `package.json`
- `package-lock.json`
- `docs/validation/`
- `dist/pr-integration-delivery/`

## 受け入れ条件

- [x] 親R74 control-plane ordinary/group全入力を最新developと3-way統合。availability、replyPending、Request list、Repository map/analysis、本人質問GETとauth ownerを両立する。
- [x] Protocol新契約を固定Commitへ更新。R71 synthetic Runnerは固定Repo/CommitをCIでcheckout/buildしtyped fixtureに入力する。Runtime source直接Import、floating refs、生成物CommitやDB case skipで代替しない。
- [x] 生成物・ローカルEvidenceだけignoreし必要なDB/認可/競合test、migration、CIを残す。正規型検査・Build・通常回帰を最終Snapshotで実施する。
- [x] 専用loopback awop_test一時schemaで必須DB Gateを実行できる安全なtyped入口をhandoff。WorkerはDB/環境秘密値を読まない。Coordinatorが新統合Snapshotの必要なDB・認可・競合を検証する。
- [x] 全入力pathの取込結果、source/checksum、検証・残る事項をhandoff。Commit/Stage/Pushなし。

## 実装メモ

入力`acceptance-artifacts/pr-delivery-20261005/control-plane/{ordinary,group}`。通常Checkoutはread-only。各入力HEADを基準に統合し、最新baseのSecurity test/validation docsを保持する。固定Protocol/Runner SHAはCoordinatorがTicketへ追記してからDispatchする。

GitHub上のRunner/Protocolはprivate。既存CP Secret名はProtocol用Deploy KeyとStaging Dispatch Tokenのみで、Runner読取用Secretは未設定。CIの固定Runner checkoutは`secrets.AWOP_RUNNER_DEPLOY_KEY`を使う構成として準備する。Staging Tokenを別目的に流用せず、credential取得や送信はしない。必要なら既存dependency actionへworking-directory指定を最小追加しRunnerの固定Protocol installへ再利用する。CoordinatorはSecret追加を利用者へ依頼済み。未設定の外部前提はlocal Code/DB成功と区別し、Remote CI greenと主張しない。

Protocolは`github:awop-work/awop-protocol#bf551f55de9784058ab1cfb4030791fc317d6617`へ固定する（R74-P DONE、PR #14、Remoteに存在）。認証済みGitHubで固定Sourceを取得する読取は今回の依頼で許可済み。Runner SHAはR74-R受入後に追記する。

最終SnapshotのDB入口は、R71 intake合成process/認可/競合、R72 Web質問読取/ANSWER、Repository analysis setup、変更されたavailability/authentication/ownership等の必須Gateを正規compileから実行できるようにする。既存安全schema guardを緩めない。R72等を通常test discoveryで誤実行・skip成功扱いにせず専用CI Gateにも接続する。過去成功Evidenceは入力Sourceが一致する範囲のみ再利用し、統合で変わった境界は新Snapshotで確認する。実DB操作はCoordinatorだけが行う。

## 先行Source統合Gate

Protocol固定SHAは確認済み、Runnerのintake fixture contractはR70/R71で受入済みで変更なし。Runner正規依存の型検査・compileは成功し最終テスト中。CPのordinary/group Source統合・Protocol install・型検査・単体・DB入口の準備はこれらと独立して先行する。CIはRunner固定SHA欄をCoordinatorへ引渡し、受入前に実SHAへ置換・入力を検証する。floating refを最終Sourceへ残さず、Runner未受入で親を完了しない。ネットワーク制限でinstall失敗なら成果を保持して報告し、同じ取得を繰り返さない。Coordinatorが取得を代行する。

## 固定Runner最終入力

R74-R DONE。GitHub awop-work/awop-runnerのSHA `d484b3c9b3ed7215649cfc29987539f00df6494f`をpush済み。固定Protocol bf551f55で正規Build済み、unit705（704成功/0fail/署名任意1skip）、safe integration27/27。現在のRunner worktree distはこのSHAのBuild入力と一致（末尾空白除去のみでcompiledは不変）。永続compiled archiveはacceptance-artifacts/pr-delivery-20261005/runner/final。CI空RunnerSHAへこのfullSHAを設定し、型検査・check・Build・最終handoffを完了する。ネットワークinstallはCoordinatorが復元中で、完了後にDispatchする。DBはCoordinatorが専用入口で実行するため重複実行しない。

固定Protocolの正規npm installはCoordinatorによりexit 0（384 package更新）で完了。Source統合とinstallを繰り返さず、固定SHA CI input・check/typecheck/Buildを最終Snapshotで確認する。sandbox network/socket拒否のみなら正確なCommandと未完了箇所をhandoffし、Coordinatorが制限外で実行する。

## 最終DB修正（Source境界を固定）

Coordinatorの専用schema診断はR71の31件中28成功、3 fail、0skip。失敗はrequest-intake-conversation.test.tsのretained broken JSON / invalid draft / legacy text-onlyケースがメッセージを最初の入力1件だけとassertしている点。統合済み停止通知により、安全な「AIの応答処理を停止しました。返答の形式または安全性の検査を通過できませんでした。」も表示される。

既存停止通知の要件・実装を確認し、3ケースは安全な停止案内の表示・生JSON/作成成功が出ないこと・状態/Question/Contract/Executionが進まない条件をassertする最小Test修正だけ行う。停止通知の本体や認可を無効化しない。前回のtypecheck/build/check成功Evidenceを保持し、全体checkを繰り返さず該当Testの正規compileとhandoff checksum更新のみ。DBはCoordinatorが実行するので実行しない。Source変更なしの部分は1934件（1724成功/0fail/DB等210skip）や13 guard test/8in-memory testの成功と区別して引き継ぐ。

## C14残存DB回帰（attempt 5）

attempt 4後のCoordinator専用schema検証は intake31、Web質問7、availability10、authentication1、ownership9を全件成功・skip0で確認済み。これらのDBを再実行しない。
C14 conversation-delivery は5件中2成功・3失敗・skip0。失敗は main lifecycle の REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE、rollback と stopped history の RUNNER_CONVERSATION_CONTRACT_INVALID。最新の契約・セッション認可に対し、当該テストのmock session/heartbeat/Result payload fixtureを調査し最小修正する。停止通知・認可・安全性の本体を緩めない。契約に沿った成功payload、SAFE_STOPPEDは成功payloadを経由せず正規契約を使用できる。必要なfixture修正を局所compile・checksum更新し、DBはCoordinatorへ引き渡す。製品側に実不具合が判明した場合は原因と必要scopeを報告し、推測で広げない。
WorkerのWrite Scopeは当該C14 testとhandoffのみ。Runner新版metadataの更新は別R74-RVが担当するので、そのpackage/Sourceを変更しない。Runner CI SHA更新はCoordinatorが最終SHAを提示する後続工程とする。

## Coordinator最終受入

attempt 7を回収し、実差分・契約を確認。157 manifest checksum一致、Protocol bf551f55とRunner 889ee8eの固定入力確認。通常check1934（1724pass/0fail/環境210skip）・全正規型検査/Build・13guard/8API fixture成功を保持し、修正DB testは正規compile済み。専用loopback awop_testのowned schemaでintake31、Web質問7、availability10、authentication1、ownership9、C14会話配信5、baseline1、analysis setup1、CLI intake1、合計66全件成功・0fail/0skip。開発DB変更なし。C14は正当な再送と進行済みsnapshot拒否を両立するTestだけの修正。本体の認可・停止処理不変。永久ローカルhandoff/checksumとDB countsをcontrol-plane受入artifactへ保持。Remote Runner CI成功。CPのRunner読取Secret未設定はPRに明記し、Remote DB CI成功とは主張しない。

PR: https://github.com/awop-work/awop-control-plane/pull/132 。Head 9247e23459eb393e674fb3375adb306ad70de5a0、develop向けMERGEABLE。受入Source d945c73と履歴Merge後のtreeは完全一致。末尾空行だけ除去してchecksum更新、実装・compiled挙動は不変。Remote check実行中、Runner読取Secret未設定のため専用Remote DB成功は未確認。
